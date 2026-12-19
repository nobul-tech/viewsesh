// Unit tests for slice 1 of v0.1 folder ingest: the main-process writing-job queue, the folder check, the ingest IPC
// handlers and the preload bridge additions (RFC-0001 REQ-UI-001, 013 to 015, 042, 063 to 065, REQ-SEC-002, 007, 012,
// 015, 023 to 026, 401; RFC-0002 REQ-STO-022, 037, 038; RFC-0010 REQ-UPD-009). Electron primitives are fakes.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';
import { hashPath } from '@viewsesh/core/paths';
import type * as II from '../src/main/ingest-ipc.ts';
import * as ipc from '../src/main/ipc-guard.ts';
import type * as WJ from '../src/main/writing-jobs.ts';
import { createPreloadBridge } from '../src/preload/index.ts';
import * as C from '../src/shared/ipc-contracts.ts';

const loadJobs = (): Promise<typeof WJ> => import('../src/main/writing-jobs.ts').catch((e: unknown): never => assert.fail(`Not implemented: ${String(e)}`));
const loadIngestIpc = (): Promise<typeof II> => import('../src/main/ingest-ipc.ts').catch((e: unknown): never => assert.fail(`Not implemented: ${String(e)}`));

const CH = {
  drop: 'viewsesh:drop-resolve',
  dialog: 'viewsesh:dialog-pick-folder',
  start: 'viewsesh:ingest-start',
  files: 'viewsesh:ingest-files',
  event: 'viewsesh:ingest-event',
  cancel: 'viewsesh:job-cancel',
} as const;
const HEX32 = /^[0-9a-f]{32}$/;
const TOKEN = 'a'.repeat(32);
const KIB256 = 256 * 1024;
const MAIN_FRAME: ipc.SenderFrameLike = { url: `${C.APP_ORIGIN}/index.html`, parent: null };
const fromWindow = (id: number): ipc.IpcEventLike => ({ sender: { id, mainFrame: MAIN_FRAME }, senderFrame: MAIN_FRAME });
const withCode = (code: string): Error => Object.assign(new Error(`${code}: synthetic failure`), { code });
// Compare with the native realpath, as fs.promises.realpath resolves (Windows 8.3 names, macOS /private/var).
const real = (p: string): string => fs.realpathSync.native(p);

// Yields one macrotask; `until` polls a condition between yields and fails only when it never holds.
const yieldOnce = (): Promise<void> => new Promise((r) => setTimeout(r, 0));
const settle = async (n = 5): Promise<void> => {
  for (let i = 0; i < n; i += 1) await yieldOnce();
};
async function until(cond: () => boolean, what: string): Promise<void> {
  for (let i = 0; i < 200; i += 1) {
    if (cond()) return;
    await yieldOnce();
  }
  assert.fail(`never happened: ${what}`);
}

const counter = (prefix = 'job-'): (() => string) => {
  let n = 0;
  return () => {
    n += 1;
    return `${prefix}${n}`;
  };
};
type RunCall = {
  job: WJ.WritingJob;
  emit: (event: Readonly<Record<string, unknown>>) => void;
  resolve: (result: Readonly<Record<string, unknown>>) => void;
  reject: (error: unknown) => void;
};
// A runner whose jobs the test settles by hand.
function fakeRunner(): { calls: RunCall[]; run: WJ.WritingJobRunner } {
  const calls: RunCall[] = [];
  const run: WJ.WritingJobRunner = (job, emit) => new Promise((resolve, reject) => void calls.push({ job, emit, resolve, reject }));
  return { calls, run };
}
const fmt = (e: WJ.WritingJobEvent): string => `${e.type}:${e.job.id}${e.type === 'failed' ? `:${e.code}` : ''}`;
// An onError sink that records observer errors, so a test run prints none (contract v1.1 section 4.1: onError is required).
const errorSink = (): { errors: string[]; onError: (where: string, error: unknown) => void } => {
  const errors: string[] = [];
  return { errors, onError: (where, error) => void errors.push(`${where}:${error instanceof Error ? error.message : String(error)}`) };
};

async function newQueue(): Promise<{ queue: WJ.WritingJobQueue; runner: ReturnType<typeof fakeRunner>; events: string[] }> {
  const wj = await loadJobs();
  const runner = fakeRunner();
  const queue = wj.createWritingJobQueue({ run: runner.run, newId: counter(), onError: errorSink().onError });
  const events: string[] = [];
  queue.onJobEvent((e) => void events.push(fmt(e)));
  return { queue, runner, events };
}

// A source tree under the OS temp directory: folders, an empty folder, a file and a missing path.
function sourceTree(t: TestContext) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-ingest-main-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true, maxRetries: 5 }));
  const at = (...parts: string[]): string => path.join(root, ...parts);
  for (const dir of ['folder', 'folder-2', 'ds-only', 'empty', 'unreadable']) fs.mkdirSync(at(dir));
  for (const file of [at('folder', 'notes.txt'), at('folder-2', 'notes.txt'), at('unreadable', 'notes.txt'), at('file.txt')])
    fs.writeFileSync(file, 'synthetic\n');
  fs.writeFileSync(at('ds-only', '.DS_Store'), '');
  return {
    root,
    folder: at('folder'),
    folder2: at('folder-2'),
    dsOnly: at('ds-only'),
    empty: at('empty'),
    unreadable: at('unreadable'),
    file: at('file.txt'),
    missing: at('missing'),
  };
}
const nodeFs: II.FolderCheckFs = { realpath: (p) => fs.promises.realpath(p), stat: (p) => fs.promises.stat(p), opendir: (p) => fs.promises.opendir(p) };
// Real file system, except that listing the directory named `deny` fails with EACCES (no chmod, so every OS runs it).
const denyListing = (deny: string): II.FolderCheckFs => ({
  ...nodeFs,
  opendir: async (p) => {
    if (path.basename(p) === deny) throw withCode('EACCES');
    return fs.promises.opendir(p);
  },
});

// True when every forwarded message went to a numeric window id on the ingest-event channel with an event object.
const sentToWindows = (sent: ReadonlyArray<{ windowId: unknown; channel: unknown; event: unknown }>): boolean =>
  sent.length > 0 && sent.every((m) => typeof m.windowId === 'number' && m.channel === CH.event && typeof m.event === 'object' && m.event !== null);
type DropAnswer = ReadonlyArray<Readonly<{ kind: string; token?: string; reason?: string }>>;
type Handler = (event: ipc.IpcEventLike, ...args: unknown[]) => unknown;
type DialogResult = Readonly<{ canceled: boolean; filePaths: readonly string[] }>;
type SetupOptions = { fs?: II.FolderCheckFs; dialog?: () => Promise<DialogResult>; files?: (request: unknown) => unknown };

