// RFC-0012 modular semantic search interfaces, offline SHA-256 model-bundle verifier, quantization, and RRF fusion.
import fs from 'node:fs/promises';
import path from 'node:path';
import { hashCanonicalJson, hashFileStream, SHA256_HEX_RE } from '../provenance/hash.ts';
import { type LegMethodId, stripBase64Runs } from './query.ts';

type Ro<T> = Readonly<T>;
type Ranges = readonly (readonly [number, number])[];
/** Result model schema version (REQ-SRC-337). @pre None. @post Equals 1. @undefinedBehaviour None. */
export const SEARCH_RESULT_SCHEMA_VERSION = 1 as const;
/** Canonical v0.1 RRF fusion method ID (REQ-SRC-332). @pre None. @post Equals `'search-fusion-rrf-v1'`. @undefinedBehaviour None. */
export const SEARCH_FUSION_RRF_V1_ID = 'search-fusion-rrf-v1' as const;
/** Default search query time bound in ms (REQ-SRC-084). @pre None. @post Equals 2000. @undefinedBehaviour None. */
export const DEFAULT_QUERY_TIMEOUT_MS = 2_000;
/** Max record bytes tokenized per record (REQ-SEC-454). @pre None. @post Equals 1 MiB. @undefinedBehaviour None. */
export const MAX_RECORD_TOKENIZE_BYTES = 1024 * 1024;
/** Max chunked embedding windows per record (REQ-SRC-164, REQ-SEC-465). @pre None. @post Equals 64. @undefinedBehaviour None. */
export const MAX_RECORD_WINDOWS = 64;
/** Max embedded query tokens (REQ-SRC-026). @pre None. @post Equals 128. @undefinedBehaviour None. */
export const MAX_QUERY_TOKENS = 128;
/** Max searchable records returned by the semantic leg (REQ-SRC-157). @pre None. @post Equals 200. @undefinedBehaviour None. */
export const MAX_SEMANTIC_RESULTS = 200;
export type SearchSettings = Ro<{ semantic: boolean; nearSpellings: boolean; indexingPaused: boolean }>;
/** Default search settings: `search.semantic` on by default as a modular alpha in v0.1 (D7141-147, 148). @pre None. @post Frozen defaults. @undefinedBehaviour None. */
export const DEFAULT_SEARCH_SETTINGS: SearchSettings = Object.freeze({ semantic: true, nearSpellings: false, indexingPaused: false });
export type ModelFileSpec = Ro<{ path: string; size: number; sha256: string }>;
export type ModelManifestEntry = Ro<{ modelRepo: string; modelCommit: string; licence: string; files: readonly ModelFileSpec[] }> &
  Ro<{ tokenizerPath: string; quantization: string; dims: number; inputRule: string; chunkRule: string }> &
  Ro<{ queryTemplate: string; docTemplate: string; floor: number; int8Ranges: Ranges; runtimeEpoch: number }>;
export type ModelVerificationResult = Ro<{ ok: true; checkedFiles: number; tokenizerSha256: string }> | Ro<{ ok: false; reason: string; file?: string }>;
type EmbA = Ro<{ modelId: string; dims: number; runtime: string; runtimeVersion: string; tokenizerLib: string; tokenizerLibVersion: string }>;
export type SemanticEmbedder = EmbA &
  Ro<{ runtimeEpoch: number; int8Ranges: Ranges; tokenize(t: string): readonly number[]; embedOne(t: string): Promise<Float32Array> | Float32Array }>;
export type CollapsedLegEntry = Ro<{ recordId: bigint; sessionId: bigint; versionId: bigint; rowHash: string; recordSha256: string | null }> &
  Ro<{ otherVersionCount: number; legRank: number; methods: readonly LegMethodId[]; evidence: Ro<Record<string, unknown>> }> &
  Ro<{ score: number; matchedTier?: 'T0' | 'T1' | 'T2' | 'T2p'; partial?: boolean }>;
export type RawLegCandidate = Omit<CollapsedLegEntry, 'otherVersionCount' | 'legRank'> & Ro<{ openVersionId?: bigint }>;
export type FusionLegLists = Ro<{ keyword: readonly CollapsedLegEntry[]; semantic: readonly CollapsedLegEntry[] }>;
export type FusionOptions = Ro<{ strategyId?: string }>;
export type FusionStrategy = Ro<{ id: string; fuse(groupRowHashes: readonly string[], lists: FusionLegLists, options: FusionOptions): string[] }>;
export type ResultFuser = FusionStrategy;
export type Reranker = Ro<{ id: string | null; rerank(groupRowHashes: readonly string[], group: 1 | 2): string[] }>;
export type FusedRecordPlacement = Ro<{ rowHash: string; group: 1 | 2; place: number; keywordEntry?: CollapsedLegEntry; semanticEntry?: CollapsedLegEntry }>;

