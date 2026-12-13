// Electron main-process security: app:// CSP & protocol handler, session blocking, debug-switch check,
// GUI launch/CLI path guards, shell guard, network global blockers, and release crash-reporter policy
// (RFC-0001 REQ-SEC-003, 004, 006, 008, 017, 019, 022, 029..032; P10, P11, D7141-130).
import fs from 'node:fs';
import path from 'node:path';
import { type BuildFlavour, hashPath } from '@viewsesh/core/paths';
import { APP_HOST, APP_SCHEME } from '../shared/ipc-contracts.ts';
import type { ShellLike } from './window-menu.ts';

export const APP_CSP =
  "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'none'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'";
export const APP_SCHEME_PRIVILEGES = Object.freeze({
  standard: true,
  secure: true,
  supportFetchAPI: true,
  bypassCSP: false,
  allowServiceWorkers: false,
  corsEnabled: false,
  stream: false,
});
export const DEBUG_SWITCHES: readonly string[] = ['--remote-debugging-port', '--remote-debugging-pipe', '--inspect', '--inspect-brk', '--js-flags'];
const ALLOWED_SCHEMES = new Set(['app:', 'data:', 'blob:']);
const NETWORK_GLOBALS = ['fetch', 'WebSocket', 'EventSource'] as const;
const CLI_ALLOWED_ENV = new Set(
  'VIEWSESH_HOME VIEWSESH_DATA_DIR HOME USERPROFILE LOCALAPPDATA APPDATA XDG_CONFIG_HOME XDG_DATA_HOME XDG_STATE_HOME XDG_CACHE_HOME'.split(' '),
);
const MIME_BY_EXT: Readonly<Record<string, string>> = Object.fromEntries(
  '.html=text/html; charset=utf-8|.js=text/javascript; charset=utf-8|.mjs=text/javascript; charset=utf-8|.css=text/css; charset=utf-8|.json=application/json; charset=utf-8|.svg=image/svg+xml|.png=image/png|.woff2=font/woff2|.wasm=application/wasm'
    .split('|')
    .map((p) => p.split('=') as [string, string]),
);
export type ProtocolResponse = Readonly<{ status: number; headers: Readonly<Record<string, string>>; body: Uint8Array }>;
export type ElectronProtocolLike = {
  registerSchemesAsPrivileged(schemes: ReadonlyArray<{ scheme: string; privileges: Record<string, boolean> }>): void;
  handle(scheme: string, handler: (request: { url: string }) => Promise<ProtocolResponse> | ProtocolResponse): void;
};
export type ElectronSessionLike = {
  setPermissionRequestHandler(handler: (webContents: unknown, permission: string, callback: (granted: boolean) => void) => void): void;
  setPermissionCheckHandler(handler: (webContents: unknown, permission: string) => boolean): void;
  webRequest: { onBeforeRequest(listener: (details: { url: string }, callback: (resp: { cancel: boolean }) => void) => void): void };
};
export type AppEventsLike = { on?(event: string, listener: (event: { preventDefault(): void }, ...args: unknown[]) => void): void };
export type NetworkBlockLogEntry = Readonly<{ scheme: string; host_sha256: string; url_sha256: string }>;
export type CrashReporterLike = { start(options: Record<string, unknown>): void };

/** Detects forbidden debugging switches in release builds (REQ-SEC-019). @pre `argv` array. @post Matched switch in release, else `null`. @undefinedBehaviour None. */
export function hasForbiddenDebugSwitch(argv: readonly string[], flavour: BuildFlavour): string | null {
  if (flavour !== 'release') return null;
  for (const arg of argv) {
    const lo = arg.toLowerCase();
    const hit = DEBUG_SWITCHES.find((sw) => lo === sw || lo.startsWith(`${sw}=`));
    if (hit) return hit;
  }
  return null;
}

