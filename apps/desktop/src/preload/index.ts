// Hardened Electron preload bridge: frozen allow-listed API, File-only drop resolution via webUtils,
// zero raw ipcRenderer exposure, zero main-world path strings, and zero node:sqlite imports (REQ-SEC-015, 026..028, 401; REQ-STO-006;
// ingest results, events and file lists: REQ-UI-014, 015, 064, REQ-SEC-012).
import {
  DROP_REFUSALS,
  type DropItemResult,
  type FieldWindowRequest,
  IPC_CHANNELS,
  type IngestEvent,
  type PreloadBridgeApi,
  readIngestFilesRequest,
} from '../shared/ipc-contracts.ts';

const TOKEN_RE = /^[0-9a-f]{32}$/;
const INGEST_EVENT_TYPES: ReadonlySet<unknown> = new Set(['queued', 'started', 'outcome', 'failed', 'cancelled']);
const isCount = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 0;
const asRecord = (v: unknown): Record<string, unknown> | null =>
  typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
const readDropItem = (v: unknown): DropItemResult | null => {
  const item = asRecord(v);
  if (item?.kind === 'folder' && typeof item.token === 'string' && TOKEN_RE.test(item.token)) return { kind: 'folder', token: item.token };
  const reason = DROP_REFUSALS.find((r) => r === item?.reason);
  return item?.kind === 'refused' && reason ? { kind: 'refused', reason } : null;
};
const isIngestEvent = (v: unknown): v is IngestEvent => {
  const e = asRecord(v);
  if (!e || !INGEST_EVENT_TYPES.has(e.type) || typeof e.jobId !== 'string') return false;
  if (e.type === 'failed') return typeof e.code === 'string';
  return e.type !== 'outcome' || (asRecord(e.counts) !== null && [e.files, e.records, e.secretFiles, e.secretTotal].every(isCount));
};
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
    async resolveDrop(files) {
      if (!Array.isArray(files) || !files.every(isFile)) throw new Error('REQ-SEC-015: drop API accepts only an array of File objects.');
      const items = files.map((file: unknown) => {
        const name = (file as { name?: unknown }).name;
        const p = webUtils.getPathForFile(file);
        return { name: typeof name === 'string' ? name : '', path: typeof p === 'string' && p.trim().length > 0 ? p : null };
      });
      const paths = items.flatMap((item) => (item.path === null ? [] : [item.path]));
      const answer = paths.length > 0 ? await ipcRenderer.invoke(IPC_CHANNELS.DROP_RESOLVE, paths) : [];
      const results = Array.isArray(answer) && answer.length === paths.length ? answer.map(readDropItem) : [null];
      if (results.includes(null)) throw new Error('REQ-UI-015: the drop-resolution answer is not one valid result per path.');
      const resolved = results as DropItemResult[];
      let next = 0;
      return items.map(({ name, path }) => {
        if (path === null) return { kind: 'refused' as const, reason: 'not-a-folder' as const, name };
        const result = resolved[next];
        next += 1;
        return { ...(result as DropItemResult), name };
      });
    },
    onIngestEvent(listener) {
      const wrapped = (_event: unknown, payload: unknown): void => {
        if (isIngestEvent(payload)) listener(payload);
      };
      ipcRenderer.on(IPC_CHANNELS.INGEST_EVENT, wrapped);
      return () => ipcRenderer.removeListener(IPC_CHANNELS.INGEST_EVENT, wrapped);
    },
    async listIngestFiles(request) {
      const checked = readIngestFilesRequest(request);
      if (!checked) throw new Error('REQ-SEC-002: invalid ingest file-list request.');
      const answer = asRecord(await ipcRenderer.invoke(IPC_CHANNELS.INGEST_FILES, checked));
      const relPaths = answer?.relPaths;
      if (!answer || !isCount(answer.total) || !Array.isArray(relPaths) || !relPaths.every((p) => typeof p === 'string'))
        throw new Error('REQ-SEC-012: invalid ingest file-list answer.');
      return { total: answer.total, relPaths: [...relPaths] };
    },
  });
}

/** Exposes the frozen allow-listed `viewsesh` API via `contextBridge` (REQ-SEC-015, 026..028, 401). @pre `contextBridge` available. @post Exposes frozen `window.viewsesh` with zero raw `ipcRenderer`. @undefinedBehaviour None. */
export function exposePreloadBridge(deps: PreloadDeps): PreloadBridgeApi {
  const api = createPreloadBridge(deps);
  deps.contextBridge.exposeInMainWorld('viewsesh', api);
  return api;
}
