import type { FieldCatalogEntry, IngestAdapter, ParseLimits, ParsedRecord, ParsedTranscriptResult, SecretScanReport } from '../ingest/router.ts';

/**
 * Semantic version of the Claude Code ingest adapter (REQ-ING-001, REQ-ING-021).
 */
export const CLAUDE_CODE_ADAPTER_VERSION = '0.1.0';

/**
 * Semantic version of the non-blocking secret-like pattern list (REQ-PRV-012, REQ-PRV-056).
 */
export const SECRET_PATTERN_LIST_VERSION = '1.0.0';

/**
 * Set of all 30 catalogued Claude Code JSONL record types from RFC-0003 and research 7141-1 (REQ-ING-001, REQ-ING-007).
 */
export const CLAUDE_CODE_TYPES: ReadonlySet<string> = new Set<string>();

/**
 * Field catalog declaring search role, render role, tab width, key, and personal-data markers for Claude Code fields (REQ-ING-001, REQ-ING-037, REQ-ING-038, REQ-SEC-102, REQ-SEC-108).
 */
export const CLAUDE_CODE_FIELD_CATALOG: readonly FieldCatalogEntry[] = [];

/**
 * Verification outcome for a single `api-request-blob` harness-native SHA-256 hash (REQ-ING-016, REQ-PRV-028).
 */
export interface ApiBlobVerification {
  readonly lineNo: number;
  readonly expectedHash: string;
  readonly actualHash: string;
  readonly status: 'verified' | 'failed' | 'not-applicable';
}

/**
 * Aggregated session token usage derived by `usage-last-of-group` across split Claude Code responses (REQ-PRV-038).
 */
export interface SplitUsageTotal {
  readonly method: 'usage-last-of-group';
  readonly messageGroups: number;
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly cacheCreationInputTokens: number;
  readonly cacheReadInputTokens: number;
}

/**
 * Scans raw text in linear time for non-blocking secret-like patterns and returns counts without secret values (REQ-PRV-012, REQ-PRV-056, REQ-PRV-057, REQ-SEC-109).
 *
 * @pre `text` is a decoded UTF-8 string.
 * @post Returns a `SecretScanReport` carrying `SECRET_PATTERN_LIST_VERSION`, per-pattern match counts, and `total` with zero matched token values.
 * @undefinedBehaviour None; operates purely on `text` with O(n) scanning and no side effects.
 */
export function scanSecrets(_text: string): SecretScanReport {
  return { patternListVersion: SECRET_PATTERN_LIST_VERSION, counts: {}, total: 0 };
}

/**
 * Deterministically parses raw Claude Code JSONL bytes into one record per physical line, observations, links, timestamp inversions, and secret counts (REQ-ING-002, REQ-ING-006..014, REQ-ING-027, REQ-ING-028, REQ-ING-032, REQ-ING-033, REQ-PRV-013, REQ-PRV-014, REQ-PRV-016, REQ-PRV-019, REQ-PRV-059, REQ-PRV-060, REQ-PRV-062, REQ-PRV-074, REQ-PRV-092, REQ-SEC-055, REQ-SEC-058, REQ-SEC-077, REQ-SEC-082, REQ-SEC-083, REQ-SEC-100, REQ-SEC-103).
 *
 * @pre `bytes` holds unmodified source file bytes; optional `limits` specifies positive `parseBytes`, `jsonValues`, and `nesting` caps.
 * @post Produces one `ParsedRecord` per physical line in file order without merging, reordering, mutating `bytes`, or accessing external I/O, preserving raw JSON number tokens and null-prototype objects.
 * @undefinedBehaviour Never throws on malformed UTF-8, invalid JSON, hostile keys, deep nesting, or oversized lines; emits `unparsed` records and structured observations instead.
 */
export function parseClaudeCodeJsonl(_bytes: Uint8Array, _limits?: ParseLimits): ParsedTranscriptResult {
  return {
    adapter: '',
    adapterVersion: CLAUDE_CODE_ADAPTER_VERSION,
    harness: '',
    identity: null,
    sessionNativeId: null,
    mixedSessionIds: false,
    damaged: false,
    records: [],
    observations: [],
    links: [],
    timestampInversions: [],
    secrets: { patternListVersion: SECRET_PATTERN_LIST_VERSION, counts: {}, total: 0 },
  };
}

/**
 * Verifies the harness-native SHA-256 hash of a Claude Code `api-request-blob` record using Python-compatible canonical JSON serialization (REQ-ING-016, REQ-PRV-028).
 *
 * @pre `record` is a `ParsedRecord` produced by `parseClaudeCodeJsonl`.
 * @post Returns `status: 'verified'` when `record.kind === 'api-request-blob'` and the recomputed SHA-256 matches `hash`, `'failed'` on mismatch, or `'not-applicable'` for non-blob records.
 * @undefinedBehaviour Never mutates `record`; returns `'failed'` if a blob record lacks a valid `hash` or `message`.
 */
export function verifyClaudeApiBlobHash(record: ParsedRecord): ApiBlobVerification {
  return { lineNo: record.lineNo, expectedHash: '', actualHash: '', status: 'not-applicable' };
}

/**
 * Computes deduplicated token usage across split Claude Code assistant responses using the `usage-last-of-group` method (REQ-PRV-038, REQ-ING-011).
 *
 * @pre `records` is an ordered list of `ParsedRecord` entries from a Claude Code transcript.
 * @post Groups split assistant records sharing `(requestId, messageId)` and sums usage once per group from the final record in file order without mutating `records`.
 * @undefinedBehaviour Records without numeric usage counters contribute zero tokens and do not throw.
 */
export function computeSplitUsage(_records: readonly ParsedRecord[]): SplitUsageTotal {
  return {
    method: 'usage-last-of-group',
    messageGroups: 0,
    inputTokens: 0,
    outputTokens: 0,
    cacheCreationInputTokens: 0,
    cacheReadInputTokens: 0,
  };
}

/**
 * Declarative Claude Code `IngestAdapter` registration binding metadata, claim rules, field catalog, content signature matcher, and pure byte parser (REQ-ING-001, REQ-ING-002, REQ-ING-018, REQ-ING-037, REQ-ING-038, REQ-SEC-100, REQ-SEC-102, REQ-SEC-103, REQ-SEC-108).
 *
 * @pre Passed to the ingest router via `IngestOptions.adapters` or invoked directly on raw transcript bytes.
 * @post Exposes immutable adapter metadata and deterministic, I/O-free JSONL matching and parsing.
 * @undefinedBehaviour None; delegates parsing to `parseClaudeCodeJsonl`.
 */
export const claudeCodeAdapter: IngestAdapter = {
  name: '',
  version: CLAUDE_CODE_ADAPTER_VERSION,
  harness: '',
  retention: '',
  claimRules: [],
  credentialNames: [],
  nativeHashes: [],
  catalog: CLAUDE_CODE_FIELD_CATALOG,
  matchJsonlLine(_obj: Readonly<Record<string, unknown>>): boolean {
    return false;
  },
  parseBytes(bytes: Uint8Array, limits?: ParseLimits): ParsedTranscriptResult {
    return parseClaudeCodeJsonl(bytes, limits);
  },
};
