// Electron main-process IPC sender verification, single-use path token registry, page/window caps,
// and strict settings-channel validation (RFC-0001 REQ-SEC-002, 007, 012, 023..025, 033; RFC-0011 REQ-SEC-352).
import { hashPath } from '@viewsesh/core/paths';
import * as C from '../shared/ipc-contracts.ts';

export type PathRejectReason = 'invalid-path' | 'reused-token' | 'wrong-window' | 'missing-token';
export type IpcSecurityLogSink = { logPathRejected(pathSha256: string, reason: PathRejectReason): void; logInvalidIpc?(channel: string, reason: string): void };
export type SenderFrameLike = Readonly<{ url: string; parent: unknown }>;
export type IpcEventLike = Readonly<{ sender: Readonly<{ id: number; mainFrame?: SenderFrameLike }>; senderFrame: SenderFrameLike | null }>;
export type PathTokenRegistry = {
  issue(windowId: number, realPath: string, kind: C.DropTokenKind): string;
  consume(
    windowId: number,
    token: unknown,
    allowedKinds?: readonly C.DropTokenKind[],
  ): { ok: true; path: string; kind: C.DropTokenKind } | { ok: false; reason: PathRejectReason };
};
export type IpcMainLike = { handle(channel: string, listener: (event: IpcEventLike, ...args: unknown[]) => Promise<unknown> | unknown): void };

const [TOKEN_RE, SHA256_RE, UTF8, DEFAULT_TTL_MS] = [/^[0-9a-f]{32}$/, /^[0-9a-f]{64}$/, new TextEncoder(), 5 * 60_000];
const ZOOM_SET = new Set<number>(C.ZOOM_STEPS);
const BOOL_KEYS = new Set('panes.library panes.detail panes.statusBar band.on search.semantic search.nearSpellings search.indexingPaused'.split(' '));
const ENUM_RULES: Readonly<Record<string, readonly [readonly unknown[], string]>> = {
  appearance: [C.APPEARANCE_VALUES, 'invalid-appearance'],
  'band.edge': [C.BAND_EDGES, 'invalid-band-edge'],
  'band.density': [C.BAND_DENSITIES, 'invalid-band-density'],
  updates: [C.UPDATE_MODES, 'invalid-updates'],
};
const randomHexToken = (): string => Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');

