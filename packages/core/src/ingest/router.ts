import type fs from 'node:fs';
import type {
  CustodyEntryRow,
  CustodyRuntimeContext,
  LibraryStore,
  RecordRow,
  StoreSourceFileResult,
  TimeSource,
  TimestampPrecision,
  VersionRow,
  ZoneSource,
} from '../store/index.ts';

export type ClaimKind = 'transcript-candidate' | 'source-set' | 'preserved-file' | 'sidecar' | 'excluded-credential' | 'unclaimed';

export interface ClaimDecision {
  readonly kind: ClaimKind;
  readonly adapter: string | null;
  readonly rule: string;
  readonly outcome: string;
}

export interface ParseLimits {
  readonly parseBytes: number;
  readonly jsonValues: number;
  readonly nesting: number;
}

/**
 * Default record-level hostile-input parse limits (RFC-0002 REQ-SEC-055, REQ-PRV-074; RFC-0003 REQ-ING-022).
 *
 * @pre None; immutable default configuration object.
 * @post Provides default limits of 4 MiB per line/value, 1,000,000 JSON values, and 256 nesting levels.
 * @undefinedBehaviour None.
 */
export const DEFAULT_PARSE_LIMITS: ParseLimits = {
  parseBytes: 4 * 1024 * 1024,
  jsonValues: 1_000_000,
  nesting: 256,
};

export type SearchRole = 'text' | 'tool' | 'harness' | 'none';
export type RenderRole = 'message-text' | 'tool-name' | 'tool-arguments' | 'command-line' | 'tool-result' | 'command-output' | 'other';

export interface FieldCatalogEntry {
  readonly path: string;
  readonly type: string;
  readonly searchRole: SearchRole;
  readonly renderRole: RenderRole;
  readonly tabWidth: number;
  readonly key?: boolean;
  readonly personal?: boolean;
}

export interface ParseObservation {
  readonly kind: 'parse-limit' | 'duplicate-key' | 'no-identity' | 'preserved' | 'same-id';
  readonly lineNo?: number;
  readonly detail: Readonly<Record<string, string | number>>;
}

export interface DerivedLink {
  readonly kind: string;
  readonly method: 'id' | 'sidecar-id' | 'path-id' | 'position';
  readonly from: string;
  readonly to: string;
  readonly resolved: boolean;
  readonly sidecarSha256?: string;
}

export interface SecretScanReport {
  readonly patternListVersion: string;
  readonly counts: Readonly<Record<string, number>>;
  readonly total: number;
}

export interface ParsedRecord {
  readonly lineNo: number;
  readonly byteOffset: number;
  readonly recordSha256: string;
  readonly kind: string;
  readonly role: 'user' | 'assistant' | 'tool' | 'system' | 'harness' | 'none';
  readonly naturalKey: string | null;
  readonly tsRaw: string | null;
  readonly tsUtc: string | null;
  readonly tsPrecision: TimestampPrecision;
  readonly tsZoneSource: ZoneSource;
  readonly tsSource: TimeSource;
  readonly harnessVersion: string | null;
  readonly sessionId: string | null;
  readonly agentId: string | null;
  readonly isSidechain: boolean;
  readonly parentUuid: string | null;
  readonly logicalParentUuid: string | null;
  readonly messageId: string | null;
  readonly requestId: string | null;
  readonly requestRef: string | null;
  readonly model: string | null;
  readonly usage: Readonly<Record<string, unknown>> | null;
  readonly toolCalls: readonly { readonly id: string; readonly name: string }[];
  readonly toolResults: readonly { readonly toolUseId: string; readonly isError: boolean }[];
  readonly uninterpreted: readonly (readonly [string, string])[];
  readonly uninterpretedPaths: readonly string[];
  readonly rawNumbers: Readonly<Record<string, string>>;
  readonly data: Readonly<Record<string, unknown>> | null;
}

