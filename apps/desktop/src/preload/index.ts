// Hardened Electron preload bridge: frozen allow-listed API, File-only drop resolution via webUtils,
// zero raw ipcRenderer exposure, zero main-world path strings, and zero node:sqlite imports (REQ-SEC-015, 026..028, 401; REQ-STO-006).
import { type FieldWindowRequest, IPC_CHANNELS, type PreloadBridgeApi } from '../shared/ipc-contracts.ts';

const TOKEN_RE = /^[0-9a-f]{32}$/;
export type ContextBridgeLike = { exposeInMainWorld(apiKey: string, api: unknown): void };
export type IpcRendererLike = {
  invoke(channel: string, ...args: unknown[]): Promise<unknown>;
  on(channel: string, listener: (_event: unknown, ...args: unknown[]) => void): void;
  removeListener(channel: string, listener: (_event: unknown, ...args: unknown[]) => void): void;
};
export type WebUtilsLike = { getPathForFile(file: unknown): string };
export type PreloadDeps = Readonly<{
  contextBridge: ContextBridgeLike;
  ipcRenderer: IpcRendererLike;
  webUtils: WebUtilsLike;
  isFile?: (value: unknown) => boolean;
}>;

const assertOpaqueToken = (token: unknown): string => {
  if (typeof token !== 'string' || !TOKEN_RE.test(token)) throw new Error('REQ-SEC-028: bridge functions accept only opaque 32-hex single-use tokens.');
  return token;
};

/** Builds the frozen allow-listed `window.viewsesh` bridge API over `ipcRenderer` and `webUtils` (REQ-SEC-015, 026..028, 401, REQ-STO-006). @pre Injected `ipcRenderer` and `webUtils`. @post File-only drop resolution discarding empty results; zero path strings accepted from main world. @undefinedBehaviour Throws on non-`File` drop items or non-token path arguments. */
export function createPreloadBridge(deps: Omit<PreloadDeps, 'contextBridge'>): PreloadBridgeApi {
  const isFile = deps.isFile ?? ((v: unknown): boolean => typeof File !== 'undefined' && v instanceof File);
  const { ipcRenderer, webUtils } = deps;
  const pick = async (channel: string): Promise<string | null> => {
    const res = await ipcRenderer.invoke(channel);
    return typeof res === 'string' && TOKEN_RE.test(res) ? res : null;
  };
  return Object.freeze<PreloadBridgeApi>({
    async resolveDroppedFiles(files) {
      if (!Array.isArray(files)) throw new Error('REQ-SEC-015: drop API accepts only an array of File objects.');
      const resolvedPaths: string[] = [];
      for (const item of files) {
        if (!isFile(item)) throw new Error('REQ-SEC-015: drop API accepts only File objects.');
        const p = webUtils.getPathForFile(item);
        if (typeof p === 'string' && p.trim().length > 0) resolvedPaths.push(p);
      }
      if (resolvedPaths.length === 0) return [];
      const res = await ipcRenderer.invoke(IPC_CHANNELS.DROP_RESOLVE, resolvedPaths);
      return Array.isArray(res) ? res.filter((t): t is string => typeof t === 'string') : [];
    },
    pickFolder: () => pick(IPC_CHANNELS.DIALOG_PICK_FOLDER),
    pickExportDestination: () => pick(IPC_CHANNELS.DIALOG_PICK_EXPORT),
    startIngest: async (token, custodian) =>
      ipcRenderer.invoke(IPC_CHANNELS.INGEST_START, { token: assertOpaqueToken(token), ...(custodian !== undefined ? { custodian: String(custodian) } : {}) }),
    setLibraryLocation: async (token) => ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_SET_LOCATION, { token: assertOpaqueToken(token) }),
    startExport: async (token, options) => ipcRenderer.invoke(IPC_CHANNELS.EXPORT_START, { token: assertOpaqueToken(token), options }),
    getSettings: async () => {
      const res = await ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_GET);
      return typeof res === 'object' && res !== null ? (res as Readonly<Record<string, unknown>>) : {};
    },
    setSetting: async (key, value) => {
      if (key === 'library') throw new Error('REQ-SEC-028: library location changes only through a folder-dialog token.');
      return ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_SET, { key, value });
    },
    requestPage: (request) => ipcRenderer.invoke(IPC_CHANNELS.RENDER_PAGE, request),
    requestFieldWindow: (request: FieldWindowRequest) => ipcRenderer.invoke(IPC_CHANNELS.RENDER_FIELD_WINDOW, request),
    relayLog: (record) => ipcRenderer.invoke(IPC_CHANNELS.LOG_RELAY, record),
    onCommand(listener) {
      const wrapped = (_event: unknown, commandId: unknown): void => {
        if (typeof commandId === 'string') listener(commandId);
      };
      ipcRenderer.on(IPC_CHANNELS.COMMAND_INVOKE, wrapped);
      return () => ipcRenderer.removeListener(IPC_CHANNELS.COMMAND_INVOKE, wrapped);
    },
  });
}

/** Exposes the frozen allow-listed `viewsesh` API via `contextBridge` (REQ-SEC-015, 026..028, 401). @pre `contextBridge` available. @post Exposes frozen `window.viewsesh` with zero raw `ipcRenderer`. @undefinedBehaviour None. */
export function exposePreloadBridge(deps: PreloadDeps): PreloadBridgeApi {
  const api = createPreloadBridge(deps);
  deps.contextBridge.exposeInMainWorld('viewsesh', api);
  return api;
}
