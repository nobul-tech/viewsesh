// RED stub for apps/desktop/src/main/security.ts.
import type { BuildFlavour } from '@viewsesh/core/paths';

export const APP_CSP = '';
export const APP_SCHEME_PRIVILEGES = Object.freeze({
  standard: false,
  secure: false,
  supportFetchAPI: false,
  bypassCSP: true,
  allowServiceWorkers: false,
  corsEnabled: false,
  stream: false,
});
export const DEBUG_SWITCHES: readonly string[] = [];

export interface ProtocolResponse {
  readonly status: number;
  readonly headers: Readonly<Record<string, string>>;
  readonly body: Uint8Array;
}
export interface ElectronProtocolLike {
  registerSchemesAsPrivileged(schemes: ReadonlyArray<{ scheme: string; privileges: Record<string, boolean> }>): void;
  handle(scheme: string, handler: (request: { url: string }) => Promise<ProtocolResponse> | ProtocolResponse): void;
}
export interface ElectronSessionLike {
  setPermissionRequestHandler(handler: (webContents: unknown, permission: string, callback: (granted: boolean) => void) => void): void;
  setPermissionCheckHandler(handler: (webContents: unknown, permission: string) => boolean): void;
  webRequest: {
    onBeforeRequest(listener: (details: { url: string }, callback: (resp: { cancel: boolean }) => void) => void): void;
  };
}
export interface NetworkBlockLogEntry {
  readonly scheme: string;
  readonly host_sha256: string;
  readonly url_sha256: string;
}
export interface CrashReporterLike {
  start(options: Record<string, unknown>): void;
}

export function hasForbiddenDebugSwitch(_argv: readonly string[], _flavour: BuildFlavour): string | null {
  return null;
}
export function ignoreGuiLaunchPaths(argv: readonly string[], _isCliMode: boolean): readonly string[] {
  return argv;
}
export function resolveCliLaunchInputs(_argv: readonly string[], _env: Readonly<Record<string, string | undefined>>, _settingsLibraryPath?: string) {
  return { argv: [] as readonly string[], env: {} as Readonly<Record<string, string | undefined>> };
}
export function resolveAppAssetPath(_requestUrl: string, _rendererRootDir: string): { ok: true; filePath: string; contentType: string } | { ok: false; status: 404 } {
  return { ok: false, status: 404 };
}
export function createAppProtocolHandler(
  _rendererRootDir: string,
  _readFileFn?: (filePath: string) => Uint8Array,
): (request: { url: string }) => ProtocolResponse {
  return () => ({ status: 500, headers: {}, body: new Uint8Array() });
}
export function registerAppProtocol(_protocol: ElectronProtocolLike, _rendererRootDir: string): void {}
export function hardenSession(_session: ElectronSessionLike, _onBlocked?: (entry: NetworkBlockLogEntry) => void): void {}
export function assertSafeShellTarget(_target: string, _method: 'openExternal' | 'openPath'): void {}
export function blockNetworkGlobals(_targetGlobal: Record<string, unknown>, _onBlocked?: (globalName: string) => void): void {}
export function configureCrashReporter(_crashReporter: CrashReporterLike, _flavour: BuildFlavour): boolean {
  return true;
}