/** Ignores argv paths outside `--cli` mode while keeping CLI args in `--cli` mode (REQ-SEC-017, REQ-SEC-029). @pre `argv` array. @post `[]` in GUI mode; args after `--cli` in CLI mode. @undefinedBehaviour None. */
export const ignoreGuiLaunchPaths = (argv: readonly string[], isCliMode: boolean): readonly string[] => {
  if (!isCliMode) return [];
  const idx = argv.indexOf('--cli');
  return idx >= 0 ? argv.slice(idx + 1) : argv.slice(1);
};

/** Registers `open-file` and `second-instance` guards so GUI mode ignores all OS-delivered path arguments (REQ-SEC-017). @pre App object with optional `on`. @post Prevents `open-file` and ignores `second-instance` argv paths. @undefinedBehaviour None. */
export function attachGuiLaunchGuards(app: AppEventsLike, onFocus?: () => void): void {
  app.on?.('open-file', (ev) => ev.preventDefault());
  app.on?.('second-instance', () => onFocus?.());
}

/** Restricts `--cli` mode path inputs strictly to argv, `VIEWSESH_HOME`, `VIEWSESH_DATA_DIR`, RFC-0013 platform env vars, and settings (REQ-SEC-029). @pre Raw argv/env. @post Strips untrusted env keys and returns only allowed CLI path sources. @undefinedBehaviour None. */
export function resolveCliLaunchInputs(argv: readonly string[], env: Readonly<Record<string, string | undefined>>, settingsLibraryPath?: string) {
  const filteredEnv = Object.fromEntries(Object.entries(env).filter(([k, v]) => CLI_ALLOWED_ENV.has(k) && v !== undefined));
  return { argv: ignoreGuiLaunchPaths(argv, true), env: filteredEnv, ...(settingsLibraryPath ? { settingsLibraryPath } : {}) };
}

/** Resolves an `app://viewsesh/` URL to a canonical regular file strictly inside `rendererRootDir` (REQ-SEC-006). @pre Existing `rendererRootDir`. @post Returns file path + MIME or `{ ok: false, status: 404 }`. @undefinedBehaviour None. */
export function resolveAppAssetPath(
  requestUrl: string,
  rendererRootDir: string,
): { ok: true; filePath: string; contentType: string } | { ok: false; status: 404 } {
  const miss = { ok: false, status: 404 } as const;
  if (!requestUrl || /[\0\\]/.test(requestUrl) || /%2e|%2f|%5c|%00/.test(requestUrl.toLowerCase())) return miss;
  try {
    const parsed = new URL(requestUrl);
    if (
      parsed.protocol !== `${APP_SCHEME}:` ||
      parsed.hostname !== APP_HOST ||
      parsed.port ||
      parsed.username ||
      parsed.password ||
      parsed.pathname.startsWith('//')
    )
      return miss;
    const segs = parsed.pathname.split('/').filter(Boolean);
    if (segs.length === 0 || segs.some((s) => s === '.' || s === '..' || s.includes(':'))) return miss;
    const realRoot = fs.realpathSync(rendererRootDir);
    const realTarget = fs.realpathSync(path.resolve(realRoot, ...segs));
    const rel = path.relative(realRoot, realTarget);
    if (!rel || rel.startsWith('..') || path.isAbsolute(rel) || !fs.statSync(realTarget).isFile()) return miss;
    return { ok: true, filePath: realTarget, contentType: MIME_BY_EXT[path.extname(realTarget).toLowerCase()] ?? 'application/octet-stream' };
  } catch {
    return miss;
  }
}

/** Creates the `app://` protocol handler attaching strict CSP headers to 200 and 404 responses (REQ-SEC-004, REQ-SEC-006). @pre `rendererRootDir` path. @post Returns handler sending `APP_CSP`. @undefinedBehaviour None. */
export function createAppProtocolHandler(
  rendererRootDir: string,
  readFileFn: (filePath: string) => Uint8Array = (p) => fs.readFileSync(p),
): (request: { url: string }) => ProtocolResponse {
  const baseHeaders = { 'Content-Security-Policy': APP_CSP, 'X-Content-Type-Options': 'nosniff' };
  const notFound = (): ProtocolResponse => ({ status: 404, headers: baseHeaders, body: new Uint8Array() });
  return (request) => {
    const resolved = resolveAppAssetPath(request.url, rendererRootDir);
    if (!resolved.ok) return notFound();
    try {
      return { status: 200, headers: { ...baseHeaders, 'Content-Type': resolved.contentType }, body: readFileFn(resolved.filePath) };
    } catch {
      return notFound();
    }
  };
}

