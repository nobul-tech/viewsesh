// CLI directory-role resolution, settings reader, and RFC-0013 network/synced library location checks (REQ-STO-004, 053, 055; REQ-PTH-007; REQ-SEC-512..517, 531, 534..536).

import type { Platform, ResolvedPaths, ResolvePathsInput } from '@viewsesh/core';

export type LocationClass = 'local' | 'synced' | 'network' | 'unknown';

export interface LocationCheckDeps {
  readonly realpath?: (targetPath: string) => string;
  readonly readMountInfo?: () => string | null;
  readonly runMount?: () => string | null;
  readonly statfsType?: (targetPath: string) => number | null;
}

export interface LocationCheckResult {
  readonly locationClass: LocationClass;
  readonly checkedPath: string;
  readonly checkedPathSha256: string;
  readonly fsType: string | null;
  readonly reason: string | null;
  readonly syncedConfirmed: boolean;
  readonly outsideWindowsProfile: boolean;
}

export type SettingsReadResult =
  | { readonly kind: 'absent' }
  | {
      readonly kind: 'ok';
      readonly library?: string;
      readonly confirmedLocations: ReadonlySet<string>;
      readonly validSettings: Readonly<Record<string, unknown>>;
    }
  | { readonly kind: 'error'; readonly reason: string };

/**
 * Resolves RFC-0013 directory roles for the CLI identically to the desktop app via `@viewsesh/core` without Electron imports (REQ-STO-004, REQ-STO-055, REQ-PTH-007, CLI-6).
 *
 * @pre `input` satisfies `@viewsesh/core` `resolvePaths` pre-conditions.
 * @post Returns the exact `ResolvedPaths` produced by `@viewsesh/core` `resolvePaths` without importing Electron.
 * @undefinedBehaviour Propagates `resolvePaths` errors when `dev`/`test` omits both `VIEWSESH_DATA_DIR` and `sourceRoot`.
 */
export function resolveCliPaths(_input: ResolvePathsInput): ResolvedPaths {
  return { data: '', config: '', cache: '', state: '', settingsFile: '', defaultLibrary: '' };
}

/**
 * Reads and validates `settings.json` in the config role directory without mutating it (REQ-STO-008, REQ-STO-050, REQ-STO-053, REQ-LOG-036, REQ-SEC-534).
 *
 * @pre `settingsFile` is an absolute path to `settings.json`.
 * @post Returns `'absent'` on `ENOENT`, `'ok'` with valid RFC-0011 settings keys and confirmed location hashes, or `'error'` when unreadable or malformed JSON.
 * @undefinedBehaviour Never modifies or creates `settings.json`.
 */
export function readCliSettings(_settingsFile: string): SettingsReadResult {
  return { kind: 'absent' };
}

/**
 * Classifies a candidate library path as `local`, `synced`, `network`, or `unknown` per RFC-0013 "Location checks" (REQ-SEC-512..517, REQ-SEC-531, REQ-SEC-534..536, D7141-154).
 *
 * @pre `libraryDir` is a candidate library directory path; `options` supplies platform, homedir, env, optional confirmed hashes, and optional injected filesystem probes.
 * @post Computes the checked real path of the nearest existing ancestor joined with remaining segments (case-folded on Windows), hashes it, detects network/synced/unknown mounts, and checks Windows profile containment.
 * @undefinedBehaviour Falls back safely when OS mount probes are unavailable without crashing.
 */
export function checkLibraryLocation(
  libraryDir: string,
  _options: {
    readonly platform: Platform;
    readonly homedir: string;
    readonly env: Readonly<Record<string, string | undefined>>;
    readonly confirmedLocations?: ReadonlySet<string>;
    readonly deps?: LocationCheckDeps;
  },
): LocationCheckResult {
  return {
    locationClass: 'local',
    checkedPath: libraryDir,
    checkedPathSha256: '',
    fsType: null,
    reason: null,
    syncedConfirmed: false,
    outsideWindowsProfile: false,
  };
}