function isValidIanaZone(zone: unknown): zone is string {
  if (typeof zone !== 'string' || !zone || zone.length > 64 || zone.includes('..') || !/^[A-Za-z0-9_+-]+(?:\/[A-Za-z0-9_+-]+)*$/.test(zone)) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

/** Creates a single-use, window-bound, expiring path token registry logging rejections by SHA-256 only (REQ-SEC-007, 023..025). @pre Optional TTL/clock/logSink. @post Single-use 32-hex tokens bound to window; rejections logged hashed. @undefinedBehaviour None. */
export function createPathTokenRegistry(options?: {
  readonly ttlMs?: number;
  readonly now?: () => number;
  readonly logSink?: IpcSecurityLogSink;
}): PathTokenRegistry {
  const [ttlMs, now, logSink] = [options?.ttlMs ?? DEFAULT_TTL_MS, options?.now ?? (() => Date.now()), options?.logSink];
  const [active, consumed] = [new Map<string, { windowId: number; path: string; kind: C.DropTokenKind; expiresAt: number }>(), new Map<string, string>()];
  const reject = (raw: string, reason: PathRejectReason): { ok: false; reason: PathRejectReason } => {
    logSink?.logPathRejected(hashPath(raw), reason);
    return { ok: false, reason };
  };
  return {
    issue(windowId, realPath, kind) {
      const token = randomHexToken();
      active.set(token, { windowId, path: realPath, kind, expiresAt: now() + ttlMs });
      return token;
    },
    consume(windowId, token, allowedKinds) {
      if (typeof token !== 'string' || !token) return reject(String(token ?? ''), 'missing-token');
      if (!TOKEN_RE.test(token)) return reject(token, 'invalid-path');
      const prior = consumed.get(token);
      if (prior !== undefined) return reject(prior, 'reused-token');
      const entry = active.get(token);
      if (!entry) return reject(token, 'missing-token');
      if (now() > entry.expiresAt) {
        active.delete(token);
        return reject(entry.path, 'missing-token');
      }
      if (entry.windowId !== windowId) return reject(entry.path, 'wrong-window');
      if (allowedKinds && !allowedKinds.includes(entry.kind)) return reject(entry.path, 'invalid-path');
      active.delete(token);
      consumed.set(token, entry.path);
      return { ok: true, path: entry.path, kind: entry.kind };
    },
  };
}

/** Verifies an IPC message sender is a main frame of a registered `app://viewsesh` window permitted on `channel` (REQ-SEC-002, 007). @pre Live `windowRegistry`. @post Rejects subframes, wrong origins, unknown windows, and disallowed channels. @undefinedBehaviour None. */
export function verifyIpcSender(
  event: IpcEventLike,
  windowRegistry: ReadonlyMap<number, C.WindowType>,
  channel: string,
): { ok: true; windowId: number; windowType: C.WindowType } | { ok: false; reason: string } {
  const windowId = event.sender?.id;
  const windowType = typeof windowId === 'number' ? windowRegistry.get(windowId) : undefined;
  const frame = event.senderFrame;
  if (!windowType) return { ok: false, reason: 'unknown-window' };
  if (!frame || frame.parent !== null || (event.sender.mainFrame !== undefined && event.sender.mainFrame !== frame))
    return { ok: false, reason: 'non-main-frame' };
  try {
    const u = new URL(frame.url);
    if (u.protocol !== `${C.APP_SCHEME}:` || u.hostname !== C.APP_HOST || u.port || u.username || u.password) return { ok: false, reason: 'invalid-origin' };
  } catch {
    return { ok: false, reason: 'invalid-origin' };
  }
  if (!(windowType === 'export' ? C.EXPORT_WINDOW_CHANNELS : C.MAIN_WINDOW_CHANNELS).has(channel)) return { ok: false, reason: 'channel-not-allowed' };
  return { ok: true, windowId, windowType };
}

/** Enforces the 256 KiB per-field and 4 MiB per-page IPC caps (REQ-SEC-012). @pre `page.records` array. @post Returns total bytes when within caps; else rejects. @undefinedBehaviour None. */
export function validateIpcPageCaps(page: C.IpcPagePayload): { ok: true; totalBytes: number } | { ok: false; reason: string } {
  if (!page || !Array.isArray(page.records)) return { ok: false, reason: 'invalid-page' };
  let totalBytes = 0;
  for (const rec of page.records) {
    if (typeof rec !== 'object' || rec === null) return { ok: false, reason: 'invalid-record' };
    for (const [field, val] of Object.entries(rec)) {
      const size = typeof val === 'string' ? UTF8.encode(val).byteLength : val instanceof Uint8Array ? val.byteLength : -1;
      if (size < 0) return { ok: false, reason: `invalid-field-type:${field}` };
      if (size > C.MAX_IPC_FIELD_BYTES) return { ok: false, reason: `REQ-SEC-012: field ${field} exceeds 256 KiB (load via REQ-SEC-033 windows).` };
      totalBytes += size;
      if (totalBytes > C.MAX_IPC_PAGE_BYTES) return { ok: false, reason: 'REQ-SEC-012: IPC page exceeds 4 MiB cap.' };
    }
  }
  return { ok: true, totalBytes };
}

/** Validates an on-demand field window request against the 1 MiB cap (REQ-SEC-033). @pre `req` object. @post Accepts valid hash, non-negative offset, and `1..1 MiB` length. @undefinedBehaviour None. */
export function validateFieldWindowRequest(req: C.FieldWindowRequest): { ok: true } | { ok: false; reason: string } {
  if (!req || typeof req.recordHash !== 'string' || !SHA256_RE.test(req.recordHash)) return { ok: false, reason: 'invalid-record-hash' };
  if (typeof req.field !== 'string' || !req.field || req.field.length > 64) return { ok: false, reason: 'invalid-field' };
  if (!Number.isSafeInteger(req.offset) || req.offset < 0) return { ok: false, reason: 'invalid-offset' };
  if (!Number.isSafeInteger(req.length) || req.length < 1 || req.length > C.MAX_FIELD_WINDOW_BYTES)
    return { ok: false, reason: 'REQ-SEC-033: window exceeds 1 MiB cap.' };
  return { ok: true };
}

/** Validates a settings-channel update against RFC-0011 Design "Settings", rejecting paths and non-empty `confirmedLocations` (REQ-SEC-352). @pre `{ key, value }`. @post Accepts valid schema pairs; rejects and logs all others. @undefinedBehaviour None. */
export function validateSettingsChange(
  payload: C.SettingsSetRequest,
  logSink?: IpcSecurityLogSink,
): { ok: true; key: string; value: unknown } | { ok: false; reason: string } {
  const fail = (reason: string, rawPath?: string): { ok: false; reason: string } => {
    if (rawPath !== undefined) logSink?.logPathRejected(hashPath(rawPath), 'invalid-path');
    logSink?.logInvalidIpc?.(C.IPC_CHANNELS.SETTINGS_SET, reason);
    return { ok: false, reason };
  };
  if (typeof payload !== 'object' || payload === null || typeof payload.key !== 'string') return fail('malformed-settings-payload');
  const { key, value } = payload;
  if (key === 'library') return fail('library-requires-dialog-token', typeof value === 'string' ? value : '');
  if (key === 'confirmedLocations') return Array.isArray(value) && value.length === 0 ? { ok: true, key, value: [] } : fail('confirmedLocations-must-be-empty');
  const enumRule = Object.hasOwn(ENUM_RULES, key) ? ENUM_RULES[key] : undefined;
  if (enumRule) return enumRule[0].includes(value) ? { ok: true, key, value } : fail(enumRule[1]);
  if (key === 'zoom') return typeof value === 'number' && ZOOM_SET.has(value) ? { ok: true, key, value } : fail('invalid-zoom');
  if (BOOL_KEYS.has(key)) return typeof value === 'boolean' ? { ok: true, key, value } : fail('invalid-boolean');
  if (key === 'displayZone')
    return isValidIanaZone(value)
      ? { ok: true, key, value }
      : fail('invalid-display-zone', typeof value === 'string' && /[\\/]/.test(value) ? value : undefined);
  if (key === 'band.fields')
    return Array.isArray(value) && value.length <= C.ALLOWED_BAND_FIELD_IDS.size && value.every((f) => typeof f === 'string' && C.ALLOWED_BAND_FIELD_IDS.has(f))
      ? { ok: true, key, value: [...value] }
      : fail('invalid-band-fields');
  if (key === 'search.indexWorkers')
    return value === null || (Number.isSafeInteger(value) && (value as number) >= 1 && (value as number) <= 4)
      ? { ok: true, key, value }
      : fail('invalid-index-workers');
  return fail('unknown-setting-key');
}

/** Registers guarded IPC handlers enforcing sender and schema validation before execution (REQ-SEC-002). @pre `ipcMain` object. @post Throws and logs on rejected sender or payload. @undefinedBehaviour None. */
export function createGuardedIpcRouter(ipcMain: IpcMainLike, windowRegistry: ReadonlyMap<number, C.WindowType>, logSink?: IpcSecurityLogSink) {
  return {
    register<T>(
      channel: string,
      validate: (args: readonly unknown[]) => { ok: true; value: T } | { ok: false; reason: string },
      handler: (ctx: { windowId: number; windowType: C.WindowType }, payload: T) => Promise<unknown> | unknown,
    ): void {
      ipcMain.handle(channel, (event, ...args) => {
        const sender = verifyIpcSender(event, windowRegistry, channel);
        if (!sender.ok) {
          logSink?.logInvalidIpc?.(channel, sender.reason);
          throw new Error(`REQ-SEC-002: IPC rejected on ${channel} (${sender.reason}).`);
        }
        const checked = validate(args);
        if (!checked.ok) {
          logSink?.logInvalidIpc?.(channel, checked.reason);
          throw new Error(`REQ-SEC-002: IPC schema rejected on ${channel} (${checked.reason}).`);
        }
        return handler({ windowId: sender.windowId, windowType: sender.windowType }, checked.value);
      });
    },
  };
}
