// RED stub for apps/desktop/src/preload/index.ts.
import type { PreloadBridgeApi } from '../shared/ipc-contracts.ts';

export interface ContextBridgeLike {
  exposeInMainWorld(apiKey: string, api: unknown): void;
}
export interface IpcRendererLike {
  invoke(channel: string, ...args: unknown[]): Promise<unknown>;
  on(channel: string, listener: (_event: unknown, ...args: unknown[]) => void): void;
  removeListener(channel: string, listener: (_event: unknown, ...args: unknown[]) => void): void;
}
export interface WebUtilsLike {
  getPathForFile(file: unknown): string;
}
export interface PreloadDeps {
  readonly contextBridge: ContextBridgeLike;
  readonly ipcRenderer: IpcRendererLike;
  readonly webUtils: WebUtilsLike;
  readonly isFile?: (value: unknown) => boolean;
}

export function createPreloadBridge(_deps: Omit<PreloadDeps, 'contextBridge'>): PreloadBridgeApi {
  return {
    resolveDroppedFiles: async () => [],
    pickFolder: async () => null,
    pickExportDestination: async () => null,
    startIngest: async () => undefined,
    setLibraryLocation: async () => undefined,
    startExport: async () => undefined,
    getSettings: async () => ({}),
    setSetting: async () => undefined,
    requestPage: async () => undefined,
    requestFieldWindow: async () => undefined,
    relayLog: async () => undefined,
    onCommand: () => () => {},
  };
}

export function exposePreloadBridge(_deps: PreloadDeps): PreloadBridgeApi {
  return createPreloadBridge(_deps);
}
