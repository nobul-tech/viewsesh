// Public API barrel for @viewsesh/core (paths, provenance/hash, store, logging, ingest, adapters, export).

export {
  CLAUDE_CODE_ADAPTER_VERSION,
  CLAUDE_CODE_FIELD_CATALOG,
  CLAUDE_CODE_TYPES,
  claudeCodeAdapter,
  computeSplitUsage,
  parseClaudeCodeJsonl,
  SECRET_PATTERN_LIST_VERSION,
  scanSecrets,
  verifyClaudeApiBlobHash,
  type ApiBlobVerification,
  type SplitUsageTotal,
} from './adapters/claude-code.ts';

export {
  ANTIGRAVITY_ADAPTER_VERSION,
  ANTIGRAVITY_FIELD_CATALOG,
  antigravityAdapter,
  parseAntigravityArtifact,
  type AntigravityArtifactInput,
  type AntigravitySqliteDumpInput,
} from './adapters/antigravity.ts';

export { CODEX_ADAPTER_VERSION, CODEX_FIELD_CATALOG, codexAdapter, parseCodexJsonl } from './adapters/codex.ts';

export {
  CURSOR_CLI_ADAPTER_VERSION,
  CURSOR_CLI_FIELD_CATALOG,
  cursorCliAdapter,
  parseCursorCliArtifact,
  verifyCursorBlobHash,
  verifyCursorSqliteBlobs,
  type CursorBlobVerification,
  type CursorCliArtifactInput,
  type CursorCliSqliteDumpInput,
} from './adapters/cursor-cli.ts';

export {
  DEFAULT_SQLITE_WORKER_LIMITS,
  parseForeignSqliteInWorker,
  parseForeignSqliteInWorkerSync,
  type SqliteColumnCell,
  type SqliteSourceSetBytes,
  type SqliteTableDump,
  type SqliteTableRow,
  type SqliteWorkerFailure,
  type SqliteWorkerFailureReason,
  type SqliteWorkerOptions,
  type SqliteWorkerResult,
  type SqliteWorkerSuccess,
} from './ingest/sqlite-worker.ts';

export {
  classifyPath,
  CODEX_ROLLOUT_TYPES,
  DEFAULT_PARSE_LIMITS,
  ingestDirectory,
  ingestFile,
  JSONL_ROUTER_WINDOW,
  readFileSafely,
  routeJsonlBytes,
  walkSourceTree,
  type AcquisitionFsOps,
  type ClaimDecision,
  type ClaimKind,
  type DerivedLink,
  type FieldCatalogEntry,
  type IngestAdapter,
  type IngestFileSecretSummary,
  type IngestOccurrence,
  type IngestOptions,
  type IngestResult,
  type ParsedRecord,
  type ParsedTranscriptResult,
  type ParseLimits,
  type ParseObservation,
  type RenderRole,
  type RouteJsonlResult,
  type SafeReadResult,
  type SearchRole,
  type SecretScanReport,
  type VersionRelationSummary,
  type WalkedEntry,
  type WalkOptions,
} from './ingest/router.ts';

export {
  APP_DIR_NAME,
  CACHEDIR_TAG_SIGNATURE,
  DEV_DIR_NAME,
  detectSyncedFolder,
  ENTRY_NAME_PATTERN,
  hashPath,
  isValidEntryName,
  resetFlushRefusedNoticeForTests,
  resolvePaths,
  WINDOWS_COMPANY_DIR,
  writeFileAtomic,
  type AtomicWriteFsOps,
  type AtomicWriteHandle,
  type AtomicWriteOptions,
  type BuildFlavour,
  type PathRole,
  type Platform,
  type ResolvedPaths,
  type ResolvePathsInput,
  type SyncedPathMatch,
  type SyncedProvider,
} from './paths/index.ts';
export { readPathInputs, type PathEnvironmentInputs } from './paths/inputs.ts';

export {
  buildCustodyEntry,
  canonicalJson,
  capSourceValue,
  GENESIS_PREV_HASH,
  hashBytes,
  hashCanonicalJson,
  hashFileStream,
  hashRecordRow,
  rebuildFromLines,
  SHA256_HEX_RE,
  splitLines,
  toHex,
  type BuiltCustodyEntry,
  type CustodyEntryInput,
  type LineEntry,
  type LineEol,
  type RecordRowFormV1,
  type SplitLinesResult,
} from './provenance/hash.ts';

export * from './provenance/verify.ts';

export {
  CURRENT_SCHEMA_VERSION,
  LibraryStore,
  VIEWSESH_APPLICATION_ID,
  type AcquisitionRow,
  type AppendCustodyInput,
  type CustodyEntryRow,
  type CustodyRuntimeContext,
  type CustodyVerificationResult,
  type InsertAcquisitionInput,
  type InsertObservationInput,
  type InsertOccurrenceInput,
  type InsertRecordInput,
  type InsertVersionRelationInput,
  type LocatorKind,
  type ObservationRow,
  type OccurrenceRow,
  type OpenStoreOptions,
  type RecordRow,
  type RecordWithSourceRow,
  type SchemaMigration,
  type SessionRow,
  type SourceFileRow,
  type StoreSourceFileInput,
  type StoreSourceFileResult,
  type TimeSource,
  type TimestampPrecision,
  type VersionDetailRow,
  type VersionRelationRow,
  type VersionRow,
  type ZoneSource,
} from './store/index.ts';

export * from './export/index.ts';
export * from './logging/index.ts';

export * from './search/index.ts';
