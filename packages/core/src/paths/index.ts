import { AssertionError } from 'node:assert';

export const APP_DIR_NAME = 'viewsesh';
export const DEV_DIR_NAME = 'viewsesh-dev';
export const WINDOWS_COMPANY_DIR = 'nobul';
export const ENTRY_NAME_PATTERN = /^[a-z0-9][a-z0-9._-]{0,127}$/;
export const CACHEDIR_TAG_SIGNATURE = 'Signature: 8a477f597d28d172789f06886806bc55\n';

export type Platform = 'darwin' | 'win32' | 'linux';
export type BuildFlavour = 'release' | 'dev' | 'test';
export type PathRole = 'data' | 'config' | 'cache' | 'state';

export interface ResolvePathsInput {
  readonly platform: Platform;
  readonly homedir: string;
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly flavour: BuildFlavour;
  readonly sourceRoot?: string;
  readonly settingsLibraryPath?: string;
}

export interface ResolvedPaths {
  readonly data: string;
  readonly config: string;
  readonly cache: string;
  readonly state: string;
  readonly settingsFile: string;
  readonly defaultLibrary: string;
}

export type SyncedProvider = 'icloud' | 'cloud-storage' | 'icloud-desktop-docs' | 'onedrive';

export interface SyncedPathMatch {
  readonly provider: SyncedProvider;
  readonly matchedRoot: string;
}

export interface AtomicWriteHandle {
  writeFile(data: Uint8Array): Promise<void>;
  sync(): Promise<void>;
  close(): Promise<void>;
}

export interface AtomicWriteFsOps {
  mkdir(dir: string, options: { recursive: true; mode: number }): Promise<unknown>;
  open(filePath: string, flags: string, mode: number): Promise<AtomicWriteHandle>;
  rename(oldPath: string, newPath: string): Promise<void>;
  unlink(filePath: string): Promise<void>;
}

export interface AtomicWriteOptions {
  readonly platform?: Platform;
  readonly mode?: number;
  readonly dirMode?: number;
  readonly fsOps?: AtomicWriteFsOps;
  readonly retryDelayMs?: number;
  readonly onFlushRefused?: (targetPath: string) => void;
}

function unimplemented(name: string): never {
  throw new AssertionError({ message: `${name} is not implemented` });
}

/**
 * Checks whether a single file or directory basename satisfies RFC-0013 naming rules (REQ-PTH-018).
 *
 * @pre `name` is a single basename string without path separators.
 * @post Returns `true` iff `name` matches `/^[a-z0-9][a-z0-9._-]{0,127}$/`.
 * @undefinedBehaviour None.
 */
export function isValidEntryName(_name: string): boolean {
  return unimplemented('isValidEntryName');
}

/**
 * Purely resolves RFC-0013 application directories and default library path from explicit inputs (REQ-PTH-002..006, REQ-PTH-019, REQ-STO-001, REQ-STO-003, REQ-STO-054).
 *
 * @pre `input.homedir` is a non-empty absolute path for `input.platform`; `input.sourceRoot` is required for `dev`/`test` when `VIEWSESH_DATA_DIR` is unset.
 * @post Never reads `process.env` or `os.homedir()`; resolves `data`, `config`, `cache`, `state`, `settingsFile`, and `defaultLibrary` (release: `VIEWSESH_HOME` -> `settingsLibraryPath` -> `data/library`; dev/test: `VIEWSESH_DATA_DIR` -> `sourceRoot/.viewsesh-dev`).
 * @undefinedBehaviour Throws `Error` when `dev`/`test` flavour omits both `VIEWSESH_DATA_DIR` and `sourceRoot`; relative env or settings overrides fall back to the next tier.
 */
export function resolvePaths(_input: ResolvePathsInput): ResolvedPaths {
  return unimplemented('resolvePaths');
}

/**
 * Classifies whether a path falls inside an RFC-0013 synced-folder root (RFC-0013 Design "Location checks").
 *
 * @pre `targetPath` and `options.homedir` are paths for `options.platform`.
 * @post On `darwin` matches `~/Library/Mobile Documents`, `~/Library/CloudStorage`, `~/Desktop`, and `~/Documents`; on `win32` matches absolute `OneDrive`, `OneDriveConsumer`, and `OneDriveCommercial` env roots; on `linux` returns `null`.
 * @undefinedBehaviour None; non-matching or sibling-prefix paths return `null`.
 */
export function detectSyncedFolder(
  _targetPath: string,
  _options: {
    readonly platform: Platform;
    readonly homedir: string;
    readonly env?: Readonly<Record<string, string | undefined>>;
  },
): SyncedPathMatch | null {
  return unimplemented('detectSyncedFolder');
}

/**
 * Computes the deterministic lowercase SHA-256 hex digest of a file path for pseudonymous logging (P11).
 *
 * @pre `input` is a path string (UTF-8 encoded) or raw OS path bytes.
 * @post Returns a 64-character lowercase hex SHA-256 digest without mutating `input`.
 * @undefinedBehaviour None.
 */
export function hashPath(_input: string | Uint8Array): string {
  return unimplemented('hashPath');
}

/**
 * Resets the process-wide `onFlushRefused` once-per-process guard for isolated unit tests (REQ-PTH-034).
 *
 * @pre Test harness only.
 * @post Allows the next `ERR_ACCESS_DENIED` unflushed atomic write completion in this process to invoke `onFlushRefused`.
 * @undefinedBehaviour None.
 */
export function resetFlushRefusedNoticeForTests(): void {
  unimplemented('resetFlushRefusedNoticeForTests');
}

/**
 * Atomically writes data to a sibling temp file, flushes, closes, and renames over `targetPath` (REQ-PTH-018, REQ-PTH-020..023, REQ-PTH-034, REQ-SEC-501).
 *
 * @pre `targetPath` is a valid file path whose parent directory is creatable; `data` is a `Uint8Array` or UTF-8 string.
 * @post Creates temp file in the target directory with valid RFC-0013 basename and `0o600` mode, flushes (completing unflushed only on `ERR_ACCESS_DENIED` and invoking `onFlushRefused` once per process after rename succeeds), retries `win32` `EBUSY`/`EPERM`/`EACCES` up to 10 times, and preserves any existing target on error.
 * @undefinedBehaviour Rejects with the underlying filesystem error if open, write, non-`ERR_ACCESS_DENIED` sync, close, or rename fails, after best-effort temp-file cleanup.
 */
export async function writeFileAtomic(_targetPath: string, _data: Uint8Array | string, _options?: AtomicWriteOptions): Promise<void> {
  return unimplemented('writeFileAtomic');
}
