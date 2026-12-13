import fs from 'node:fs/promises';
import path from 'node:path';
import { hashBytes } from '../provenance/hash.ts';

/** Canonical product display name shared across core, CLI, desktop, and packager (REQ-BLD-075, REQ-STO-055). @pre None. @post Always `'viewsesh'`. @undefinedBehaviour None. */
export const PRODUCT_NAME = 'viewsesh';
/** Canonical reverse-DNS application identifier shared across core, CLI, desktop, and packager (REQ-BLD-075, REQ-STO-055). @pre None. @post Always `'tech.nobul.viewsesh'`. @undefinedBehaviour None. */
export const APP_ID = 'tech.nobul.viewsesh';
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

const UTF8 = new TextEncoder();
const WIN_RETRY = new Set(['EPERM', 'EBUSY', 'EACCES']);
const DARWIN_SYNCED: readonly [SyncedProvider, string][] = [
  ['icloud', 'Library/Mobile Documents'],
  ['cloud-storage', 'Library/CloudStorage'],
  ['icloud-desktop-docs', 'Desktop'],
  ['icloud-desktop-docs', 'Documents'],
];
let [flushRefusedNotified, tempCounter] = [false, 0];

const abs = (v: string | undefined, p: typeof path.posix): string | undefined => (v && p.isAbsolute(v) ? v : undefined);
const errCode = (e: unknown): string | undefined => (typeof e === 'object' && e !== null && 'code' in e && typeof e.code === 'string' ? e.code : undefined);
const trimSep = (n: string, p: typeof path.posix): string => (n.length > p.parse(n).root.length && n.endsWith(p.sep) ? n.slice(0, -1) : n);
const underRoot = (t: string, r: string, sep: string): boolean => t === r || t.startsWith(r.endsWith(sep) ? r : r + sep);

async function winRetry(op: () => Promise<void>, isWin: boolean, delayMs: number): Promise<void> {
  for (let i = 0; ; i += 1) {
    try {
      return await op();
    } catch (err) {
      if (!isWin || i >= 10 || !WIN_RETRY.has(errCode(err) ?? '')) throw err;
      if (delayMs > 0) await new Promise<void>((r) => setTimeout(r, delayMs));
    }
  }
}

/**
 * Checks whether a single file or directory basename satisfies RFC-0013 naming rules (REQ-PTH-018).
 *
 * @pre `name` is a single basename string without path separators.
 * @post Returns `true` iff `name` matches `/^[a-z0-9][a-z0-9._-]{0,127}$/`.
 * @undefinedBehaviour None.
 */
export function isValidEntryName(name: string): boolean {
  return ENTRY_NAME_PATTERN.test(name);
}

/**
 * Purely resolves RFC-0013 application directories and default library path from explicit inputs (REQ-PTH-002..006, REQ-PTH-019, REQ-STO-001, REQ-STO-003, REQ-STO-054).
 *
 * @pre `input.homedir` is a non-empty absolute path for `input.platform`; `input.sourceRoot` is required for `dev`/`test` when `VIEWSESH_DATA_DIR` is unset.
 * @post Never reads `process.env` or `os.homedir()`; resolves `data`, `config`, `cache`, `state`, `settingsFile`, and `defaultLibrary` (release: `VIEWSESH_HOME` -> `settingsLibraryPath` -> `data/library`; dev/test: `VIEWSESH_DATA_DIR` -> `sourceRoot/.viewsesh-dev`).
 * @undefinedBehaviour Throws `Error` when `dev`/`test` flavour omits both `VIEWSESH_DATA_DIR` and `sourceRoot`; relative env or settings overrides fall back to the next tier.
 */
export function resolvePaths({ platform, homedir: h, env, flavour, sourceRoot, settingsLibraryPath }: ResolvePathsInput): ResolvedPaths {
  const app = flavour === 'release' ? APP_DIR_NAME : DEV_DIR_NAME;
  const p = platform === 'win32' ? path.win32 : path.posix;
  const x = (k: string, fb: string) => p.join(abs(env['XDG_' + k + '_HOME'], p) ?? p.join(h, fb), app);
  const sup = p.join(h, 'Library/Application Support', app);
  const win = p.join(abs(env.LOCALAPPDATA, p) ?? p.join(h, 'AppData/Local'), WINDOWS_COMPANY_DIR, app);
  const roles =
    platform === 'darwin'
      ? { data: sup, config: sup, state: sup, cache: p.join(h, 'Library/Caches', app) }
      : platform === 'win32'
        ? { data: win, config: win, cache: p.join(win, 'cache'), state: win }
        : { data: x('DATA', '.local/share'), config: x('CONFIG', '.config'), cache: x('CACHE', '.cache'), state: x('STATE', '.local/state') };
  const defaultLibrary =
    flavour === 'release'
      ? (abs(env.VIEWSESH_HOME, p) ?? abs(settingsLibraryPath, p) ?? p.join(roles.data, 'library'))
      : (abs(env.VIEWSESH_DATA_DIR, p) ?? (sourceRoot ? p.join(sourceRoot, '.viewsesh-dev') : undefined));
  if (!defaultLibrary) throw new Error('resolvePaths requires VIEWSESH_DATA_DIR or sourceRoot for dev/test flavour');
  return { ...roles, settingsFile: p.join(roles.config, 'settings.json'), defaultLibrary };
}

