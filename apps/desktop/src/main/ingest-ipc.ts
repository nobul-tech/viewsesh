// Main-process folder ingest IPC: folder check, drop and dialog tokens, ingest start and file lists, ingest events (RFC-0001 REQ-UI-001, 013 to 015, 042, 063 to 065, REQ-SEC-002, 007, 012, 023 to 025).
import { opendir, realpath, stat } from 'node:fs/promises';
import * as C from '../shared/ipc-contracts.ts';
import type { createGuardedIpcRouter, IpcSecurityLogSink, PathTokenRegistry } from './ipc-guard.ts';
import type { WritingJobEvent, WritingJobQueue } from './writing-jobs.ts';

export type FolderCheckFs = Readonly<{
  realpath(p: string): Promise<string>;
  stat(p: string): Promise<{ isDirectory(): boolean }>;
  opendir(p: string): Promise<{ read(): Promise<unknown | null>; close(): Promise<void> }>;
}>;
export type FolderCheckResult = Readonly<{ ok: true; realPath: string } | { ok: false; reason: C.DropRefusal }>;
export type GuardedRouter = Readonly<{ register: ReturnType<typeof createGuardedIpcRouter>['register'] }>;
export type IngestIpcDeps = Readonly<{
  router: GuardedRouter;
  tokens: PathTokenRegistry;
  queue: WritingJobQueue;
  showOpenDialog: (windowId: number) => Promise<Readonly<{ canceled: boolean; filePaths: readonly string[] }>>;
  send: (channel: string, event: C.IngestEvent) => void;
  listIngestFiles: (request: C.IngestFilesRequest) => Promise<C.IngestFilesAnswer>;
  fs?: FolderCheckFs;
  logSink?: IpcSecurityLogSink;
}>;
type Checked<T> = { ok: true; value: T } | { ok: false; reason: string };

const NODE_FS: FolderCheckFs = { realpath, stat, opendir };
const [MAX_DROP_PATHS, MAX_PATH_UNITS, UTF8] = [256, 4096, new TextEncoder()];
const utf8Bytes = (s: string): number => UTF8.encode(s).byteLength;
const isCount = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 0;
const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v) && [Object.prototype, null].includes(Object.getPrototypeOf(v));
const refused = (reason: C.DropRefusal): FolderCheckResult => ({ ok: false, reason });
const statFailure = (error: unknown): C.DropRefusal => {
  const code = typeof error === 'object' && error !== null ? (error as { code?: unknown }).code : undefined;
  return code === 'ENOENT' || code === 'ENOTDIR' ? 'missing' : 'unreadable';
};

/** Checks that a path names a listable directory holding at least one entry, on its real path with `stat`, never `lstat` (RFC-0001 REQ-UI-015, 065; D65ce-036). @pre `fsDeps` defaults to `node:fs/promises`. @post `{ ok, realPath }`, or the refusal: `missing` (absent, empty or non-string path, ENOENT, ENOTDIR), `unreadable`, `not-a-folder`, `empty`; any opened directory handle is closed. @undefinedBehaviour None. */
export async function checkFolder(p: string, fsDeps: FolderCheckFs = NODE_FS): Promise<FolderCheckResult> {
  if (typeof p !== 'string' || p === '') return refused('missing');
  let realPath: string;
  try {
    realPath = await fsDeps.realpath(p);
    if (!(await fsDeps.stat(realPath)).isDirectory()) return refused('not-a-folder');
  } catch (error) {
    return refused(statFailure(error));
  }
  let dir: Awaited<ReturnType<FolderCheckFs['opendir']>>;
  try {
    dir = await fsDeps.opendir(realPath);
  } catch {
    return refused('unreadable');
  }
  try {
    return (await dir.read()) === null ? refused('empty') : { ok: true, realPath };
  } catch {
    return refused('unreadable');
  } finally {
    // A failed close leaves the answer as read; the handle is released by the runtime.
    await dir.close().catch(() => undefined);
  }
}

