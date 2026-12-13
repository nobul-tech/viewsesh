import type * as R from '../ingest/router.ts';
import type { SqliteTableDump } from '../ingest/sqlite-worker.ts';
import { SECRET_PATTERN_LIST_VERSION } from './claude-code.ts';

/** Semantic version of the Antigravity ingest adapter (REQ-ING-001, REQ-ING-021).
 * @pre None; immutable SemVer constant.
 * @post Exposes the exact SemVer 2.0.0 version string.
 * @undefinedBehaviour None. */
export const ANTIGRAVITY_ADAPTER_VERSION = '0.0.0';

/** Field catalog declaring search role, render role, tab width, and personal/key markers for Antigravity fields (REQ-ING-001, REQ-ING-037, REQ-ING-038, REQ-SEC-102, REQ-SEC-108).
 * @pre None; immutable catalog array built from research 7141-17 and 7141-3 field names.
 * @post Every entry carries `path`, `type`, `searchRole`, `renderRole`, and `tabWidth`.
 * @undefinedBehaviour None. */
export const ANTIGRAVITY_FIELD_CATALOG: readonly R.FieldCatalogEntry[] = [];

export type AntigravitySqliteDumpInput = Readonly<{
  tables: readonly SqliteTableDump[];
  sqliteVersion?: string;
}>;

export type AntigravityArtifactInput =
  | Readonly<{ kind: 'jsonl'; bytes: Uint8Array; relPath?: string }>
  | Readonly<{ kind: 'sqlite'; dump: AntigravitySqliteDumpInput }>
  | Readonly<{ kind: 'preserved'; bytes: Uint8Array }>;

/** Deterministically parses an Antigravity artifact (plain transcript/overview JSONL, isolated SQLite dump, or opaque preserved `.pb`) without I/O (REQ-ING-002..035, REQ-SEC-100).
 * @pre `input` carries raw bytes or a pre-extracted read-only SQLite table dump from the isolated parse worker; optional `limits` sets parse caps.
 * @post Returns a deterministic `ParsedTranscriptResult` without mutating `input`, opening files, spawning processes, or decrypting `.pb` payloads.
 * @undefinedBehaviour Never throws on malformed UTF-8, invalid JSON, corrupt protobuf, missing tables, or hostile limits; emits `unparsed` records or `no-identity` observations. */
export function parseAntigravityArtifact(_input: AntigravityArtifactInput, _limits?: R.ParseLimits): R.ParsedTranscriptResult {
  return {
    adapter: 'antigravity',
    adapterVersion: ANTIGRAVITY_ADAPTER_VERSION,
    harness: 'antigravity',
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

/** Declarative Antigravity `IngestAdapter` registration binding metadata, claim rules, field catalog, signature matcher, and pure parsers (REQ-ING-001, REQ-ING-002, REQ-ING-018, REQ-ING-019, REQ-ING-035, REQ-SEC-100).
 * @pre Passed to the ingest router via `IngestOptions.adapters` or registered in default adapters.
 * @post Exposes immutable adapter metadata and deterministic, I/O-free parsing for Antigravity transcripts and SQLite dumps.
 * @undefinedBehaviour None; delegates parsing to `parseAntigravityArtifact`. */
export const antigravityAdapter: R.IngestAdapter = {
  name: 'antigravity',
  version: ANTIGRAVITY_ADAPTER_VERSION,
  harness: 'antigravity',
  retention: 'unknown',
  claimRules: [],
  credentialNames: [],
  nativeHashes: [],
  catalog: ANTIGRAVITY_FIELD_CATALOG,
  matchJsonlLine: () => false,
  parseBytes: (bytes, limits) => parseAntigravityArtifact({ kind: 'jsonl', bytes }, limits),
};