/**
 * Classifies whether a path falls inside an RFC-0013 synced-folder root (REQ-SEC-515, RFC-0013 Design "Location checks").
 *
 * @pre `targetPath` and `options.homedir` are paths for `options.platform`.
 * @post On `darwin` matches `~/Library/Mobile Documents`, `~/Library/CloudStorage`, `~/Desktop`, and `~/Documents`; on `win32` matches absolute `OneDrive`, `OneDriveConsumer`, and `OneDriveCommercial` env roots; on `linux` returns `null`.
 * @undefinedBehaviour None; non-matching or sibling-prefix paths return `null`.
 */
export function detectSyncedFolder(
  targetPath: string,
  options: { readonly platform: Platform; readonly homedir: string; readonly env?: Readonly<Record<string, string | undefined>> },
): SyncedPathMatch | null {
  if (options.platform === 'linux') return null;
  const isWin = options.platform === 'win32';
  const p = isWin ? path.win32 : path.posix;
  const target = trimSep(p.normalize(targetPath), p);
  const candidates: readonly [SyncedProvider, string | undefined][] = isWin
    ? (['OneDrive', 'OneDriveConsumer', 'OneDriveCommercial'] as const).map((k) => ['onedrive', abs(options.env?.[k], p)])
    : DARWIN_SYNCED.map(([prov, rel]) => [prov, p.join(options.homedir, rel)]);
  for (const [provider, raw] of candidates) {
    const matchedRoot = raw ? trimSep(p.normalize(raw), p) : undefined;
    if (matchedRoot && underRoot(isWin ? target.toLowerCase() : target, isWin ? matchedRoot.toLowerCase() : matchedRoot, p.sep)) {
      return { provider, matchedRoot };
    }
  }
  return null;
}

/**
 * Computes the deterministic lowercase SHA-256 hex digest of a file path for pseudonymous logging (REQ-SEC-525, D7141-134, P11).
 *
 * @pre `input` is a path string (UTF-8 encoded) or raw OS path bytes.
 * @post Returns a 64-character lowercase hex SHA-256 digest without mutating `input`.
 * @undefinedBehaviour None.
 */
export function hashPath(input: string | Uint8Array): string {
  return hashBytes(typeof input === 'string' ? UTF8.encode(input) : input);
}

/**
 * Resets the process-wide `onFlushRefused` once-per-process guard for isolated unit tests (REQ-PTH-034).
 *
 * @pre Test harness only.
 * @post Allows the next `ERR_ACCESS_DENIED` unflushed atomic write completion in this process to invoke `onFlushRefused`.
 * @undefinedBehaviour None.
 */
export function resetFlushRefusedNoticeForTests(): void {
  flushRefusedNotified = false;
}

/**
 * Atomically writes data to a sibling temp file, flushes, closes, and renames over `targetPath` (REQ-PTH-018, REQ-PTH-020..023, REQ-PTH-034, REQ-SEC-501).
 *
 * @pre `targetPath` is a valid file path whose parent directory is creatable; `data` is a `Uint8Array` or UTF-8 string.
 * @post Creates temp file in the target directory with valid RFC-0013 basename and `0o600` mode, flushes (completing unflushed only on `ERR_ACCESS_DENIED` and invoking `onFlushRefused` once per process after rename succeeds), retries `win32` `EBUSY`/`EPERM`/`EACCES` up to 10 times, and preserves any existing target on error.
 * @undefinedBehaviour Rejects with the underlying filesystem error if open, write, non-`ERR_ACCESS_DENIED` sync, close, or rename fails, after best-effort temp-file cleanup.
 */
export async function writeFileAtomic(targetPath: string, data: Uint8Array | string, options?: AtomicWriteOptions): Promise<void> {
  const isWin = (options?.platform ?? process.platform) === 'win32';
  const p = isWin ? path.win32 : path.posix;
  const fsOps: AtomicWriteFsOps = options?.fsOps ?? { mkdir: fs.mkdir, open: fs.open, rename: fs.rename, unlink: fs.unlink };
  const delayMs = options?.retryDelayMs ?? 25;
  const dir = p.dirname(targetPath);
  tempCounter += 1;
  const tmpPath = p.join(dir, `tmp-${process.pid}-${tempCounter}-${process.hrtime.bigint()}`);
  await fsOps.mkdir(dir, { recursive: true, mode: options?.dirMode ?? 0o700 });
  const handle = await fsOps.open(tmpPath, 'wx', options?.mode ?? 0o600);
  let [closed, flushRefused] = [false, false];
  try {
    await handle.writeFile(typeof data === 'string' ? UTF8.encode(data) : data);
    await handle.sync().catch((err: unknown) => {
      if (errCode(err) !== 'ERR_ACCESS_DENIED') throw err;
      flushRefused = true;
    });
    closed = true;
    await handle.close();
    await winRetry(() => fsOps.rename(tmpPath, targetPath), isWin, delayMs);
  } catch (err) {
    if (!closed) await handle.close().catch(() => undefined);
    await winRetry(() => fsOps.unlink(tmpPath), isWin, delayMs).catch(() => undefined);
    throw err;
  }
  if (flushRefused && !flushRefusedNotified && options?.onFlushRefused) {
    flushRefusedNotified = true;
    options.onFlushRefused(targetPath);
  }
}
