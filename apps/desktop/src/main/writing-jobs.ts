// Main-process writing-job queue: one job at a time, in enqueue order, cancel for queued jobs, drain notice for updates (RFC-0002 REQ-STO-022, 037, 038; RFC-0010 REQ-UPD-009).
export type WritingJobKind = 'ingest' | 'export' | 'verify' | 'handover' | 'migrate' | 'location-change' | 'reparse' | 'process-exit';
export type WritingJob = Readonly<{ id: string; kind: WritingJobKind; payload: Readonly<Record<string, unknown>> }>;
export type WritingJobRunner = (job: WritingJob, emit: (event: Readonly<Record<string, unknown>>) => void) => Promise<Readonly<Record<string, unknown>>>;
export type WritingJobEvent = Readonly<
  | { type: 'queued'; job: WritingJob }
  | { type: 'started'; job: WritingJob }
  | { type: 'progress'; job: WritingJob; event: Readonly<Record<string, unknown>> }
  | { type: 'done'; job: WritingJob; result: Readonly<Record<string, unknown>> }
  | { type: 'failed'; job: WritingJob; code: string }
  | { type: 'cancelled'; job: WritingJob }
>;
export type WritingJobQueue = {
  enqueue(kind: WritingJobKind, payload: Readonly<Record<string, unknown>>): string;
  cancel(jobId: string): boolean;
  list(): readonly Readonly<{ id: string; kind: WritingJobKind; state: 'queued' | 'running' }>[];
  hasActiveOrQueuedWritingJob(): boolean;
  onWritingJobsDrained(cb: () => void): void;
  onJobEvent(listener: (event: WritingJobEvent) => void): () => void;
};

const CODE_RE = /^[a-z0-9-]{1,64}$/;
const failureCode = (error: unknown): string => {
  const code = typeof error === 'object' && error !== null ? (error as { code?: unknown }).code : undefined;
  return typeof code === 'string' && CODE_RE.test(code) ? code : 'job-failed';
};
export type WritingJobObserverKind = 'job-event-listener' | 'drained-callback';

/** Creates the writing-job queue that runs one job at a time in enqueue order through `deps.run` (RFC-0002 REQ-STO-022, 037, 038; RFC-0010 REQ-UPD-009). @pre `deps.run` settles each job's promise; `deps.newId` returns unique IDs (default `globalThis.crypto.randomUUID`); `deps.onError` (required; slice 5 passes the product logger's sink) receives each observer's error. @post Jobs start on a later microtask, never inside `enqueue`; a failed job gives way to the next; `cancel` removes queued jobs only; drained callbacks run once when nothing runs or waits; a throwing listener or drained callback is reported and stops neither the queue nor the other observers. @undefinedBehaviour Throws a `TypeError` when `deps.onError` is not a function; a runner that never settles holds the queue. */
export function createWritingJobQueue(deps: {
  run: WritingJobRunner;
  newId?: () => string;
  onError: (where: WritingJobObserverKind, error: unknown) => void;
}): WritingJobQueue {
  if (typeof deps?.onError !== 'function') throw new TypeError('REQ-STO-022: createWritingJobQueue needs an onError sink for observer errors.');
  const newId = deps.newId ?? ((): string => globalThis.crypto.randomUUID());
  const onError = deps.onError;
  const callSafely = (where: WritingJobObserverKind, fn: () => void): void => {
    try {
      fn();
    } catch (error) {
      onError(where, error);
    }
  };
  const waiting: WritingJob[] = [];
  const listeners = new Set<(event: WritingJobEvent) => void>();
  let [running, scheduled, drained]: [WritingJob | null, boolean, Array<() => void>] = [null, false, []];
  const publish = (event: WritingJobEvent): void => {
    for (const listener of [...listeners]) callSafely('job-event-listener', () => listener(event));
  };
  const isIdle = (): boolean => running === null && waiting.length === 0;
  const fireDrained = (): void => {
    if (!isIdle()) return;
    const callbacks = drained;
    drained = [];
    for (const cb of callbacks) callSafely('drained-callback', cb);
  };
  const finish = (event: WritingJobEvent): void => {
    running = null;
    publish(event);
    if (waiting.length > 0) schedule();
    else fireDrained();
  };
  const startNext = (): void => {
    scheduled = false;
    const job = running === null ? waiting.shift() : undefined;
    if (!job) return;
    running = job;
    publish({ type: 'started', job });
    let settled = false;
    const emit = (event: Readonly<Record<string, unknown>>): void => {
      if (!settled) publish({ type: 'progress', job, event });
    };
    let outcome: Promise<Readonly<Record<string, unknown>>>;
    try {
      outcome = Promise.resolve(deps.run(job, emit));
    } catch (error) {
      outcome = Promise.reject(error);
    }
    outcome.then(
      (result) => {
        settled = true;
        finish({ type: 'done', job, result });
      },
      (error: unknown) => {
        settled = true;
        finish({ type: 'failed', job, code: failureCode(error) });
      },
    );
  };
  function schedule(): void {
    if (scheduled || running !== null) return;
    scheduled = true;
    queueMicrotask(startNext);
  }
  return {
    enqueue(kind, payload) {
      const job: WritingJob = { id: newId(), kind, payload };
      waiting.push(job);
      publish({ type: 'queued', job });
      schedule();
      return job.id;
    },
    cancel(jobId) {
      const index = waiting.findIndex((job) => job.id === jobId);
      if (index < 0) return false;
      const [job] = waiting.splice(index, 1);
      if (job) publish({ type: 'cancelled', job });
      fireDrained();
      return true;
    },
    list: () => [
      ...(running ? [{ id: running.id, kind: running.kind, state: 'running' as const }] : []),
      ...waiting.map((job) => ({ id: job.id, kind: job.kind, state: 'queued' as const })),
    ],
    hasActiveOrQueuedWritingJob: () => !isIdle(),
    onWritingJobsDrained(cb) {
      drained.push(cb);
      if (isIdle()) queueMicrotask(fireDrained);
    },
    onJobEvent(listener) {
      const own = (event: WritingJobEvent): void => listener(event);
      listeners.add(own);
      return () => {
        listeners.delete(own);
      };
    },
  };
}