// Registers the ingest handlers on the real guarded router and token registry, over fakes for ipcMain, dialog and send.
async function setupIngest(opts: SetupOptions = {}) {
  const [ii, wj] = await Promise.all([loadIngestIpc(), loadJobs()]);
  const handlers = new Map<string, Handler>();
  const rejected: Array<{ sha: string; reason: string }> = [];
  const invalid: Array<{ channel: string; reason: string }> = [];
  const logSink: ipc.IpcSecurityLogSink = {
    logPathRejected: (sha, reason) => void rejected.push({ sha, reason }),
    logInvalidIpc: (channel, reason) => void invalid.push({ channel, reason }),
  };
  const windows = new Map<number, C.WindowType>([
    [1, 'main'],
    [2, 'main'],
    [3, 'export'],
  ]);
  const router = ipc.createGuardedIpcRouter({ handle: (channel, fn) => void handlers.set(channel, fn) }, windows, logSink);
  const tokens = ipc.createPathTokenRegistry({ logSink });
  const runner = fakeRunner();
  const queue = wj.createWritingJobQueue({ run: runner.run, newId: counter(), onError: errorSink().onError });
  const queued: WJ.WritingJob[] = [];
  queue.onJobEvent((e) => {
    if (e.type === 'queued') queued.push(e.job);
  });
  const [sent, dialogWindows, fileRequests] = [[] as Array<{ windowId: number; channel: string; event: unknown }>, [] as number[], [] as unknown[]];
  const reg = ii.registerIngestIpc({
    router,
    tokens,
    queue,
    showOpenDialog: async (windowId) => {
      dialogWindows.push(windowId);
      return opts.dialog ? opts.dialog() : { canceled: true, filePaths: [] };
    },
    send: (windowId, channel, event) => void sent.push({ windowId, channel, event }),
    listIngestFiles: async (request) => {
      fileRequests.push(request);
      return (opts.files ? opts.files(request) : { total: 0, relPaths: [] }) as C.IngestFilesAnswer;
    },
    ...(opts.fs ? { fs: opts.fs } : {}),
    logSink,
  });
  const invokeEvent = async (channel: string, event: ipc.IpcEventLike, ...args: unknown[]): Promise<unknown> => {
    const handler = handlers.get(channel);
    assert.ok(handler, `a handler is registered on ${channel}`);
    return handler(event, ...args);
  };
  const invoke = (channel: string, windowId: number, ...args: unknown[]): Promise<unknown> => invokeEvent(channel, fromWindow(windowId), ...args);
  const drop = async (windowId: number, paths: readonly string[]): Promise<string[]> => {
    const answer = (await invoke(CH.drop, windowId, paths)) as DropAnswer;
    assert.ok(Array.isArray(answer) && answer.length === paths.length, 'one drop result per path');
    return answer.map((r) => {
      assert.equal(r.kind, 'folder');
      assert.match(String(r.token), HEX32);
      return String(r.token);
    });
  };
  return { reg, queue, runner, queued, sent, rejected, invalid, tokens, dialogWindows, fileRequests, invoke, invokeEvent, drop };
}

test('REQ-STO-022 writing-job queue runs one job at a time in enqueue order and goes on after a failed job', async () => {
  const wj = await loadJobs();
  const runner = fakeRunner();
  const sink = errorSink();
  const queue = wj.createWritingJobQueue({ run: runner.run, newId: counter(), onError: sink.onError });
  const events: string[] = [];
  queue.onJobEvent(() => {
    throw new Error('a listener that throws');
  });
  queue.onJobEvent((e) => void events.push(fmt(e)));
  const ids = [queue.enqueue('ingest', { root: 'r1' }), queue.enqueue('export', { n: 2 }), queue.enqueue('verify', {}), queue.enqueue('reparse', {})];
  assert.deepEqual(ids, ['job-1', 'job-2', 'job-3', 'job-4']);
  assert.equal(runner.calls.length, 0, 'a job never starts inside enqueue');
  await until(() => runner.calls.length === 1, 'job-1 to start');
  await settle();
  assert.equal(runner.calls.length, 1, 'one job at a time');
  assert.deepEqual(runner.calls[0]!.job, { id: 'job-1', kind: 'ingest', payload: { root: 'r1' } });
  runner.calls[0]!.reject(withCode('store-busy'));
  await until(() => runner.calls.length === 2, 'job-2 to start after job-1 failed');
  runner.calls[1]!.reject(withCode('Not A Code!'));
  await until(() => runner.calls.length === 3, 'job-3 to start');
  runner.calls[2]!.resolve({ ok: true });
  await until(() => runner.calls.length === 4, 'job-4 to start');
  assert.deepEqual(
    runner.calls.map((c) => [c.job.id, c.job.kind]),
    [
      ['job-1', 'ingest'],
      ['job-2', 'export'],
      ['job-3', 'verify'],
      ['job-4', 'reparse'],
    ],
  );
  assert.deepEqual(events, [
    'queued:job-1',
    'queued:job-2',
    'queued:job-3',
    'queued:job-4',
    'started:job-1',
    'failed:job-1:store-busy',
    'started:job-2',
    'failed:job-2:job-failed',
    'started:job-3',
    'done:job-3',
    'started:job-4',
  ]);
  const syncEvents: string[] = [];
  const q2 = wj.createWritingJobQueue({
    run: (job) => {
      if (job.kind === 'migrate') throw withCode('sync-boom');
      return Promise.resolve({});
    },
    newId: counter('m-'),
    onError: sink.onError,
  });
  q2.onJobEvent((e) => void syncEvents.push(fmt(e)));
  q2.enqueue('migrate', {});
  q2.enqueue('location-change', {});
  await until(() => syncEvents.includes('done:m-2'), 'm-2 to finish after m-1 threw synchronously');
  assert.deepEqual(syncEvents, ['queued:m-1', 'queued:m-2', 'started:m-1', 'failed:m-1:sync-boom', 'started:m-2', 'done:m-2']);
  assert.ok(sink.errors.length > 0 && sink.errors.every((e) => e === 'job-event-listener:a listener that throws'), 'each listener error reached onError');
});

test('REQ-STO-022 createWritingJobQueue refuses to start without an onError sink', async () => {
  const wj = await loadJobs();
  const create = wj.createWritingJobQueue as (deps: unknown) => WJ.WritingJobQueue;
  for (const onError of [undefined, null, 'console']) assert.throws(() => create({ run: fakeRunner().run, onError }), /onError/, `onError ${String(onError)}`);
});

test('REQ-STO-022 a throwing job-event listener or drained callback is reported through onError and stops neither the queue nor the other observers', async () => {
  const wj = await loadJobs();
  const runner = fakeRunner();
  const errors: Array<{ where: string; message: string }> = [];
  const queue = wj.createWritingJobQueue({
    run: runner.run,
    newId: counter(),
    onError: (where, error) => void errors.push({ where, message: error instanceof Error ? error.message : String(error) }),
  });
  const events: string[] = [];
  queue.onJobEvent((e) => {
    if (e.type === 'queued') throw new Error('listener-boom');
  });
  queue.onJobEvent((e) => void events.push(fmt(e)));
  let drained = 0;
  queue.onWritingJobsDrained(() => {
    throw new Error('drain-boom');
  });
  queue.onWritingJobsDrained(() => {
    drained += 1;
  });
  queue.enqueue('ingest', {});
  await until(() => runner.calls.length === 1, 'job-1 to start despite the throwing listener');
  runner.calls[0]!.resolve({});
  await until(() => drained === 1, 'the second drained callback despite the first throwing');
  assert.deepEqual(events, ['queued:job-1', 'started:job-1', 'done:job-1']);
  assert.deepEqual(errors, [
    { where: 'job-event-listener', message: 'listener-boom' },
    { where: 'drained-callback', message: 'drain-boom' },
  ]);
});