const POPCOUNT = Uint8Array.from({ length: 256 }, (_, n) => n.toString(2).replaceAll('0', '').length);
const TIER_RANK: Ro<Record<string, number>> = { T0: 4, T1: 3, T2p: 2, T2: 1 };
const [UTF8_ENC, UTF8_DEC] = [new TextEncoder(), new TextDecoder('utf-8', { fatal: false })];
const cmpStr = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** Verifies every model/tokenizer file in `modelDir` offline against `manifest` sizes and SHA-256 via `provenance/hash.ts` (REQ-SEC-452, 458). @pre Valid inputs. @post Verified result or failure reason. @undefinedBehaviour Returns `{ ok: false }`. */
export async function verifyModelBundle(modelDir: string, manifest: ModelManifestEntry): Promise<ModelVerificationResult> {
  const [absRoot, expected] = [path.resolve(modelDir), new Map<string, ModelFileSpec>()];
  const fail = (reason: string, file?: string): ModelVerificationResult => ({ ok: false, reason, ...(file ? { file } : {}) });
  for (const spec of manifest.files) {
    const norm = spec.path.replaceAll('\\', '/');
    const rel = path.relative(absRoot, path.resolve(absRoot, norm));
    if (path.isAbsolute(spec.path) || rel.startsWith('..') || path.isAbsolute(rel) || !SHA256_HEX_RE.test(spec.sha256))
      return fail(`Invalid manifest entry: ${spec.path}`, spec.path);
    expected.set(norm, spec);
  }
  try {
    for (const e of await fs.readdir(absRoot, { recursive: true, withFileTypes: true })) {
      const rel = path.relative(absRoot, path.join(e.parentPath, e.name)).replaceAll('\\', '/');
      if (e.isSymbolicLink()) return fail(`Refusing symlink in model directory: ${rel}`, rel);
      if (e.isFile() && !expected.has(rel)) return fail(`Unexpected extra file: ${rel}`, rel);
    }
  } catch (err) {
    return fail(err instanceof Error ? err.message : String(err));
  }
  let tokenizerSha256 = '';
  for (const [norm, spec] of expected) {
    try {
      const absFile = path.resolve(absRoot, norm);
      const st = await fs.stat(absFile);
      if (!st.isFile() || st.size !== spec.size) return fail(`Size mismatch for ${norm}`, norm);
      const digest = await hashFileStream(absFile);
      if (digest !== spec.sha256) return fail(`SHA-256 mismatch for ${norm}`, norm);
      if (norm === manifest.tokenizerPath.replaceAll('\\', '/')) tokenizerSha256 = digest;
    } catch {
      return fail(`Missing or unreadable model file: ${norm}`, norm);
    }
  }
  return { ok: true, checkedFiles: expected.size, tokenizerSha256 };
}
/** Computes the deterministic SHA-256 generation key from `manifest` via `hashCanonicalJson` (REQ-SRC-061). @pre Valid `manifest`. @post 64-hex SHA-256. @undefinedBehaviour None. */
export function computeGenerationKey(m: ModelManifestEntry): string {
  const files = [...m.files].sort((a, b) => cmpStr(a.path, b.path)).map((f) => [f.path, f.size, f.sha256]);
  const int8Ranges = m.int8Ranges.map(([lo, hi]) => [Math.round(lo * 1e6), Math.round(hi * 1e6)]);
  const a = { modelRepo: m.modelRepo, modelCommit: m.modelCommit, files, tokenizerPath: m.tokenizerPath, quantization: m.quantization, dims: m.dims };
  const b = { inputRule: m.inputRule, chunkRule: m.chunkRule, queryTemplate: m.queryTemplate, docTemplate: m.docTemplate };
  return hashCanonicalJson({ ...a, ...b, int8Ranges, runtimeEpoch: m.runtimeEpoch });
}
/** Lower-cases all-capitals queries before semantic embedding while keeping mixed-case queries intact (REQ-SRC-321). @pre `query` string. @post Normalized string. @undefinedBehaviour None. */
export const normalizeSemanticQuery = (query: string): string => (/\p{Lu}/u.test(query) && !/\p{Ll}/u.test(query) ? query.toLowerCase() : query);
function takePrefixByTokens(s: string, tokenize: (t: string) => readonly number[], cap: number): [string, string] {
  let [lo, hi] = [1, Math.min(s.length, cap * 4)];
  while (hi < s.length && tokenize(s.slice(0, hi)).length <= cap) [lo, hi] = [hi, Math.min(s.length, hi * 2)];
  if (hi === s.length && tokenize(s).length <= cap) return [s.trim(), ''];
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (tokenize(s.slice(0, mid)).length <= cap) lo = mid;
    else hi = mid - 1;
  }
  const cut = lo < s.length && s[lo] !== ' ' ? s.lastIndexOf(' ', lo) : -1;
  const end = cut > 0 ? cut : lo;
  return [s.slice(0, end).trim(), s.slice(end).trimStart()];
}
/** Truncates a semantic query to at most `maxTokens` (default 128) tokens (REQ-SRC-026). @pre `maxTokens >= 1`. @post `tokenCount <= maxTokens`. @undefinedBehaviour None. */
export function truncateQueryTokens(query: string, tokenize: (t: string) => readonly number[], maxTokens = MAX_QUERY_TOKENS) {
  const [cap, ids] = [Math.max(1, Math.floor(maxTokens)), tokenize(query)];
  if (ids.length <= cap) return { text: query, truncated: false, tokenCount: ids.length };
  const [text] = takePrefixByTokens(query.trim(), tokenize, cap);
  return { text, truncated: true, tokenCount: Math.min(cap, tokenize(text).length) };
}
/** Strips 256+ base64 runs, caps record text at 1 MiB, and splits > 512 tokens into consecutive 256-token windows capped at 64 (REQ-SRC-023, 024, 164, REQ-SEC-454, 465). @pre `text` string. @post Bounded windows. @undefinedBehaviour None. */
export function chunkRecordText(text: string, tokenize: (t: string) => readonly number[]): Ro<{ windows: readonly string[]; partial: boolean }> {
  const clean = stripBase64Runs(text).trim();
  if (clean.length === 0) return { windows: [], partial: false };
  const enc = UTF8_ENC.encode(clean);
  const capped = enc.byteLength > MAX_RECORD_TOKENIZE_BYTES ? UTF8_DEC.decode(enc.subarray(0, MAX_RECORD_TOKENIZE_BYTES)).trim() : clean;
  const total = tokenize(capped).length;
  if (total === 0) return { windows: [], partial: false };
  if (total <= 512) return { windows: [capped], partial: enc.byteLength > MAX_RECORD_TOKENIZE_BYTES };
  let rem = capped;
  const windows: string[] = [];
  while (rem.length > 0 && windows.length < MAX_RECORD_WINDOWS) {
    const [win, next] = takePrefixByTokens(rem, tokenize, 256);
    if (win.length === 0) break;
    windows.push(win);
    rem = next;
  }
  return { windows, partial: enc.byteLength > MAX_RECORD_TOKENIZE_BYTES || rem.length > 0 };
}
/** Quantizes a float32 embedding to int8 using fixed per-dimension ranges with clamping (REQ-SRC-324). @pre Equal lengths. @post `Int8Array` in `[-127, 127]`. @undefinedBehaviour Throws `RangeError` on mismatch. */
export function quantizeInt8(vec: Float32Array, ranges: Ranges): Int8Array {
  if (vec.length !== ranges.length) throw new RangeError(`Vector dims (${vec.length}) do not match int8Ranges (${ranges.length}).`);
  const out = new Int8Array(vec.length);
  for (let d = 0; d < vec.length; d += 1) {
    const [min, max] = ranges[d];
    if (max > min) out[d] = Math.max(-127, Math.min(127, Math.round(((Math.min(max, Math.max(min, vec[d])) - min) / (max - min)) * 254 - 127)));
  }
  return out;
}
/** Rescores float32 query against dequantized int8 candidate (REQ-SRC-156). @pre Equal lengths. @post Float dot product. @undefinedBehaviour Throws `RangeError` on mismatch. */
export function dequantizeScore(query: Float32Array, quantized: Int8Array, ranges: Ranges): number {
  if (query.length !== quantized.length || query.length !== ranges.length) throw new RangeError('Query, quantized vector, and int8Ranges must share dims.');
  let sum = 0;
  for (let d = 0; d < query.length; d += 1) {
    const [min, max] = ranges[d];
    sum += query[d] * (max <= min ? min : min + ((quantized[d] + 127) / 254) * (max - min));
  }
  return sum;
}
/** Encodes a float32 vector into packed sign-bit binary code (`bit d = 1` iff `vec[d] >= 0`; REQ-SRC-155). @pre `vec` Float32Array. @post `Uint8Array`. @undefinedBehaviour None. */
export function toBinaryCode(vec: Float32Array): Uint8Array {
  const bytes = new Uint8Array(Math.ceil(vec.length / 8));
  for (let d = 0; d < vec.length; d += 1) if (vec[d] >= 0) bytes[d >>> 3] |= 1 << (d & 7);
  return bytes;
}
/** Computes Hamming distance between equal-length binary code buffers (REQ-SRC-155). @pre Equal lengths. @post Bit diff count. @undefinedBehaviour Throws `RangeError` on mismatch. */
export function hammingDistance(a: Uint8Array, b: Uint8Array): number {
  if (a.byteLength !== b.byteLength) throw new RangeError('Binary codes must have equal byte length.');
  let dist = 0;
  for (let i = 0; i < a.byteLength; i += 1) dist += POPCOUNT[a[i] ^ b[i]];
  return dist;
}
/** Computes RFC-0012 REQ-SRC-155 binary candidate depth `clamp(ceil(400*(N/20_000)^(2/3)), 400, 1000)`. @pre `vectorCount >= 0`. @post Integer in `[400, 1000]`. @undefinedBehaviour Clamps negatives. */
export const semanticCandidateCount = (vectorCount: number): number =>
  Math.min(1_000, Math.max(400, Math.ceil(400 * (Math.max(0, vectorCount) / 20_000) ** (2 / 3))));