export interface ParsedTranscriptResult {
  readonly adapter: string;
  readonly adapterVersion: string;
  readonly harness: string;
  readonly identity: string | null;
  readonly sessionNativeId: string | null;
  readonly mixedSessionIds: boolean;
  readonly damaged: boolean;
  readonly records: readonly ParsedRecord[];
  readonly observations: readonly ParseObservation[];
  readonly links: readonly DerivedLink[];
  readonly timestampInversions: readonly number[];
  readonly secrets: SecretScanReport;
}

export interface IngestAdapter {
  readonly name: string;
  readonly version: string;
  readonly harness: string;
  readonly retention: string;
  readonly claimRules: readonly string[];
  readonly credentialNames: readonly string[];
  readonly nativeHashes: readonly string[];
  readonly catalog: readonly FieldCatalogEntry[];
  matchJsonlLine?(obj: Readonly<Record<string, unknown>>): boolean;
  parseBytes(bytes: Uint8Array, limits?: ParseLimits): ParsedTranscriptResult;
}

export interface RouteJsonlResult {
  readonly adapter: string | null;
  readonly matchedLine: number | null;
  readonly linesTested: number;
}

export interface WalkedEntry {
  readonly relPath: string;
  readonly absPath: string;
  readonly type: 'file' | 'dir' | 'symlink' | 'other';
  readonly linkTarget: string | null;
  readonly linkCount: number;
  readonly size: bigint | null;
  readonly mtimeNs: bigint | null;
  readonly mode: number | null;
  readonly uid: number | null;
  readonly ino: bigint | null;
  readonly dev: bigint | null;
  readonly outsideRoot: boolean;
  readonly skipReason: string | null;
  readonly claim: ClaimDecision | null;
}

export interface AcquisitionFsOps {
  lstatSync(p: string): fs.BigIntStats;
  readdirSync(p: string): string[];
  readlinkSync(p: string): string;
  openSync(p: string, flags: number): number;
  fstatSync(fd: number): fs.BigIntStats;
  readSync(fd: number, buf: Uint8Array, offset: number, length: number, position: number | null): number;
  closeSync(fd: number): void;
}

export interface WalkOptions {
  readonly libraryDir?: string;
  readonly maxDepth?: number;
  readonly fsOps?: AcquisitionFsOps;
}

export interface SafeReadResult {
  readonly ok: boolean;
  readonly bytes?: Uint8Array;
  readonly reason?: string;
}

export interface IngestOccurrence {
  readonly relPath: string;
  readonly type: 'file' | 'dir' | 'symlink' | 'other';
  readonly outcome: string;
  readonly rule: string | null;
  readonly reason: string | null;
  readonly fileSha256: string | null;
  readonly fileId: bigint | null;
  readonly adapter: string | null;
  readonly adapterVersion: string | null;
  readonly linkTarget: string | null;
  readonly linkCount: number;
}

export interface VersionRelationSummary {
  readonly transcriptIdentity: string;
  readonly a: string;
  readonly b: string;
  readonly kind: 'extends' | 'divergent';
  readonly firstDiff: number | null;
}

export interface IngestFileSecretSummary {
  readonly relPath: string;
  readonly fileSha256: string;
  readonly patternListVersion: string;
  readonly counts: Readonly<Record<string, number>>;
  readonly total: number;
}

export interface IngestOptions {
  readonly adapters?: readonly IngestAdapter[];
  readonly context: CustodyRuntimeContext;
  readonly credentialOptIn?: boolean;
  readonly libraryDir?: string;
  readonly maxDepth?: number;
  readonly entryCap?: number;
  readonly limits?: ParseLimits;
  readonly fsOps?: AcquisitionFsOps;
}

export interface IngestResult {
  readonly acquisitionStarted: CustodyEntryRow;
  readonly acquisitionCompleted: CustodyEntryRow;
  readonly occurrences: readonly IngestOccurrence[];
  readonly files: readonly StoreSourceFileResult[];
  readonly versions: readonly VersionRow[];
  readonly records: readonly RecordRow[];
  readonly observations: readonly (ParseObservation & { readonly fileSha256?: string })[];
  readonly relations: readonly VersionRelationSummary[];
  readonly links: readonly DerivedLink[];
  readonly secretReport: readonly IngestFileSecretSummary[];
  readonly entryCapExceeded: boolean;
}