test('REQ-STO-037 writing-job queue lists the running job first, then the queued jobs in order', async () => {
  const { queue, runner } = await newQueue();
  queue.enqueue('ingest', {});
  queue.enqueue('export', {});
  queue.enqueue('handover', {});
  assert.deepEqual(queue.list(), [
    { id: 'job-1', kind: 'ingest', state: 'queued' },
    { id: 'job-2', kind: 'export', state: 'queued' },
    { id: 'job-3', kind: 'handover', state: 'queued' },
  ]);
  await until(() => runner.calls.length === 1, 'job-1 to start');
  assert.deepEqual(queue.list(), [
    { id: 'job-1', kind: 'ingest', state: 'running' },
    { id: 'job-2', kind: 'export', state: 'queued' },
    { id: 'job-3', kind: 'handover', state: 'queued' },
  ]);
  runner.calls[0]!.resolve({});
  await until(() => runner.calls.length === 2, 'job-2 to start');
  assert.deepEqual(queue.list(), [
    { id: 'job-2', kind: 'export', state: 'running' },
    { id: 'job-3', kind: 'handover', state: 'queued' },
  ]);
});

test('REQ-STO-038 cancel removes only a queued job, which then never runs', async () => {
  const { queue, runner, events } = await newQueue();
  for (const kind of ['ingest', 'ingest', 'ingest'] as const) queue.enqueue(kind, {});
  await until(() => runner.calls.length === 1, 'job-1 to start');
  assert.equal(queue.cancel('job-1'), false, 'the running job cannot be cancelled');
  assert.equal(queue.cancel('job-9'), false, 'an unknown id changes nothing');
  assert.equal(queue.cancel('job-2'), true);
  assert.equal(queue.cancel('job-2'), false, 'a cancelled job is gone');
  assert.deepEqual(queue.list(), [
    { id: 'job-1', kind: 'ingest', state: 'running' },
    { id: 'job-3', kind: 'ingest', state: 'queued' },
  ]);
  runner.calls[0]!.resolve({});
  await until(() => runner.calls.length === 2, 'job-3 to start');
  runner.calls[1]!.resolve({});
  await settle();
  assert.deepEqual(
    runner.calls.map((c) => c.job.id),
    ['job-1', 'job-3'],
  );
  assert.deepEqual(events, ['queued:job-1', 'queued:job-2', 'queued:job-3', 'started:job-1', 'cancelled:job-2', 'done:job-1', 'started:job-3', 'done:job-3']);
});

test('REQ-UPD-009 hasActiveOrQueuedWritingJob holds while a job runs or waits, and drained callbacks fire once when the queue empties', async () => {
  const { queue, runner } = await newQueue();
  assert.equal(queue.hasActiveOrQueuedWritingJob(), false);
  queue.enqueue('ingest', {});
  assert.equal(queue.hasActiveOrQueuedWritingJob(), true, 'a queued job counts');
  let drained = 0;
  queue.onWritingJobsDrained(() => {
    drained += 1;
  });
  await until(() => runner.calls.length === 1, 'job-1 to start');
  assert.deepEqual([queue.hasActiveOrQueuedWritingJob(), drained], [true, 0], 'a running job counts');
  runner.calls[0]!.resolve({});
  await until(() => drained === 1, 'the drained callback after the last job');
  assert.equal(queue.hasActiveOrQueuedWritingJob(), false);
  queue.enqueue('export', {});
  await until(() => runner.calls.length === 2, 'job-2 to start');
  runner.calls[1]!.resolve({});
  await until(() => !queue.hasActiveOrQueuedWritingJob(), 'the queue to be idle again');
  await settle();
  assert.equal(drained, 1, 'a drained callback is called once');
  const id = queue.enqueue('location-change', {});
  let afterCancel = 0;
  queue.onWritingJobsDrained(() => {
    afterCancel += 1;
  });
  assert.equal(queue.cancel(id), true);
  await until(() => afterCancel === 1, 'the drained callback after cancel empties the queue');
  assert.equal(queue.hasActiveOrQueuedWritingJob(), false);
  await settle();
  assert.equal(runner.calls.length, 2, 'the cancelled job never ran');
  let idle = 0;
  queue.onWritingJobsDrained(() => {
    idle += 1;
  });
  assert.equal(idle, 0, 'a callback registered while idle runs later, not inside the call');
  await until(() => idle === 1, 'the callback registered while idle');
});

test('REQ-UI-015 REQ-UI-065 checkFolder accepts a listable folder with an entry and names the reason for a file, an empty, an unreadable and a missing folder', async (t) => {
  const ii = await loadIngestIpc();
  const d = sourceTree(t);
  assert.deepEqual(await ii.checkFolder(d.folder), { ok: true, realPath: real(d.folder) });
  assert.deepEqual(await ii.checkFolder(d.dsOnly), { ok: true, realPath: real(d.dsOnly) }, 'any entry counts, .DS_Store included');
  const refusals: Array<[string, string]> = [
    [d.file, 'not-a-folder'],
    [d.empty, 'empty'],
    [d.missing, 'missing'],
    [path.join(d.file, 'child'), 'missing'],
    ['', 'missing'],
  ];
  for (const [p, reason] of refusals) assert.deepEqual(await ii.checkFolder(p), { ok: false, reason }, `${reason}: ${p}`);
  assert.deepEqual(await ii.checkFolder(42 as unknown as string), { ok: false, reason: 'missing' });
  assert.deepEqual(await ii.checkFolder(d.unreadable, denyListing('unreadable')), { ok: false, reason: 'unreadable' });
  const statDenied: II.FolderCheckFs = { ...nodeFs, stat: async () => Promise.reject(withCode('EPERM')) };
  const realpathDenied: II.FolderCheckFs = { ...nodeFs, realpath: async () => Promise.reject(withCode('EACCES')) };
  assert.deepEqual(await ii.checkFolder(d.folder, statDenied), { ok: false, reason: 'unreadable' });
  assert.deepEqual(await ii.checkFolder(d.folder, realpathDenied), { ok: false, reason: 'unreadable' });
  let closes = 0;
  const withEntries = (read: () => Promise<unknown>): II.FolderCheckFs => ({
    ...nodeFs,
    opendir: async () => ({
      read,
      close: async () => {
        closes += 1;
      },
    }),
  });
  assert.deepEqual(
    await ii.checkFolder(
      d.folder,
      withEntries(async () => Promise.reject(withCode('EIO'))),
    ),
    { ok: false, reason: 'unreadable' },
  );
  assert.deepEqual(
    await ii.checkFolder(
      d.folder,
      withEntries(async () => null),
    ),
    { ok: false, reason: 'empty' },
  );
  assert.deepEqual(
    await ii.checkFolder(
      d.folder,
      withEntries(async () => ({ name: 'x' })),
    ),
    { ok: true, realPath: real(d.folder) },
  );
  assert.equal(closes, 3, 'the directory handle is closed every time it was opened');
});

