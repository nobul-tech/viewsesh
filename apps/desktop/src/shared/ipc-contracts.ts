// Shared IPC contracts, channel allow-lists, and UI/security constants for @viewsesh/desktop (REQ-STO-006; ingest: REQ-UI-014, 015, 064, REQ-SEC-002, 012).
export const APP_SCHEME = 'app';
export const APP_HOST = 'viewsesh';
export const APP_ORIGIN = 'app://viewsesh';
export type WindowType = 'main' | 'export';
export type DropTokenKind = 'drop' | 'folder-dialog' | 'save-dialog';
export type AppearanceSetting = 'system' | 'light' | 'dark';
export type BandEdge = 'top' | 'bottom' | 'left' | 'right';
export type BandDensity = 'compact' | 'regular';
export type UpdateMode = 'automatic' | 'notify' | 'off';
export const ZOOM_STEPS = [50, 67, 75, 80, 90, 100, 110, 125, 150, 175, 200, 250, 300, 400] as const;
export type ZoomStep = (typeof ZOOM_STEPS)[number];
export const APPEARANCE_VALUES: readonly AppearanceSetting[] = ['system', 'light', 'dark'];
export const BAND_EDGES: readonly BandEdge[] = ['top', 'bottom', 'left', 'right'];
export const BAND_DENSITIES: readonly BandDensity[] = ['compact', 'regular'];
export const UPDATE_MODES: readonly UpdateMode[] = ['automatic', 'notify', 'off'];
/** Maximum bytes per field (256 KiB) and per page (4 MiB) on IPC (REQ-SEC-012) and per on-demand field window (1 MiB, REQ-SEC-033). */
export const MAX_IPC_FIELD_BYTES = 256 * 1024;
export const MAX_IPC_PAGE_BYTES = 4 * 1024 * 1024;
export const MAX_FIELD_WINDOW_BYTES = 1024 * 1024;
export const IPC_CHANNELS = Object.freeze({
  DROP_RESOLVE: 'viewsesh:drop-resolve',
  DIALOG_PICK_FOLDER: 'viewsesh:dialog-pick-folder',
  DIALOG_PICK_EXPORT: 'viewsesh:dialog-pick-export',
  INGEST_START: 'viewsesh:ingest-start',
  LIBRARY_SET_LOCATION: 'viewsesh:library-set-location',
  EXPORT_START: 'viewsesh:export-start',
  SETTINGS_GET: 'viewsesh:settings-get',
  SETTINGS_SET: 'viewsesh:settings-set',
  RENDER_PAGE: 'viewsesh:render-page',
  RENDER_FIELD_WINDOW: 'viewsesh:render-field-window',
  LOG_RELAY: 'viewsesh:log',
  COMMAND_INVOKE: 'viewsesh:command',
  INGEST_EVENT: 'viewsesh:ingest-event',
  INGEST_FILES: 'viewsesh:ingest-files',
} as const);
export type IpcChannel = (typeof IPC_CHANNELS)[keyof typeof IPC_CHANNELS];
/** Channels the main process sends to the renderer with `webContents.send`; no window may invoke them (REQ-SEC-002). */
const MAIN_TO_RENDERER_CHANNELS: ReadonlySet<string> = new Set([IPC_CHANNELS.COMMAND_INVOKE, IPC_CHANNELS.INGEST_EVENT]);
export const EXPORT_WINDOW_CHANNELS: ReadonlySet<string> = new Set([IPC_CHANNELS.RENDER_PAGE, IPC_CHANNELS.RENDER_FIELD_WINDOW, IPC_CHANNELS.LOG_RELAY]);
export const MAIN_WINDOW_CHANNELS: ReadonlySet<string> = new Set(Object.values(IPC_CHANNELS).filter((ch) => !MAIN_TO_RENDERER_CHANNELS.has(ch)));
/** Why the main process refuses a dropped or chosen item instead of issuing a token (RFC-0001 REQ-UI-015, 065). */
export type DropRefusal = 'not-a-folder' | 'empty' | 'unreadable' | 'missing';
export const DROP_REFUSALS: readonly DropRefusal[] = ['not-a-folder', 'empty', 'unreadable', 'missing'];
export type DropItemResult = Readonly<{ kind: 'folder'; token: string } | { kind: 'refused'; reason: DropRefusal }>;
/** Files per core occurrence outcome of one ingest (RFC-0001 REQ-UI-014). */
export type IngestOutcomeCounts = Readonly<Record<string, number>>;
export type IngestEvent = Readonly<
  | { type: 'queued'; jobId: string }
  | { type: 'started'; jobId: string }
  | { type: 'outcome'; jobId: string; counts: IngestOutcomeCounts; files: number; records: number; secretFiles: number; secretTotal: number }
  | { type: 'failed'; jobId: string; code: string }
  | { type: 'cancelled'; jobId: string }