/**
 * Catalogued Codex `RolloutItem` record `type` names recognized by the JSON Lines router (RFC-0003 REQ-ING-004, Content signatures).
 *
 * @pre None; immutable set of Codex rollout types.
 * @post Contains all catalogued Codex `RolloutItem` type identifiers used to match Codex JSONL lines.
 * @undefinedBehaviour None.
 */
export const CODEX_ROLLOUT_TYPES: ReadonlySet<string> = new Set<string>();

/**
 * Maximum number of leading lines tested by the JSON Lines router before returning no match (RFC-0003 REQ-ING-004, REQ-ING-022).
 *
 * @pre None; constant window bound.
 * @post Equals 64 per RFC-0003 REQ-ING-004.
 * @undefinedBehaviour None.
 */
export const JSONL_ROUTER_WINDOW = 64;

const STUB_CUSTODY: CustodyEntryRow = { seq: 0, entryJson: '{}', entryHash: '' };

function emptyIngestResult(): IngestResult {
  return {
    acquisitionStarted: STUB_CUSTODY,
    acquisitionCompleted: STUB_CUSTODY,
    occurrences: [],
    files: [],
    versions: [],
    records: [],
    observations: [],
    relations: [],
    links: [],
    secretReport: [],
    entryCapExceeded: false,
  };
}

/**
 * Classifies a directory entry purely from its relative path, absolute path, and sibling filenames without opening the file (RFC-0003 REQ-ING-003, REQ-ING-015, REQ-SEC-101, REQ-SEC-106, REQ-SEC-107; RFC-0002 REQ-PRV-011, REQ-PRV-054).
 *
 * @pre `relPath` is the POSIX-style path relative to the chosen root; `absPath` is the entry's full path; optional `siblings` lists filenames in the same directory.
 * @post Returns a deterministic `ClaimDecision` applying RFC-0003 precedence (credential list, sidecars, preserved files, then remaining rows in table order) without performing any I/O.
 * @undefinedBehaviour None; empty or unrecognized paths return an unclaimed decision.
 */
export function classifyPath(relPath: string, absPath: string, siblings?: ReadonlySet<string>): ClaimDecision {
  void [relPath, absPath, siblings];
  return { kind: 'unclaimed', adapter: null, rule: 'stub', outcome: 'stub' };
}

/**
 * Routes raw JSON Lines bytes to an adapter by testing at most the first 64 lines in signature table order while skipping over-limit lines (RFC-0003 REQ-ING-004, REQ-ING-022, REQ-ING-023; RFC-0002 REQ-SEC-055).
 *
 * @pre `bytes` holds unmodified file bytes; optional `options.limits` supplies parse bounds (`DEFAULT_PARSE_LIMITS` by default).
 * @post Tests at most `JSONL_ROUTER_WINDOW` lines in order (counting but not parsing lines over `limits.parseBytes`) and returns the first matching adapter, 1-based `matchedLine`, and `linesTested`, or `adapter: null` when none matches.
 * @undefinedBehaviour None; invalid UTF-8, malformed JSON, or empty buffers never throw and yield `adapter: null`.
 */
export function routeJsonlBytes(
  bytes: Uint8Array,
  options?: { readonly limits?: ParseLimits; readonly adapters?: readonly IngestAdapter[] },
): RouteJsonlResult {
  void [bytes, options];
  return { adapter: '__stub__', matchedLine: -1, linesTested: -1 };
}