/** Registers `app://` without `bypassCSP` and binds the confined asset handler (REQ-SEC-004, 006, 022). @pre Protocol object. @post Scheme registered with `bypassCSP: false`. @undefinedBehaviour None. */
export function registerAppProtocol(protocol: ElectronProtocolLike, rendererRootDir: string): void {
  protocol.registerSchemesAsPrivileged([{ scheme: APP_SCHEME, privileges: { ...APP_SCHEME_PRIVILEGES } }]);
  protocol.handle(APP_SCHEME, createAppProtocolHandler(rendererRootDir));
}

/** Denies every session permission and cancels non-`app:`/`data:`/`blob:` requests, logging only scheme and SHA-256 hashes (REQ-SEC-003, 030, 031). @pre Session object. @post All permissions denied; blocked requests logged hashed. @undefinedBehaviour None. */
export function hardenSession(session: ElectronSessionLike, onBlocked?: (entry: NetworkBlockLogEntry) => void): void {
  session.setPermissionRequestHandler((_wc, _perm, cb) => cb(false));
  session.setPermissionCheckHandler(() => false);
  session.webRequest.onBeforeRequest((details, cb) => {
    let [scheme, host] = ['invalid:', ''];
    try {
      const u = new URL(details.url);
      [scheme, host] = [u.protocol.toLowerCase(), u.hostname.toLowerCase()];
    } catch {}
    if (ALLOWED_SCHEMES.has(scheme)) return cb({ cancel: false });
    onBlocked?.({ scheme, host_sha256: hashPath(host), url_sha256: hashPath(details.url) });
    cb({ cancel: true });
  });
}

/** Blocks passing transcript-derived targets to `shell.openExternal` or `shell.openPath` (REQ-SEC-008). @pre Any target. @post Always throws `Error`. @undefinedBehaviour Throws unconditionally. */
export function assertSafeShellTarget(_target: string, method: 'openExternal' | 'openPath'): never {
  throw new Error(`REQ-SEC-008: shell.${method} is blocked for transcript-derived targets.`);
}

/** Wraps Electron `shell` so `openExternal` and `openPath` unconditionally throw `REQ-SEC-008` while keeping `showItemInFolder` (REQ-SEC-008, REQ-SEC-353). @pre `shell` object. @post Frozen hardened shell facade. @undefinedBehaviour `openExternal`/`openPath` always throw. */
export const createSafeShell = (shell: ShellLike): ShellLike =>
  Object.freeze({
    openExternal: (url: string) => assertSafeShellTarget(url, 'openExternal'),
    openPath: (targetPath: string) => assertSafeShellTarget(targetPath, 'openPath'),
    showItemInFolder: (fullPath: string) => shell.showItemInFolder(fullPath),
  });

/** Replaces `fetch`, `WebSocket`, and `EventSource` globals with throwing logged guards at startup (REQ-SEC-032). @pre Global object. @post Overwrites all three globals. @undefinedBehaviour Invoking any throws `Error`. */
export function blockNetworkGlobals(targetGlobal: Record<string, unknown>, onBlocked?: (globalName: string) => void): void {
  for (const name of NETWORK_GLOBALS) {
    Object.defineProperty(targetGlobal, name, {
      value: (): never => {
        onBlocked?.(name);
        throw new Error(`REQ-SEC-032: outbound network global ${name} is disabled in this process.`);
      },
      writable: false,
      configurable: true,
      enumerable: true,
    });
  }
}

/** Keeps Electron's crash reporter unstarted in release builds (P11, D7141-130, LOG-6). @pre Flavour. @post Never calls `crashReporter.start` and returns `false`. @undefinedBehaviour None. */
export const configureCrashReporter = (_crashReporter: CrashReporterLike, _flavour: BuildFlavour): boolean => false;