>;
export type IngestStartRequest = Readonly<{ token: string; custodian?: string }>;
export type IngestStartAnswer = Readonly<{ jobId: string }>;
export type IngestFilesRequest = Readonly<{ jobId: string; outcome: string; offset: number; limit: number }>;
export type IngestFilesAnswer = Readonly<{ total: number; relPaths: readonly string[] }>;
export const INGEST_FILES_MAX_LIMIT = 500;
const OUTCOME_RE = /^[a-z0-9-]{1,64}$/;

/** Checks an ingest file-list request: string job ID, outcome of 1 to 64 `[a-z0-9-]`, safe offset >= 0, integer limit 1 to 500 (RFC-0001 REQ-UI-064, REQ-SEC-012). @pre Any value. @post Returns the four fields only, or `null` when any fails. @undefinedBehaviour None. */
export function readIngestFilesRequest(value: unknown): IngestFilesRequest | null {
  if (typeof value !== 'object' || value === null) return null;
  const { jobId, outcome, offset, limit } = value as Record<string, unknown>;
  if (typeof jobId !== 'string' || typeof outcome !== 'string' || !OUTCOME_RE.test(outcome)) return null;
  if (!Number.isSafeInteger(offset) || (offset as number) < 0) return null;
  if (!Number.isSafeInteger(limit) || (limit as number) < 1 || (limit as number) > INGEST_FILES_MAX_LIMIT) return null;
  return { jobId, outcome, offset: offset as number, limit: limit as number };
}
export const ALLOWED_BAND_FIELD_IDS: ReadonlySet<string> = new Set(
  'harness native-session-id transcript-id source-file source-path locator-range content-root app-version build-hash render-time scope-statement'.split(' '),
);
export type SettingsSetRequest = Readonly<{ key: string; value: unknown }>;
export type FieldWindowRequest = Readonly<{ recordHash: string; field: string; offset: number; length: number }>;
export type IpcPagePayload = Readonly<{ records: readonly Readonly<Record<string, string | Uint8Array>>[] }>;
export type PreloadBridgeApi = {
  resolveDroppedFiles(files: readonly unknown[]): Promise<readonly string[]>;
  pickFolder(): Promise<string | null>;
  pickExportDestination(): Promise<string | null>;
  startIngest(token: string, custodian?: string): Promise<unknown>;
  setLibraryLocation(token: string): Promise<unknown>;
  startExport(token: string, options: Readonly<Record<string, unknown>>): Promise<unknown>;
  getSettings(): Promise<Readonly<Record<string, unknown>>>;
  setSetting(key: string, value: unknown): Promise<unknown>;
  requestPage(request: Readonly<Record<string, unknown>>): Promise<unknown>;
  requestFieldWindow(request: FieldWindowRequest): Promise<unknown>;
  relayLog(record: unknown): Promise<unknown>;
  onCommand(listener: (commandId: string) => void): () => void;
  resolveDrop(files: readonly unknown[]): Promise<readonly (DropItemResult & Readonly<{ name: string }>)[]>;
  onIngestEvent(listener: (event: IngestEvent) => void): () => void;
  listIngestFiles(request: IngestFilesRequest): Promise<IngestFilesAnswer>;
};
