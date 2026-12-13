import type * as R from '../ingest/router.ts';

/** Semantic version of the Codex CLI ingest adapter (REQ-ING-001, REQ-ING-021).
 * @pre None; immutable SemVer constant.
 * @post Exposes the Codex adapter SemVer string.
 * @undefinedBehaviour None. */
export const CODEX_ADAPTER_VERSION = '0.0.0-stub';

/** Field catalog declaring search role, render role, tab width, and personal-data markers for Codex fields (REQ-ING-001, REQ-ING-037, REQ-ING-038, REQ-SEC-102, REQ-SEC-108).
 * @pre None; immutable catalog array.
 * @post Lists catalogued Codex rollout field entries.
 * @undefinedBehaviour None. */
export const CODEX_FIELD_CATALOG: readonly R.FieldCatalogEntry[] = [];

/** Deterministically parses raw Codex CLI rollout JSONL bytes into records, observations, links, and secret counts (REQ-ING-002, REQ-ING-006..014, REQ-ING-018, REQ-ING-027, REQ-ING-028, REQ-ING-033).
 * @pre `bytes` holds unmodified rollout file bytes; optional `limits` sets positive `parseBytes`, `jsonValues`, and `nesting` caps.
 * @post Returns a deterministic `ParsedTranscriptResult` without mutating `bytes` or performing I/O.
 * @undefinedBehaviour None. */
export function parseCodexJsonl(_bytes: Uint8Array, _limits?: R.ParseLimits): R.ParsedTranscriptResult {
  return {
    adapter: 'codex',
    adapterVersion: CODEX_ADAPTER_VERSION,
    harness: 'codex',
    identity: null,
    sessionNativeId: null,
    mixedSessionIds: false,
    damaged: false,
    records: [],
    observations: [],
    links: [],
    timestampInversions: [],
    secrets: { patternListVersion: '0.0.0', counts: {}, total: 0 },
  };
}

/** Declarative Codex CLI `IngestAdapter` registration (REQ-ING-001, REQ-ING-002, REQ-ING-018, REQ-ING-020, REQ-ING-036..038, REQ-SEC-100..108).
 * @pre Passed to the ingest router via `IngestOptions.adapters` or invoked directly on raw bytes.
 * @post Exposes immutable adapter metadata, content signature matching, and I/O-free JSONL parsing.
 * @undefinedBehaviour None. */
export const codexAdapter: R.IngestAdapter = {
  name: 'codex',
  version: CODEX_ADAPTER_VERSION,
  harness: 'codex',
  retention: '',
  claimRules: [],
  credentialNames: [],
  nativeHashes: [],
  catalog: CODEX_FIELD_CATALOG,
  matchJsonlLine: () => false,
  parseBytes: parseCodexJsonl,
};