/** Collapses duplicate record hashes per session and deduplicates with 1-based `legRank` (REQ-SRC-012, 144, 145, 327). @pre Higher-is-better scores. @post Canonical sorted list. @undefinedBehaviour None. */
export function collapseAndDedupLeg(candidates: readonly RawLegCandidate[], cap?: number): CollapsedLegEntry[] {
  const groups = new Map<string, { items: RawLegCandidate[]; versions: Set<bigint> }>();
  for (const c of candidates) {
    const key = `${c.sessionId}:${c.recordSha256 ?? c.rowHash}`;
    const g = groups.get(key) ?? { items: [], versions: new Set<bigint>() };
    if (!groups.has(key)) groups.set(key, g);
    g.items.push(c);
    g.versions.add(c.versionId);
  }
  const cmpRank = (a: Pick<RawLegCandidate, 'matchedTier' | 'score' | 'rowHash'>, b: Pick<RawLegCandidate, 'matchedTier' | 'score' | 'rowHash'>): number =>
    (TIER_RANK[b.matchedTier ?? ''] ?? 0) - (TIER_RANK[a.matchedTier ?? ''] ?? 0) || b.score - a.score || cmpStr(a.rowHash, b.rowHash);
  const cmpVer = (a: RawLegCandidate, b: RawLegCandidate) =>
    (a.openVersionId === a.versionId ? 0 : 1) - (b.openVersionId === b.versionId ? 0 : 1) ||
    (a.versionId < b.versionId ? -1 : a.versionId > b.versionId ? 1 : cmpStr(a.rowHash, b.rowHash));
  const collapsed = [...groups.values()]
    .map(({ items, versions }) => {
      const [can, best] = [[...items].sort(cmpVer)[0], [...items].sort(cmpRank)[0]];
      const ids = { recordId: can.recordId, sessionId: can.sessionId, versionId: can.versionId, rowHash: can.rowHash, recordSha256: can.recordSha256 };
      const bestRank = TIER_RANK[best.matchedTier ?? ''] ?? 0;
      const bestMethods = items.filter((x) => (TIER_RANK[x.matchedTier ?? ''] ?? 0) === bestRank).flatMap((x) => x.methods);
      const meta = { otherVersionCount: Math.max(0, versions.size - 1), methods: [...new Set(bestMethods)], evidence: best.evidence };
      const opt = { ...(best.matchedTier ? { matchedTier: best.matchedTier } : {}), ...(items.some((x) => x.partial) ? { partial: true } : {}) };
      return { ...ids, ...meta, score: best.score, ...opt };
    })
    .sort(cmpRank);
  return (cap !== undefined ? collapsed.slice(0, Math.max(0, cap)) : collapsed).map((e, i) => ({ ...e, legRank: i + 1 }));
}
/** Pure v0.1 RRF fusion strategy (`search-fusion-rrf-v1`, k=60, group-local 1-based ranks, `rowHash` ties; REQ-SRC-030, 328, 329, 332). @pre Distinct hashes. @post Deterministic total order. @undefinedBehaviour None. */
export const rrfV1Strategy: FusionStrategy = {
  id: SEARCH_FUSION_RRF_V1_ID,
  fuse(groupRowHashes: readonly string[], lists: FusionLegLists): string[] {
    const [allowed, rrf] = [new Set(groupRowHashes), new Map<string, number>(groupRowHashes.map((h) => [h, 0]))];
    for (const list of [lists.keyword, lists.semantic]) {
      let rank = 0;
      for (const e of list) if (allowed.has(e.rowHash)) rrf.set(e.rowHash, (rrf.get(e.rowHash) ?? 0) + 1 / (60 + ++rank));
    }
    return [...groupRowHashes].sort((a, b) => (rrf.get(b) ?? 0) - (rrf.get(a) ?? 0) || cmpStr(a, b));
  },
};
/** Identity v0.1 re-ranking stage returning group records unchanged (REQ-SRC-335, 336). @pre Group hashes. @post Shallow copy in identical order. @undefinedBehaviour None. */
export const identityReranker: Reranker = { id: null, rerank: (h) => [...h] };
/** Registry of versioned pure fusion strategies defaulting to `search-fusion-rrf-v1` (REQ-SRC-332, 356). */
export class FusionRegistry {
  readonly #strategies = new Map<string, FusionStrategy>([[SEARCH_FUSION_RRF_V1_ID, rrfV1Strategy]]);
  readonly buildStrategyId: string = SEARCH_FUSION_RRF_V1_ID;
  /** Registers an additional versioned fusion strategy (REQ-SRC-356). @pre Unique non-empty `strategy.id`. @post Stored under `strategy.id`. @undefinedBehaviour Throws on empty/duplicate ID. */
  register(strategy: FusionStrategy): void {
    if (!strategy.id || this.#strategies.has(strategy.id)) throw new Error(`Invalid or duplicate fusion strategy: ${strategy.id}`);
    this.#strategies.set(strategy.id, strategy);
  }
  /** Retrieves a registered strategy by ID, defaulting to `buildStrategyId` (REQ-SRC-356). @pre Registered `id`. @post Returns `FusionStrategy`. @undefinedBehaviour Throws if unknown. */
  get(id?: string): FusionStrategy {
    const found = this.#strategies.get(id ?? this.buildStrategyId);
    if (!found) throw new Error(`Unknown fusion strategy: ${id ?? this.buildStrategyId}`);
    return found;
  }
  /** Lists all registered strategy IDs sorted deterministically (REQ-SRC-356). @pre None. @post Sorted ID array. @undefinedBehaviour None. */
  listIds(): string[] {
    return [...this.#strategies.keys()].sort();
  }
}
/** Enforces exact-first grouping (Group 1 = T0, Group 2 = all others) outside fusion, runs strategy and reranker per group, and assigns 1-based places (REQ-SRC-030, 033, 330, 331, 335, 336). @pre Collapsed legs. @post Group 1 ahead of Group 2. @undefinedBehaviour Propagates registry errors. */
export function fuseSearchLegs(
  lists: FusionLegLists,
  opts?: Ro<{ registry?: FusionRegistry; strategyId?: string; reranker?: Reranker }>,
): FusedRecordPlacement[] {
  const [strategy, reranker] = [(opts?.registry ?? new FusionRegistry()).get(opts?.strategyId), opts?.reranker ?? identityReranker];
  const [kwBy, semBy] = [new Map(lists.keyword.map((e) => [e.rowHash, e])), new Map(lists.semantic.map((e) => [e.rowHash, e]))];
  const [g1, all] = [new Set(lists.keyword.filter((e) => e.matchedTier === 'T0').map((e) => e.rowHash)), new Set([...kwBy.keys(), ...semBy.keys()])];
  const orderGroup = (hashes: string[], g: 1 | 2): string[] => {
    if (hashes.length === 0) return [];
    const allow = new Set(hashes);
    const fused = strategy.fuse(hashes, lists, { strategyId: strategy.id }).filter((h) => allow.has(h));
    const reranked = reranker.rerank(fused, g).filter((h) => allow.has(h));
    return reranked.length === hashes.length ? reranked : fused;
  };
  const g1List = orderGroup([...g1].sort(), 1);
  const g2List = orderGroup([...all].filter((h) => !g1.has(h)).sort(), 2);
  const out: FusedRecordPlacement[] = [];
  for (const [g, ord] of [
    [1 as const, g1List],
    [2 as const, g2List],
  ] as const) {
    for (const rowHash of ord) {
      const [kw, s] = [kwBy.get(rowHash), semBy.get(rowHash)];
      out.push({ rowHash, group: g, place: out.length + 1, ...(kw ? { keywordEntry: kw } : {}), ...(s ? { semanticEntry: s } : {}) });
    }
  }
  return out;
}