/**
 * Deterministically walks a source tree without following symlinks, skipping the library directory and non-regular entries, and stopping at depth 64 (RFC-0002 REQ-PRV-001, REQ-SEC-050..053, REQ-SEC-069..071, REQ-SEC-076; RFC-0003 REQ-ING-002).
 *
 * @pre `rootDir` names a readable directory; optional `options.maxDepth` defaults to 64 and `options.fsOps` defaults to `node:fs`.
 * @post Returns `WalkedEntry[]` in deterministic byte-sorted order leaving the source tree unchanged, never following symlinks, never descending into `options.libraryDir` or past `maxDepth`, and never opening files.
 * @undefinedBehaviour Records unreadable directories or unsupported entry types with `skipReason` instead of mutating the source tree.
 */
export function walkSourceTree(rootDir: string, options?: WalkOptions): WalkedEntry[] {
  void [rootDir, options];
  return [];
}

/**
 * Opens and reads a regular file without following links or blocking, verifying open-handle `(dev, ino)` identity against `expected` to detect TOCTOU swaps (RFC-0002 REQ-SEC-063, REQ-SEC-072, REQ-SEC-073, REQ-SEC-054).
 *
 * @pre `absPath` is the target file path; `expected` holds `dev`, `ino`, and `size` captured by `lstatSync`; optional `fsOps` overrides `node:fs`.
 * @post Opens with `O_NOFOLLOW` and `O_NONBLOCK` where supported, verifies `fstatSync` reports a regular file with matching `dev` and `ino`, reads up to `expected.size` bytes, closes the handle, and returns `{ ok: true, bytes }`.
 * @undefinedBehaviour Returns `{ ok: false, reason: 'changed during read' }` on handle type/`dev`/`ino` mismatch or `{ ok: false, reason }` on OS error, always closing any opened file descriptor.
 */
export function readFileSafely(
  absPath: string,
  expected: { readonly dev: bigint; readonly ino: bigint; readonly size: bigint },
  fsOps?: AcquisitionFsOps,
): SafeReadResult {
  void [absPath, expected, fsOps];
  return { ok: false, reason: 'stub' };
}

/**
 * Ingests a directory into `LibraryStore` with entry-cap enforcement, custody logging, read-only acquisition, routing, parsing, preserved files, and secret reporting (RFC-0002 REQ-PRV-001..057, REQ-DED-008, REQ-DED-009, REQ-SEC-050..081; RFC-0003 REQ-ING-002..023, REQ-SEC-101..107).
 *
 * @pre `store` is an open `LibraryStore`; `rootDir` names the chosen acquisition root; `options.context` supplies custody runtime metadata.
 * @post Commits `ingest-started`, counts entries before reading any file (failing with `ingest-failed` and storing nothing when `entryCap` is exceeded), leaves the source tree untouched, stores claimed files and preserved files, continues past per-file failures, and commits the outcome custody entry.
 * @undefinedBehaviour Records unreadable, TOCTOU-swapped, or unparseable files in `occurrences` without aborting remaining files; throws only if `store` itself cannot commit custody entries.
 */
export function ingestDirectory(store: LibraryStore, rootDir: string, options: IngestOptions): IngestResult {
  void [store, rootDir, options];
  return emptyIngestResult();
}

/**
 * Ingests a single file into `LibraryStore` using the same claim, routing, safe-read, preservation, and custody pipeline as `ingestDirectory` (RFC-0002 REQ-PRV-001, REQ-PRV-011, REQ-PRV-033, REQ-DED-008, REQ-DED-009; RFC-0003 REQ-ING-003, REQ-ING-004, REQ-ING-023).
 *
 * @pre `store` is an open `LibraryStore`; `filePath` names the target file; `options.context` supplies custody runtime metadata.
 * @post Commits `ingest-started` and outcome custody entries, classifies and safely reads `filePath` without modifying it, stores bytes and parsed records or `no-identity`/`preserved` observations as applicable, and returns `IngestResult`.
 * @undefinedBehaviour Records excluded, unclaimed, unreadable, or TOCTOU-swapped files in `occurrences` without mutating the source file.
 */
export function ingestFile(store: LibraryStore, filePath: string, options: IngestOptions): IngestResult {
  void [store, filePath, options];
  return emptyIngestResult();
}
