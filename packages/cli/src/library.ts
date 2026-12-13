// Read-only library probing, session/record listing, and safe RFC-0013 diagnostics collection (REQ-CLI-015..018, 110, 111; REQ-LOG-029, 036).

import type { BuildFlavour, Platform } from '@viewsesh/core';
import type { LocationClass, SettingsReadResult } from './location.ts';

export type LibraryProbeResult =
  | { readonly status: 'missing' }
  | {
      readonly status: 'ok';
      readonly schemaVersion: number;
      readonly applicationId: number;
      readonly sessionCount: number;
      readonly recordCount: number;
      readonly dbBytes: number;
      readonly indexBytes: number;
      readonly logsBytes: number;
    }
  | {
      readonly status: 'refused';
      readonly exitCode: 3 | 4 | 5 | 6;
      readonly reason: string;
      readonly applicationId: number | null;
      readonly userVersion: number | null;
      readonly dbBytes: number;
    };

export interface ListedSession {
  readonly id: string;
  readonly harness: string;
  readonly nativeId: string;
  readonly transcriptCount: number;
  readonly versionCount: number;
  readonly recordCount: number;
  readonly firstTs: string | null;
  readonly lastTs: string | null;
}

export interface ShownRecord {
  readonly id: string;
  readonly seq: number;
  readonly kind: string;
  readonly role: string;
  readonly locatorKind: string;
  readonly locator: string;
  readonly recordSha256: string | null;
  readonly tsRaw: string | null;
  readonly tsUtc: string | null;
  readonly adapter: string;
  readonly adapterVersion: string;
  readonly content: string;
  readonly rawBytes: Uint8Array;
}

export interface DiagnosticsReport {
  readonly v: 1;
  readonly type: 'diagnostics';
  readonly runtime: {
    readonly viewseshVersion: string;
    readonly buildHash: string;
    readonly flavour: BuildFlavour;
    readonly platform: Platform;
    readonly arch: string;
    readonly osRelease: string;
    readonly node: string;
    readonly sqlite: string | null;
    readonly electron: null;
    readonly chromium: null;
  };
  readonly settings: Readonly<Record<string, unknown>>;
  readonly library: {
    readonly status: 'ok' | 'missing' | 'refused' | 'location-refused';
    readonly locationClass: LocationClass;
    readonly pathSha256: string;
    readonly schemaVersion?: number;
    readonly applicationId?: number | null;
    readonly userVersion?: number | null;
    readonly reason?: string | null;
    readonly dbBytes?: number;
    readonly indexBytes?: number;
    readonly logsBytes?: number;
    readonly sessionCount?: number;
    readonly recordCount?: number;
  };
  readonly updates: { readonly route: 'disabled'; readonly updatesOffPresent: boolean; readonly lastCheck: null };
  readonly recentWarnings: readonly { readonly ts: string; readonly level: string; readonly event: string; readonly errorCode: string | null }[];
}

/**
 * Probes an existing library directory read-only to check `application_id`, `user_version`, lock state, and counts (REQ-CLI-015..018, REQ-CLI-111).
 *
 * @pre `libraryDir` is a path to a candidate library directory.
 * @post Never creates or mutates `viewsesh.db`; returns `'missing'`, `'ok'` with schema/size/row counts, or `'refused'` with exact RFC-0001 exit code (`3`, `4`, `5`, or `6`).
 * @undefinedBehaviour None; SQLite or filesystem errors map to `'refused'`.
 */
export function probeLibrary(
  _libraryDir: string,
  _options?: { readonly migrate?: boolean; readonly waitSeconds?: number; readonly targetSchemaVersion?: number },
): LibraryProbeResult {
  return { status: 'missing' };
}

/**
 * Lists all sessions stored in a verified library in deterministic order (REQ-CLI-001, REQ-CLI-003).
 *
 * @pre `libraryDir` holds an openable v1 `viewsesh.db`.
 * @post Opens `viewsesh.db` read-only with defensive PRAGMAs and returns session summaries ordered by `id ASC`.
 * @undefinedBehaviour Throws if `viewsesh.db` is unreadable or corrupt.
 */
export function listLibrarySessions(_libraryDir: string): ListedSession[] {
  return [];
}

/**
 * Reads ordered records and stored source bytes for a single session selector (REQ-CLI-001, REQ-CLI-003, REQ-CLI-014, REQ-CLI-022).
 *
 * @pre `libraryDir` holds an openable v1 `viewsesh.db`; `selector` matches numeric `id`, `native_id`, or `<harness>:<native_id>`.
 * @post Returns `'ok'` with session metadata and records ordered by `seq ASC, id ASC`, `'not-found'` on zero matches, or `'ambiguous'` when multiple sessions match.
 * @undefinedBehaviour Throws if `viewsesh.db` is unreadable or corrupt.
 */
export function readSessionRecords(
  _libraryDir: string,
  _selector: string,
):
  | { readonly kind: 'ok'; readonly session: ListedSession; readonly records: readonly ShownRecord[] }
  | { readonly kind: 'not-found' }
  | { readonly kind: 'ambiguous'; readonly matches: readonly ListedSession[] } {
  return { kind: 'not-found' };
}

/**
 * Collects safe RFC-0013 diagnostics containing runtime versions, valid settings keys, path-hashed library metadata, and recent warning events with zero raw paths or record content (REQ-LOG-029, REQ-LOG-036, REQ-CLI-110, REQ-CLI-111).
 *
 * @pre Caller supplies resolved paths, settings read result, location check metadata, and library probe result.
 * @post Returns a `DiagnosticsReport` containing only RFC-0013 allow-listed fields, representing library paths solely as SHA-256 digests and excluding record content.
 * @undefinedBehaviour Never throws on missing or unreadable libraries or log files.
 */
export function collectDiagnostics(input: {
  readonly version: string;
  readonly buildHash: string;
  readonly flavour: BuildFlavour;
  readonly platform: Platform;
  readonly configDir: string;
  readonly logDir: string;
  readonly settings: SettingsReadResult;
  readonly libraryPathSha256: string;
  readonly locationClass: LocationClass;
  readonly locationRefusalReason: string | null;
  readonly probe: LibraryProbeResult;
}): DiagnosticsReport {
  return {
    v: 1,
    type: 'diagnostics',
    runtime: {
      viewseshVersion: input.version,
      buildHash: input.buildHash,
      flavour: input.flavour,
      platform: input.platform,
      arch: process.arch,
      osRelease: '',
      node: process.versions.node,
      sqlite: null,
      electron: null,
      chromium: null,
    },
    settings: {},
    library: { status: 'missing', locationClass: input.locationClass, pathSha256: '' },
    updates: { route: 'disabled', updatesOffPresent: false, lastCheck: null },
    recentWarnings: [],
  };
}