test('REQ-UI-001 REQ-SEC-023 a dropped folder gets a single-use drop token and starting its ingest enqueues one ingest job', async (t) => {
  const d = sourceTree(t);
  const s = await setupIngest();
  const tokens = await s.drop(1, [d.folder, d.dsOnly, d.folder]);
  assert.equal(new Set(tokens).size, 3, 'each path gets its own token');
  assert.deepEqual(s.queue.list(), [], 'resolving a drop enqueues nothing');
  assert.deepEqual(await s.invoke(CH.start, 1, { token: tokens[0], custodian: 'custodian-a' }), { jobId: 'job-1' });
  assert.deepEqual(
    s.queued.map((j) => [j.id, j.kind, j.payload]),
    [['job-1', 'ingest', { root: real(d.folder), custodian: 'custodian-a', custodianSource: 'operator' }]],
  );
  await assert.rejects(s.invoke(CH.start, 1, { token: tokens[0] }), /REQ-SEC-024/);
  assert.equal(s.queued.length, 1, 'a used token starts nothing');
  assert.deepEqual(await s.invoke(CH.start, 1, { token: tokens[1] }), { jobId: 'job-2' });
  assert.equal(s.queued[1]?.payload.root, real(d.dsOnly));
  await until(() => s.runner.calls.length === 1, 'the ingest job to run');
  assert.equal(s.runner.calls[0]!.job.id, 'job-1');
});

test('REQ-UI-015 REQ-UI-065 a dropped file, an empty, an unreadable and a missing folder are each refused with their reason and nothing is enqueued', async (t) => {
  const d = sourceTree(t);
  const s = await setupIngest({ fs: denyListing('unreadable') });
  const answer = (await s.invoke(CH.drop, 1, [d.file, d.empty, d.unreadable, d.missing, d.folder])) as DropAnswer;
  assert.ok(Array.isArray(answer) && answer.length === 5);
  assert.deepEqual(answer.slice(0, 4), [
    { kind: 'refused', reason: 'not-a-folder' },
    { kind: 'refused', reason: 'empty' },
    { kind: 'refused', reason: 'unreadable' },
    { kind: 'refused', reason: 'missing' },
  ]);
  assert.equal(answer[4]?.kind, 'folder', 'refusals keep their place in drop order');
  assert.deepEqual([s.queued, s.sent, s.runner.calls.length], [[], [], 0]);
});

test('REQ-SEC-002 REQ-SEC-007 the drop-resolution channel takes raw paths only from a main window main frame and only as 1 to 256 bounded strings', async (t) => {
  const d = sourceTree(t);
  const s = await setupIngest();
  const sub: ipc.SenderFrameLike = { url: `${C.APP_ORIGIN}/frame.html`, parent: MAIN_FRAME };
  const foreign: ipc.SenderFrameLike = { url: 'https://evil.example/', parent: null };
  const senders: ipc.IpcEventLike[] = [
    fromWindow(3),
    fromWindow(9),
    { sender: { id: 1, mainFrame: MAIN_FRAME }, senderFrame: sub },
    { sender: { id: 1, mainFrame: foreign }, senderFrame: foreign },
  ];
  for (const event of senders) await assert.rejects(s.invokeEvent(CH.drop, event, [d.folder]), /REQ-SEC-002/);
  const badArgs: unknown[][] = [[], [d.folder], [[]], [[d.folder, 7]], [['']], [['/'.padEnd(4097, 'a')]], [Array.from({ length: 257 }, () => d.missing)]];
  for (const args of badArgs) await assert.rejects(s.invoke(CH.drop, 1, ...args), /REQ-SEC-002/, `rejects ${JSON.stringify(args).slice(0, 60)}`);
  const longest = (await s.invoke(CH.drop, 1, ['/'.padEnd(4096, 'a')])) as DropAnswer;
  assert.equal(longest[0]?.kind, 'refused', 'a 4,096-unit path is checked, not rejected');
  const most = (await s.invoke(
    CH.drop,
    1,
    Array.from({ length: 256 }, () => d.missing),
  )) as DropAnswer;
  assert.deepEqual([most.length, most.every((r) => r.kind === 'refused' && r.reason === 'missing')], [256, true]);
  assert.deepEqual(s.queued, []);
});

test('REQ-UI-013 REQ-UI-015 REQ-UI-065 the folder dialog answers null when cancelled, a token for a folder and a refusal with its reason', async (t) => {
  const d = sourceTree(t);
  const results: DialogResult[] = [
    { canceled: true, filePaths: [] },
    { canceled: false, filePaths: [] },
    { canceled: false, filePaths: [d.folder] },
    { canceled: false, filePaths: [d.empty] },
    { canceled: false, filePaths: [d.file] },
  ];
  const s = await setupIngest({ dialog: async () => results.shift() ?? { canceled: true, filePaths: [] } });
  assert.equal(await s.invoke(CH.dialog, 2), null);
  assert.equal(await s.invoke(CH.dialog, 2), null);
  const token = await s.invoke(CH.dialog, 2);
  assert.equal(typeof token, 'string');
  assert.match(String(token), HEX32);
  assert.deepEqual(await s.invoke(CH.dialog, 2), { kind: 'refused', reason: 'empty' });
  assert.deepEqual(await s.invoke(CH.dialog, 2), { kind: 'refused', reason: 'not-a-folder' });
  assert.deepEqual(s.dialogWindows, [2, 2, 2, 2, 2]);
  assert.deepEqual([...s.queued], [], 'choosing a folder enqueues nothing until its ingest starts');
  assert.deepEqual(await s.invoke(CH.start, 2, { token, custodian: 'custodian-b' }), { jobId: 'job-1' });
  assert.deepEqual(s.queued[0]?.payload, { root: real(d.folder), custodian: 'custodian-b', custodianSource: 'operator' });
});

test('REQ-UI-042 REQ-UI-063 REQ-SEC-012 a blank or absent custodian becomes unspecified, a given one reaches the job unchanged as asserted by the operator', async (t) => {
  const d = sourceTree(t);
  const s = await setupIngest();
  const tokens = await s.drop(
    1,
    Array.from({ length: 7 }, () => d.folder),
  );
  const atCap = 'é'.repeat(KIB256 / 2);
  const given = '  custodian-a (lab 2) ';
  await s.invoke(CH.start, 1, { token: tokens[0] });
  await s.invoke(CH.start, 1, { token: tokens[1], custodian: '' });
  await s.invoke(CH.start, 1, { token: tokens[2], custodian: ' \t\n ' });
  await s.invoke(CH.start, 1, { token: tokens[3], custodian: given });
  await s.invoke(CH.start, 1, { token: tokens[4], custodian: atCap });
  assert.deepEqual(
    s.queued.map((j) => [j.payload.custodian, j.payload.custodianSource]),
    [
      ['unspecified', 'operator'],
      ['unspecified', 'operator'],
      ['unspecified', 'operator'],
      [given, 'operator'],
      [atCap, 'operator'],
    ],
  );
  await assert.rejects(s.invoke(CH.start, 1, { token: tokens[5], custodian: 42 }), /REQ-SEC-002/);
  await assert.rejects(s.invoke(CH.start, 1, { token: tokens[6], custodian: `${atCap}e` }), /REQ-SEC-002/, 'over 256 KiB of UTF-8');
  assert.equal(s.queued.length, 5);
});

