// RED stub for apps/desktop/src/main/ipc-guard.ts.
import type { DropTokenKind, FieldWindowRequest, IpcPagePayload, SettingsSetRequest, WindowType } from '../shared/ipc-contracts.ts';

export type PathRejectReason = 'invalid-path' | 'reused-token' | 'wrong-window' | 'missing-token';

export interface IpcSecurityLogSink {
  logPathRejected(pathSha256: string, reason: PathRejectReason): void;
  logInvalidIpc?(channel: string, reason: string): void;
}
export interface SenderFrameLike {
  readonly url: string;
  readonly parent: unknown;
}
export interface IpcEventLike {
  readonly sender: { readonly id: number; readonly mainFrame?: SenderFrameLike };
  readonly senderFrame: SenderFrameLike | null;
}
export interface PathTokenRegistry {
  issue(windowId: number, realPath: string, kind: DropTokenKind): string;
  consume(
    windowId: number,
    token: unknown,
    allowedKinds?: readonly DropTokenKind[],
  ): { ok: true; path: string; kind: DropTokenKind } | { ok: false; reason: PathRejectReason };
}
export interface IpcMainLike {
  handle(channel: string, listener: (event: IpcEventLike, ...args: unknown[]) => Promise<unknown> | unknown): void;
}

export function createPathTokenRegistry(_options?: { readonly ttlMs?: number; readonly now?: () => number; readonly logSink?: IpcSecurityLogSink }): PathTokenRegistry {
  return {
    issue: () => '',
    consume: () => ({ ok: false, reason: 'missing-token' }),
  };
}
export function verifyIpcSender(
  _event: IpcEventLike,
  _windowRegistry: ReadonlyMap<number, WindowType>,
  _channel: string,
): { ok: true; windowId: number; windowType: WindowType } | { ok: false; reason: string } {
  return { ok: false, reason: 'unimplemented' };
}
export function validateIpcPageCaps(_page: IpcPagePayload): { ok: true; totalBytes: number } | { ok: false; reason: string } {
  return { ok: false, reason: 'unimplemented' };
}
export function validateFieldWindowRequest(_req: FieldWindowRequest): { ok: true } | { ok: false; reason: string } {
  return { ok: false, reason: 'unimplemented' };
}
export function validateSettingsChange(
  _payload: SettingsSetRequest,
  _logSink?: IpcSecurityLogSink,
): { ok: true; key: string; value: unknown } | { ok: false; reason: string } {
  return { ok: false, reason: 'unimplemented' };
}
export function createGuardedIpcRouter(
  _ipcMain: IpcMainLike,
  _windowRegistry: ReadonlyMap<number, WindowType>,
  _logSink?: IpcSecurityLogSink,
): {
  register<T>(
    channel: string,
    validate: (args: readonly unknown[]) => { ok: true; value: T } | { ok: false; reason: string },
    handler: (ctx: { windowId: number; windowType: WindowType }, payload: T) => Promise<unknown> | unknown,
  ): void;
} {
  return { register: () => {} };
}