const validateDrop = (args: readonly unknown[]): Checked<readonly string[]> => {
  const [paths] = args;
  if (args.length !== 1 || !Array.isArray(paths) || paths.length < 1 || paths.length > MAX_DROP_PATHS) return { ok: false, reason: 'invalid-drop-paths' };
  return paths.every((p) => typeof p === 'string' && p.length > 0 && p.length <= MAX_PATH_UNITS)
    ? { ok: true, value: paths as string[] }
    : { ok: false, reason: 'invalid-drop-path' };
};
const validateNoArgs = (args: readonly unknown[]): Checked<null> => (args.length === 0 ? { ok: true, value: null } : { ok: false, reason: 'unexpected-args' });
const validateStart = (args: readonly unknown[]): Checked<C.IngestStartRequest> => {
  const [request] = args;
  if (args.length !== 1 || typeof request !== 'object' || request === null) return { ok: false, reason: 'invalid-ingest-start' };
  const { token, custodian } = request as Record<string, unknown>;
  if (typeof token !== 'string') return { ok: false, reason: 'invalid-token' };
  if (custodian === undefined) return { ok: true, value: { token } };
  return typeof custodian === 'string' && utf8Bytes(custodian) <= C.MAX_IPC_FIELD_BYTES
    ? { ok: true, value: { token, custodian } }
    : { ok: false, reason: 'invalid-custodian' };
};
const validateFiles = (args: readonly unknown[]): Checked<C.IngestFilesRequest> => {
  const request = args.length === 1 ? C.readIngestFilesRequest(args[0]) : null;
  return request ? { ok: true, value: request } : { ok: false, reason: 'invalid-ingest-files' };
};
const checkFilesAnswer = (answer: unknown, limit: number): C.IngestFilesAnswer => {
  const fail = (why: string): never => {
    throw new Error(`REQ-SEC-012: ingest file list refused (${why}).`);
  };
  if (!isPlainObject(answer) || !isCount(answer.total)) return fail('invalid-total');
  const { relPaths } = answer;
  if (!Array.isArray(relPaths) || relPaths.length > limit) return fail('invalid-rel-paths');
  let pageBytes = 0;
  for (const relPath of relPaths) {
    if (typeof relPath !== 'string') return fail('invalid-rel-path');
    const bytes = utf8Bytes(relPath);
    pageBytes += bytes;
    if (bytes > C.MAX_IPC_FIELD_BYTES || pageBytes > C.MAX_IPC_PAGE_BYTES) return fail('over-cap');
  }
  return { total: answer.total, relPaths: [...(relPaths as string[])] };
};
const toIngestEvent = (event: WritingJobEvent): C.IngestEvent | 'invalid' | null => {
  const jobId = event.job.id;
  if (event.type === 'queued' || event.type === 'started' || event.type === 'cancelled') return { type: event.type, jobId };
  if (event.type === 'failed') return { type: 'failed', jobId, code: event.code };
  if (event.type !== 'progress' || event.event.type !== 'outcome') return null;
  const { counts, files, records, secretFiles, secretTotal } = event.event;
  if (!isPlainObject(counts) || !Object.values(counts).every(isCount) || ![files, records, secretFiles, secretTotal].every(isCount)) return 'invalid';
  return {
    type: 'outcome',
    jobId,
    counts: Object.fromEntries(Object.entries(counts) as Array<[string, number]>),
    files: files as number,
    records: records as number,
    secretFiles: secretFiles as number,
    secretTotal: secretTotal as number,
  };
};

/** Registers the folder-ingest IPC handlers on the guarded router and forwards ingest-job queue events to the window (RFC-0001 REQ-UI-001, 013 to 015, 042, 063 to 065, REQ-SEC-002, 007, 012, 023 to 025). @pre `deps.router` runs `verifyIpcSender` before each handler; `deps.tokens` is the app's one token registry. @post Raw paths enter only on `DROP_RESOLVE` and leave as tokens; ingest starts only from a `drop` or `folder-dialog` token of the same window; file lists answer only the window's own ingest jobs within REQ-SEC-012's caps; `dispose()` stops event forwarding. @undefinedBehaviour None. */
export function registerIngestIpc(deps: IngestIpcDeps): Readonly<{ dispose(): void }> {
  const { router, tokens, queue } = deps;
  const fsDeps = deps.fs ?? NODE_FS;
  const ownJobs = new Map<string, number>();
  const answerFor = (windowId: number, kind: C.DropTokenKind, check: FolderCheckResult): C.DropItemResult =>
    check.ok ? { kind: 'folder', token: tokens.issue(windowId, check.realPath, kind) } : { kind: 'refused', reason: check.reason };

  router.register(C.IPC_CHANNELS.DROP_RESOLVE, validateDrop, async ({ windowId }, paths) => {
    const answers: C.DropItemResult[] = [];
    for (const p of paths) answers.push(answerFor(windowId, 'drop', await checkFolder(p, fsDeps)));
    return answers;
  });
  router.register(C.IPC_CHANNELS.DIALOG_PICK_FOLDER, validateNoArgs, async ({ windowId }) => {
    const choice = await deps.showOpenDialog(windowId);
    const chosen = choice.canceled ? undefined : choice.filePaths[0];
    if (typeof chosen !== 'string' || chosen === '') return null;
    const answer = answerFor(windowId, 'folder-dialog', await checkFolder(chosen, fsDeps));
    return answer.kind === 'folder' ? answer.token : answer;
  });
  router.register(C.IPC_CHANNELS.INGEST_START, validateStart, ({ windowId }, request): C.IngestStartAnswer => {
    const consumed = tokens.consume(windowId, request.token, ['drop', 'folder-dialog']);
    if (!consumed.ok) throw new Error(`REQ-SEC-024: ingest start refused (${consumed.reason}).`);
    const custodian = request.custodian !== undefined && /\S/.test(request.custodian) ? request.custodian : 'unspecified';
    const jobId = queue.enqueue('ingest', { root: consumed.path, custodian, custodianSource: 'operator' });
    ownJobs.set(jobId, windowId);
    return { jobId };
  });
  router.register(C.IPC_CHANNELS.INGEST_FILES, validateFiles, async ({ windowId }, request) => {
    if (ownJobs.get(request.jobId) !== windowId) throw new Error('REQ-UI-064: ingest file list refused (not an ingest job of this window).');
    return checkFilesAnswer(await deps.listIngestFiles(request), request.limit);
  });

  const unsubscribe = queue.onJobEvent((event) => {
    if (event.job.kind !== 'ingest') return;
    const ingestEvent = toIngestEvent(event);
    if (ingestEvent === 'invalid') deps.logSink?.logInvalidIpc?.(C.IPC_CHANNELS.INGEST_EVENT, 'invalid-ingest-event');
    else if (ingestEvent !== null) deps.send(C.IPC_CHANNELS.INGEST_EVENT, ingestEvent);
  });
  return { dispose: unsubscribe };
}