test('REQ-SEC-024 REQ-SEC-025 ingest start rejects another window, a reused token, a raw path and a token of another kind, logging each path only as its SHA-256', async (t) => {
  const d = sourceTree(t);
  const s = await setupIngest({ dialog: async () => ({ canceled: false, filePaths: [d.folder2] }) });
  const [dropToken] = await s.drop(1, [d.folder]);
  const dialogToken = await s.invoke(CH.dialog, 1);
  const raw = path.join(d.root, 'secret-dir');
  const saveToken = s.tokens.issue(1, real(d.folder2), 'save-dialog');
  const refused = (e: unknown): boolean => e instanceof Error && /REQ-SEC-024/.test(e.message) && !e.message.includes(raw) && !e.message.includes(d.root);
  await assert.rejects(s.invoke(CH.start, 2, { token: dropToken }), refused, 'a token of another window');
  await assert.rejects(s.invoke(CH.start, 2, { token: dialogToken }), refused, 'a dialog token of another window');
  assert.deepEqual(await s.invoke(CH.start, 1, { token: dropToken }), { jobId: 'job-1' });
  await assert.rejects(s.invoke(CH.start, 1, { token: dropToken }), refused, 'a reused token');
  await assert.rejects(s.invoke(CH.start, 1, { token: raw }), refused, 'a raw path');
  await assert.rejects(s.invoke(CH.start, 1, { token: saveToken }), refused, 'a save-dialog token');
  assert.equal(s.queued.length, 1, 'only the valid token started a job');
  const [r1, r2] = [real(d.folder), real(d.folder2)];
  assert.deepEqual(s.rejected, [
    { sha: hashPath(r1), reason: 'wrong-window' },
    { sha: hashPath(r2), reason: 'wrong-window' },
    { sha: hashPath(r1), reason: 'reused-token' },
    { sha: hashPath(raw), reason: 'invalid-path' },
    { sha: hashPath(r2), reason: 'invalid-path' },
  ]);
  const logged = JSON.stringify([s.rejected, s.invalid]);
  for (const clear of [d.root, r1, raw, 'secret-dir']) assert.equal(logged.includes(clear), false, `the log holds ${clear} in clear`);
});

test('REQ-UI-064 REQ-SEC-012 ingest file lists answer only for the window own ingest job, within the request schema and the page caps', async (t) => {
  const d = sourceTree(t);
  let next: unknown = { total: 3, relPaths: ['a.txt', 'dir/b.txt'] };
  const s = await setupIngest({ files: () => next });
  const [token] = await s.drop(1, [d.folder]);
  await s.invoke(CH.start, 1, { token });
  s.queue.enqueue('ingest', { root: 'not-from-this-module' });
  s.queue.enqueue('export', {});
  const req = { jobId: 'job-1', outcome: 'ingested', offset: 0, limit: 2 };
  assert.deepEqual(await s.invoke(CH.files, 1, req), { total: 3, relPaths: ['a.txt', 'dir/b.txt'] });
  assert.deepEqual(s.fileRequests, [req]);
  for (const jobId of ['job-2', 'job-3', 'job-9']) await assert.rejects(s.invoke(CH.files, 1, { ...req, jobId }), /REQ-UI-064/, `job ${jobId}`);
  await assert.rejects(s.invoke(CH.files, 2, req), /REQ-UI-064/, 'the job of another window');
  const badRequests: unknown[] = [
    { ...req, outcome: 'Ingested' },
    { ...req, outcome: 'a'.repeat(65) },
    { ...req, outcome: '' },
    { ...req, offset: -1 },
    { ...req, offset: 0.5 },
    { ...req, offset: 2 ** 53 },
    { ...req, limit: 0 },
    { ...req, limit: 501 },
    { ...req, limit: 2.5 },
    { ...req, jobId: 7 },
    { jobId: 'job-1' },
    null,
  ];
  for (const bad of badRequests) await assert.rejects(s.invoke(CH.files, 1, bad), /REQ-SEC-002/, JSON.stringify(bad));
  assert.equal(s.fileRequests.length, 1, 'no rejected request reaches the file lister');
  next = { total: 0, relPaths: [] };
  assert.deepEqual(await s.invoke(CH.files, 1, { ...req, outcome: 'a'.repeat(64), limit: 500 }), { total: 0, relPaths: [] });
  const badAnswers: unknown[] = [
    { total: 3, relPaths: ['a', 'b', 'c'] },
    { total: -1, relPaths: [] },
    { total: 1.5, relPaths: [] },
    { total: 1, relPaths: [7] },
    { total: 1, relPaths: 'a.txt' },
    null,
    { total: 1, relPaths: ['a'.repeat(KIB256 + 1)] },
  ];
  for (const bad of badAnswers) {
    next = bad;
    await assert.rejects(s.invoke(CH.files, 1, req), /REQ-SEC-012/, `answer ${JSON.stringify(bad).slice(0, 60)}`);
  }
  next = { total: 17, relPaths: Array.from({ length: 17 }, () => 'a'.repeat(KIB256)) };
  await assert.rejects(s.invoke(CH.files, 1, { ...req, limit: 500 }), /REQ-SEC-012/, 'over 4 MiB in total');
  const atCap = { total: 16, relPaths: Array.from({ length: 16 }, () => 'b'.repeat(KIB256)) };
  next = atCap;
  assert.deepEqual(await s.invoke(CH.files, 1, { ...req, limit: 500 }), atCap);
});

test('REQ-UI-014 queue events of ingest jobs reach the window as ingest events, outcome counts rebuilt field by field', async (t) => {
  const d = sourceTree(t);
  const s = await setupIngest();
  const tokens = await s.drop(
    1,
    Array.from({ length: 4 }, () => d.folder),
  );
  await s.invoke(CH.start, 1, { token: tokens[0] });
  s.queue.enqueue('export', {});
  await until(() => s.runner.calls.length === 1, 'job-1 to start');
  const job1 = s.runner.calls[0]!;
  const outcome = { type: 'outcome', counts: { ingested: 2, 'unknown-format': 1 }, files: 3, records: 40, secretFiles: 1, secretTotal: 2 };
  job1.emit({ type: 'file', relPath: 'a.txt' });
  job1.emit({ ...outcome, extra: 'dropped' });
  const malformed: Array<Record<string, unknown>> = [
    { counts: { ingested: -1 } },
    { counts: { ingested: 1.5 } },
    { counts: [] },
    { counts: null },
    { files: '3' },
    { records: -1 },
    { secretTotal: undefined },
  ];
  for (const bad of malformed) job1.emit({ ...outcome, ...bad });
  job1.resolve({ ok: true });
  await until(() => s.runner.calls.length === 2, 'job-2 to start');
  job1.emit(outcome);
  await s.invoke(CH.start, 1, { token: tokens[1] });
  await s.invoke(CH.start, 1, { token: tokens[2] });
  await s.invoke(CH.start, 1, { token: tokens[3] });
  s.runner.calls[1]!.reject(withCode('export-failed'));
  await until(() => s.runner.calls.length === 3, 'job-3 to start');
  assert.equal(s.queue.cancel('job-5'), true);
  s.runner.calls[2]!.reject(withCode('parse-failed'));
  await until(() => s.runner.calls.length === 4, 'job-4 to start');
  s.reg.dispose();
  s.queue.enqueue('ingest', { root: 'after-dispose' });
  const sent = (event: Record<string, unknown>) => ({ windowId: 1, channel: CH.event, event });
  assert.deepEqual(s.sent, [
    sent({ type: 'queued', jobId: 'job-1' }),
    sent({ type: 'started', jobId: 'job-1' }),
    sent({ type: 'outcome', jobId: 'job-1', counts: { ingested: 2, 'unknown-format': 1 }, files: 3, records: 40, secretFiles: 1, secretTotal: 2 }),
    sent({ type: 'queued', jobId: 'job-3' }),
    sent({ type: 'queued', jobId: 'job-4' }),
    sent({ type: 'queued', jobId: 'job-5' }),
    sent({ type: 'started', jobId: 'job-3' }),
    sent({ type: 'cancelled', jobId: 'job-5' }),
    sent({ type: 'failed', jobId: 'job-3', code: 'parse-failed' }),
    sent({ type: 'started', jobId: 'job-4' }),
  ]);
  assert.equal(s.invalid.filter((i) => i.channel === CH.event && i.reason === 'invalid-ingest-event').length, malformed.length);
});

test('REQ-UI-014 an ingest job that settles without a valid outcome reaches its window as failed with code no-outcome', async (t) => {
  const d = sourceTree(t);
  const s = await setupIngest();
  const tokens = await s.drop(
    1,
    Array.from({ length: 3 }, () => d.folder),
  );
  for (const token of tokens) await s.invoke(CH.start, 1, { token });
  await until(() => s.runner.calls.length === 1, 'job-1 to start');
  s.runner.calls[0]!.resolve({ ok: true });
  await until(() => s.runner.calls.length === 2, 'job-2 to start');
  s.runner.calls[1]!.emit({ type: 'outcome', counts: { ingested: -1 }, files: 1, records: 1, secretFiles: 0, secretTotal: 0 });
  s.runner.calls[1]!.resolve({ ok: true });
  await until(() => s.runner.calls.length === 3, 'job-3 to start');
  s.runner.calls[2]!.emit({ type: 'outcome', counts: {}, files: 0, records: 0, secretFiles: 0, secretTotal: 0 });
  s.runner.calls[2]!.resolve({ ok: true });
  await until(() => !s.queue.hasActiveOrQueuedWritingJob(), 'the queue to drain');
  assert.ok(sentToWindows(s.sent), 'send(windowId, channel, event)');
  const terminal = s.sent.map((m) => m.event as { type: string; jobId: string; code?: string }).filter((e) => e.type === 'failed' || e.type === 'outcome');
  assert.deepEqual(
    terminal.map((e) => [e.jobId, e.type, e.code]),
    [
      ['job-1', 'failed', 'no-outcome'],
      ['job-2', 'failed', 'no-outcome'],
      ['job-3', 'outcome', undefined],
    ],
  );
});

test('REQ-STO-037 waiting and progress events of an ingest job reach its window rebuilt field by field, malformed ones logged and dropped', async (t) => {
  const d = sourceTree(t);
  const s = await setupIngest();
  const [token] = await s.drop(2, [d.folder]);
  await s.invoke(CH.start, 2, { token });
  await until(() => s.runner.calls.length === 1, 'job-1 to start');
  const job = s.runner.calls[0]!;
  job.emit({ type: 'waiting', holder: 'cli' });
  job.emit({ type: 'progress', done: 3, total: 10, extra: 'dropped' });
  job.emit({ type: 'progress', done: 4, total: null });
  const malformed: Array<Record<string, unknown>> = [
    { type: 'progress', done: -1, total: 10 },
    { type: 'progress', done: 1.5, total: 10 },
    { type: 'progress', done: '3', total: 10 },
    { type: 'progress', done: 3, total: -2 },
    { type: 'progress', done: 3, total: '10' },
    { type: 'progress', done: 3 },
  ];
  for (const bad of malformed) job.emit(bad);
  assert.ok(sentToWindows(s.sent), 'send(windowId, channel, event)');
  const events = (type: string) => s.sent.filter((m) => (m.event as { type: string }).type === type);
  assert.deepEqual(events('waiting'), [{ windowId: 2, channel: CH.event, event: { type: 'waiting', jobId: 'job-1' } }]);
  assert.deepEqual(events('progress'), [
    { windowId: 2, channel: CH.event, event: { type: 'progress', jobId: 'job-1', done: 3, total: 10 } },
    { windowId: 2, channel: CH.event, event: { type: 'progress', jobId: 'job-1', done: 4, total: null } },
  ]);
  assert.equal(s.invalid.filter((i) => i.channel === CH.event && i.reason === 'invalid-ingest-event').length, malformed.length);
});

test('REQ-UI-014 each ingest job events reach only the window that started it, and an ingest job started elsewhere reaches none', async (t) => {
  const d = sourceTree(t);
  const s = await setupIngest();
  const [t1] = await s.drop(1, [d.folder]);
  const [t2] = await s.drop(2, [d.folder2]);
  await s.invoke(CH.start, 1, { token: t1 });
  await s.invoke(CH.start, 2, { token: t2 });
  s.queue.enqueue('ingest', { root: 'not-from-this-module' });
  await until(() => s.runner.calls.length === 1, 'job-1 to start');
  s.runner.calls[0]!.reject(withCode('parse-failed'));
  await until(() => s.runner.calls.length === 2, 'job-2 to start');
  s.runner.calls[1]!.reject(withCode('parse-failed'));
  await until(() => s.runner.calls.length === 3, 'job-3 to start');
  s.runner.calls[2]!.reject(withCode('parse-failed'));
  await until(() => !s.queue.hasActiveOrQueuedWritingJob(), 'the queue to drain');
  const byWindow = (w: number) =>
    s.sent.filter((m) => m.windowId === w).map((m) => `${(m.event as { type: string }).type}:${(m.event as { jobId: string }).jobId}`);
  assert.deepEqual(byWindow(1), ['queued:job-1', 'started:job-1', 'failed:job-1']);
  assert.deepEqual(byWindow(2), ['queued:job-2', 'started:job-2', 'failed:job-2']);
  assert.equal(
    s.sent.some((m) => (m.event as { jobId: string }).jobId === 'job-3'),
    false,
    'a job this module did not start is sent to no window',
  );
});

test('REQ-STO-038 REQ-SEC-002 job cancel cancels only a queued ingest job of the asking window', async (t) => {
  const d = sourceTree(t);
  const s = await setupIngest();
  const tokens = await s.drop(
    1,
    Array.from({ length: 3 }, () => d.folder),
  );
  for (const token of tokens) await s.invoke(CH.start, 1, { token });
  s.queue.enqueue('ingest', { root: 'not-from-this-module' });
  await until(() => s.runner.calls.length === 1, 'job-1 to start');
  assert.equal(C.IPC_CHANNELS.JOB_CANCEL, CH.cancel);
  assert.deepEqual(await s.invoke(CH.cancel, 2, { jobId: 'job-2' }), { cancelled: false }, 'another window cannot cancel the job');
  assert.deepEqual(await s.invoke(CH.cancel, 1, { jobId: 'job-1' }), { cancelled: false }, 'the running job cannot be cancelled');
  assert.deepEqual(await s.invoke(CH.cancel, 1, { jobId: 'job-4' }), { cancelled: false }, 'a job this module did not start');
  assert.deepEqual(await s.invoke(CH.cancel, 1, { jobId: 'job-9' }), { cancelled: false }, 'an unknown job');
  assert.deepEqual(await s.invoke(CH.cancel, 1, { jobId: 'job-2' }), { cancelled: true });
  assert.deepEqual(await s.invoke(CH.cancel, 1, { jobId: 'job-2' }), { cancelled: false }, 'a cancelled job is gone');
  assert.deepEqual(
    s.queue.list().map((j) => [j.id, j.state]),
    [
      ['job-1', 'running'],
      ['job-3', 'queued'],
      ['job-4', 'queued'],
    ],
  );
  assert.deepEqual(
    s.sent.filter((m) => (m.event as { type: string }).type === 'cancelled'),
    [{ windowId: 1, channel: CH.event, event: { type: 'cancelled', jobId: 'job-2' } }],
  );
  for (const bad of [[], [null], [{}], [{ jobId: 7 }], [{ jobId: '' }], [{ jobId: 'j'.repeat(129) }], ['job-3']])
    await assert.rejects(s.invoke(CH.cancel, 1, ...bad), /REQ-SEC-002/, JSON.stringify(bad));
  await assert.rejects(s.invokeEvent(CH.cancel, fromWindow(3), { jobId: 'job-3' }), /REQ-SEC-002/, 'an export window');
  assert.equal(s.queue.list().length, 3);
});

test('REQ-SEC-002 the ingest event channel stays out of the main window allow-list while ingest file lists are allowed', () => {
  assert.equal(C.IPC_CHANNELS.INGEST_FILES, CH.files);
  assert.equal(C.IPC_CHANNELS.INGEST_EVENT, CH.event);
  const windows = new Map<number, C.WindowType>([
    [1, 'main'],
    [3, 'export'],
  ]);
  const allowed = (id: number, channel: string): boolean => ipc.verifyIpcSender(fromWindow(id), windows, channel).ok;
  assert.deepEqual(
    [allowed(1, CH.files), allowed(1, CH.event), allowed(1, 'viewsesh:command'), allowed(3, CH.files), allowed(3, CH.event)],
    [true, false, false, false, false],
  );
});

class FakeFile {
  name: unknown;
  constructor(name: unknown) {
    this.name = name;
  }
}
type Listener = (event: unknown, ...args: unknown[]) => void;
// The real preload bridge over a fake ipcRenderer and webUtils.
function preload(answer: (channel: string, args: unknown[]) => unknown) {
  const [invoked, looked, paths, listeners] = [
    [] as Array<{ channel: string; args: unknown[] }>,
    [] as unknown[],
    new Map<unknown, string>(),
    new Map<string, Set<Listener>>(),
  ];
  const api = createPreloadBridge({
    ipcRenderer: {
      invoke: async (channel, ...args) => {
        invoked.push({ channel, args });
        return answer(channel, args);
      },
      on: (channel, fn) => {
        const set = listeners.get(channel) ?? new Set<Listener>();
        set.add(fn);
        listeners.set(channel, set);
      },
      removeListener: (channel, fn) => void listeners.get(channel)?.delete(fn),
    },
    webUtils: {
      getPathForFile: (file) => {
        looked.push(file);
        return paths.get(file) ?? '';
      },
    },
    isFile: (v) => v instanceof FakeFile,
  });
  const emit = (channel: string, payload: unknown): void => {
    for (const fn of listeners.get(channel) ?? []) fn({}, payload);
  };
  return { api, invoked, looked, paths, listeners, emit };
}

test('REQ-SEC-015 REQ-SEC-026 REQ-SEC-401 resolveDrop takes only File objects, resolves each with getPathForFile and refuses an empty result without sending it', async () => {
  const p = preload(() => [
    { kind: 'folder', token: TOKEN },
    { kind: 'refused', reason: 'missing' },
  ]);
  assert.equal(typeof p.api.resolveDrop, 'function', 'the bridge offers resolveDrop');
  const files = [new FakeFile('proj-a'), new FakeFile('loose.txt'), new FakeFile('proj-b'), new FakeFile(42)];
  const resolved = ['/drop/proj-a', '', ' \t', '/drop/odd'];
  for (const [i, file] of files.entries()) p.paths.set(file, resolved[i] ?? '');
  assert.deepEqual(await p.api.resolveDrop(files), [
    { kind: 'folder', token: TOKEN, name: 'proj-a' },
    { kind: 'refused', reason: 'not-a-folder', name: 'loose.txt' },
    { kind: 'refused', reason: 'not-a-folder', name: 'proj-b' },
    { kind: 'refused', reason: 'missing', name: '' },
  ]);
  assert.deepEqual(p.looked, files);
  assert.deepEqual(p.invoked, [{ channel: CH.drop, args: [['/drop/proj-a', '/drop/odd']] }]);
  await assert.rejects(p.api.resolveDrop(['/etc/passwd']), /REQ-SEC-015/);
  await assert.rejects(p.api.resolveDrop([files[0], { name: 'not-a-file' }]), /REQ-SEC-015/);
  await assert.rejects(p.api.resolveDrop('x' as unknown as unknown[]), /REQ-SEC-015/);
  assert.deepEqual(await p.api.resolveDrop([files[1]]), [{ kind: 'refused', reason: 'not-a-folder', name: 'loose.txt' }]);
  assert.equal(p.invoked.length, 1, 'a rejected drop or one with no path sends nothing');
});

test('REQ-UI-015 resolveDrop rejects a drop-resolution answer that is not one valid result per sent path', async () => {
  let next: unknown;
  const p = preload(() => next);
  assert.equal(typeof p.api.resolveDrop, 'function', 'the bridge offers resolveDrop');
  const file = new FakeFile('proj');
  p.paths.set(file, '/drop/proj');
  const bad: unknown[] = [
    null,
    [],
    [
      { kind: 'folder', token: TOKEN },
      { kind: 'folder', token: TOKEN },
    ],
    [{ kind: 'folder', token: '/drop/proj' }],
    [{ kind: 'folder', token: 'A'.repeat(32) }],
    [{ kind: 'refused', reason: 'too-big' }],
    [{ kind: 'other' }],
    [TOKEN],
  ];
  for (const answer of bad) {
    next = answer;
    await assert.rejects(p.api.resolveDrop([file]), /REQ-UI-015/, JSON.stringify(answer));
  }
  next = [{ kind: 'refused', reason: 'unreadable' }];
  assert.deepEqual(await p.api.resolveDrop([file]), [{ kind: 'refused', reason: 'unreadable', name: 'proj' }]);
});

test('REQ-UI-014 onIngestEvent passes only well-formed ingest events and returns a function that removes its listener', () => {
  const p = preload(() => undefined);
  assert.equal(typeof p.api.onIngestEvent, 'function', 'the bridge offers onIngestEvent');
  const got: unknown[] = [];
  const off = p.api.onIngestEvent((e) => void got.push(e));
  assert.equal(p.listeners.get(CH.event)?.size, 1);
  const outcome = { type: 'outcome', jobId: 'job-1', counts: { ingested: 2 }, files: 2, records: 9, secretFiles: 0, secretTotal: 0 };
  const valid = [
    { type: 'queued', jobId: 'job-1' },
    { type: 'started', jobId: 'job-1' },
    outcome,
    { type: 'failed', jobId: 'job-1', code: 'parse-failed' },
    { type: 'cancelled', jobId: 'job-2' },
  ];
  const invalid = [
    { type: 'bogus', jobId: 'job-1' },
    { type: 'queued' },
    { type: 'queued', jobId: 5 },
    null,
    'queued',
    { type: 'outcome', jobId: 'job-1', counts: { ingested: 2 } },
    { ...outcome, counts: null },
    { ...outcome, records: '9' },
  ];
  for (const e of [...valid, ...invalid]) p.emit(CH.event, e);
  assert.deepEqual(got, valid);
  off();
  assert.equal(p.listeners.get(CH.event)?.size ?? 0, 0);
  p.emit(CH.event, valid[0]);
  assert.equal(got.length, valid.length);
});

test('REQ-UI-064 REQ-SEC-012 listIngestFiles checks the request and the answer and sends only the four request fields', async () => {
  let next: unknown = { total: 2, relPaths: ['a.txt', 'dir/b.txt'] };
  const p = preload(() => next);
  assert.equal(typeof p.api.listIngestFiles, 'function', 'the bridge offers listIngestFiles');
  const req = { jobId: 'job-1', outcome: 'ingested', offset: 0, limit: 50 };
  assert.deepEqual(await p.api.listIngestFiles({ ...req, extra: 'x' } as unknown as C.IngestFilesRequest), next);
  assert.deepEqual(p.invoked, [{ channel: CH.files, args: [req] }]);
  const badRequests = [
    { ...req, limit: 0 },
    { ...req, limit: 501 },
    { ...req, outcome: 'Bad!' },
    { ...req, offset: -1 },
    { ...req, jobId: 7 },
  ];
  for (const bad of badRequests) await assert.rejects(p.api.listIngestFiles(bad as unknown as C.IngestFilesRequest), /REQ-SEC-002/, JSON.stringify(bad));
  assert.equal(p.invoked.length, 1, 'a rejected request is never sent');
  for (const bad of [{ total: -1, relPaths: [] }, { total: 1, relPaths: 'a.txt' }, { total: 1, relPaths: [3] }, null]) {
    next = bad;
    await assert.rejects(p.api.listIngestFiles(req), /REQ-SEC-012/, JSON.stringify(bad));
  }
});

test('REQ-UI-013 REQ-UI-015 pickIngestFolder returns the dialog token, null when cancelled, or the refusal with its reason, while pickFolder keeps returning null for a refusal', async () => {
  let next: unknown;
  const p = preload(() => next);
  assert.equal(typeof p.api.pickIngestFolder, 'function', 'the bridge offers pickIngestFolder');
  const cases: Array<[unknown, unknown]> = [
    [TOKEN, TOKEN],
    [null, null],
    ...C.DROP_REFUSALS.map((reason): [unknown, unknown] => [
      { kind: 'refused', reason },
      { kind: 'refused', reason },
    ]),
    [
      { kind: 'refused', reason: 'empty', extra: 'dropped' },
      { kind: 'refused', reason: 'empty' },
    ],
  ];
  for (const [answer, expected] of cases) {
    next = answer;
    assert.deepEqual(await p.api.pickIngestFolder(), expected, JSON.stringify(answer));
  }
  assert.ok(
    p.invoked.every((i) => i.channel === CH.dialog && i.args.length === 0),
    'it invokes only the folder dialog, with no arguments',
  );
  for (const bad of ['A'.repeat(32), '/tmp/chosen', { kind: 'refused', reason: 'too-big' }, { kind: 'folder', token: TOKEN }, 42, {}, undefined]) {
    next = bad;
    await assert.rejects(p.api.pickIngestFolder(), /REQ-UI-015/, JSON.stringify(bad));
  }
  next = { kind: 'refused', reason: 'empty' };
  assert.equal(await p.api.pickFolder(), null, 'pickFolder keeps its behaviour');
  next = TOKEN;
  assert.equal(await p.api.pickFolder(), TOKEN);
});

test('REQ-UI-001 resolveDrop sends more than 256 paths in chunks of at most 256 and joins the answers in drop order', async () => {
  const reasons = C.DROP_REFUSALS;
  const reasonOf = (p: string): string => reasons[Number(p.slice(p.lastIndexOf('/') + 1)) % reasons.length] ?? 'missing';
  const p = preload((channel, args) => (channel === CH.drop ? (args[0] as string[]).map((path) => ({ kind: 'refused', reason: reasonOf(path) })) : null));
  assert.equal(typeof p.api.resolveDrop, 'function', 'the bridge offers resolveDrop');
  const files = Array.from({ length: 600 }, (_, i) => new FakeFile(`f${i}`));
  for (const [i, file] of files.entries()) p.paths.set(file, i === 300 ? '' : `/drop/${i}`);
  const results = await p.api.resolveDrop(files);
  assert.deepEqual(
    p.invoked.map((i) => (i.args[0] as string[]).length),
    [256, 256, 87],
  );
  assert.deepEqual(
    p.invoked.flatMap((i) => i.args[0] as string[]),
    files.flatMap((_, i) => (i === 300 ? [] : [`/drop/${i}`])),
  );
  assert.equal(results.length, 600);
  for (const [i, r] of results.entries()) {
    const expected = i === 300 ? 'not-a-folder' : reasonOf(`/drop/${i}`);
    assert.deepEqual(r, { kind: 'refused', reason: expected, name: `f${i}` }, `item ${i}`);
  }
});

test('REQ-STO-037 onIngestEvent passes waiting and progress events and drops malformed ones', () => {
  const p = preload(() => undefined);
  const got: unknown[] = [];
  p.api.onIngestEvent((e) => void got.push(e));
  const valid = [
    { type: 'waiting', jobId: 'job-1' },
    { type: 'progress', jobId: 'job-1', done: 3, total: 10 },
    { type: 'progress', jobId: 'job-1', done: 0, total: null },
  ];
  const invalid = [
    { type: 'waiting' },
    { type: 'progress', jobId: 'job-1', done: -1, total: 10 },
    { type: 'progress', jobId: 'job-1', done: 3 },
    { type: 'progress', jobId: 'job-1', done: 3, total: '10' },
  ];
  for (const e of [...valid, ...invalid]) p.emit(CH.event, e);
  assert.deepEqual(got, valid);
});

test('REQ-STO-038 cancelJob sends only a string job id on the job-cancel channel and returns the answer', async () => {
  let next: unknown = { cancelled: true };
  const p = preload(() => next);
  assert.equal(typeof p.api.cancelJob, 'function', 'the bridge offers cancelJob');
  assert.equal(await p.api.cancelJob('job-2'), true);
  next = { cancelled: false };
  assert.equal(await p.api.cancelJob('job-1'), false);
  assert.deepEqual(p.invoked, [
    { channel: CH.cancel, args: [{ jobId: 'job-2' }] },
    { channel: CH.cancel, args: [{ jobId: 'job-1' }] },
  ]);
  for (const bad of [7, '', null, { jobId: 'job-1' }]) await assert.rejects(p.api.cancelJob(bad as unknown as string), /REQ-STO-038/, JSON.stringify(bad));
  assert.equal(p.invoked.length, 2, 'a rejected id is never sent');
  for (const bad of [null, {}, { cancelled: 'yes' }, true]) {
    next = bad;
    await assert.rejects(p.api.cancelJob('job-3'), /REQ-STO-038/, JSON.stringify(bad));
  }
});
