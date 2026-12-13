// RFC-0013 structured UTF-8 JSON Lines product logger (REQ-LOG-001..041, REQ-SEC-020, 048, 500..527).
// Plain Node TypeScript, zero external dependencies, zero direct node:crypto imports (PRV-4).
import fs from 'node:fs/promises';
import { release as getOsRelease } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPath, type Platform } from '../paths/index.ts';
import { hashBytes, SHA256_HEX_RE, toHex } from '../provenance/hash.ts';

export const LOG_RECORD_VERSION = 1 as const;
export const DEFAULT_MAX_FILE_BYTES = 16 * 1024 * 1024;
export const DEFAULT_MAX_DIR_BYTES = 128 * 1024 * 1024;
export const DEFAULT_RETENTION_DAYS = 30;
export const DEFAULT_ACTIVE_GRACE_MS = 60_000;
export const MAX_RELAY_RECORD_BYTES = 4096;
export const MAX_RELAY_RECORDS_PER_SECOND = 100;
export const LOG_FILE_NAME_PATTERN = /^viewsesh-(\d{4}-\d{2}-\d{2})-(main|utility|cli)-([1-9]\d*)(?:-([2-9]|[1-9]\d+))?\.jsonl$/;

export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'fatal';
export type WriterProcessKind = 'main' | 'utility' | 'cli';
export type ProcessKind = WriterProcessKind | 'parse' | 'update' | 'search' | 'index' | 'renderer' | 'export';
export type LogAttrType = 'count' | 'bytes' | 'ms' | 'bool' | 'enum' | 'version' | 'sha256' | 'id' | 'date' | 'locator' | 'error' | 'frames' | 'os';
export type LogAttrSource = 'measured' | 'hash' | 'fixed-list' | 'runtime-version';
export const ALLOWED_ATTR_SOURCES: ReadonlySet<LogAttrSource> = new Set(['measured', 'hash', 'fixed-list', 'runtime-version']);
export type LogLocatorKind = 'line' | 'sqlite-row' | 'sqlite-kv' | 'file' | 'json';
export type LogAttrSpec = Readonly<{ type: LogAttrType; source: LogAttrSource; optional?: boolean; values?: readonly string[] }>;
export type LogTarget = Readonly<{ kind: 'library'; libraryRoot: string }> | Readonly<{ kind: 'state'; stateDir: string }>;
export type LogOsInfo = Readonly<{ platform: Platform; arch: 'arm64' | 'x64' | 'ia32' | 'arm'; release: string }>;
export type LogLocator = Readonly<{ kind: LogLocatorKind; line?: number; byte_offset?: number; rowid?: number; key_sha256?: string }>;
export type RawLocatorInput = Readonly<{ kind: LogLocatorKind; line?: number; byteOffset?: number; rowid?: number; keyBytes?: Uint8Array | string }>;
export type LogError = Readonly<{ class: string; code?: string; syscall?: string; errno?: number }>;
export type SanitizedLogError = Readonly<{ error: LogError; frames?: readonly string[] }>;
export type ParsedLogFileName = Readonly<{ date: string; proc: WriterProcessKind; pid: number; sequence: number | null }>;
export type RelayChannel = Readonly<{ proc: ProcessKind; pid: number }>;
export type LoggerFsHandle = { write(data: Uint8Array): Promise<unknown>; sync(): Promise<void>; close(): Promise<void> };
export type LoggerFsStat = Readonly<{ size: number; mtimeMs: number; isFile(): boolean }>;
export type LoggerTimerHandle = { unref?(): unknown };
export type LoggerTimerOps = { setTimeout(fn: () => void, ms: number): LoggerTimerHandle; clearTimeout(handle: LoggerTimerHandle): void };
export type LoggerFsOps = {
  mkdir(dir: string, options: { recursive: true; mode: number }): Promise<unknown>;
  open(filePath: string, flags: string, mode: number): Promise<LoggerFsHandle>;
  readdir(dir: string): Promise<string[]>;
  stat(filePath: string): Promise<LoggerFsStat>;
  unlink(filePath: string): Promise<void>;
};
export type LogRecord = Readonly<{
  v: 1;
  ts: string;
  level: LogLevel;
  sev: number;
  proc: ProcessKind;
  pid: number;
  run: string;
  job?: string;
  event: LogEventName;
  attrs?: Readonly<Record<string, unknown>>;
}>;
export type LogWriteResult = Readonly<{ written: boolean; reason?: 'filtered-debug' | 'capped' | 'closed' | 'rejected' | 'throttled'; record?: LogRecord }>;
export type ProductLoggerOptions = Readonly<{
  proc: WriterProcessKind;
  target: LogTarget;
  appVersion: string;
  buildHash: string;
  pid?: number;
  run?: string;
  platform?: Platform;
  arch?: LogOsInfo['arch'];
  osRelease?: string;
  verbose?: boolean;
  maxFileBytes?: number;
  maxDirBytes?: number;
  retentionDays?: number;
  activeGraceMs?: number;
  now?: () => Date;
  fsOps?: LoggerFsOps;
  timerOps?: LoggerTimerOps;
  debugSink?: (line: string) => void;
}>;

export const LOG_SEVERITY: Readonly<Record<LogLevel, number>> = Object.freeze({ debug: 5, info: 9, warn: 13, error: 17, fatal: 21 });
const W: readonly WriterProcessKind[] = ['main', 'utility', 'cli'];
const ALL: readonly ProcessKind[] = ['main', 'utility', 'parse', 'update', 'search', 'index', 'renderer', 'export', 'cli'];
export const WRITER_PROCESS_KINDS: ReadonlySet<WriterProcessKind> = new Set(W);
export const ALL_PROCESS_KINDS: readonly ProcessKind[] = ALL;

const ws = (s: string): readonly string[] => s.split(' ');
const wordSet = (s: string): ReadonlySet<string> => new Set(ws(s));
const sourceOf = (t: LogAttrType): LogAttrSource =>
  t === 'version' || t === 'os'
    ? 'runtime-version'
    : t === 'sha256' || t === 'id'
      ? 'hash'
      : t === 'enum' || t === 'bool' || t === 'error' || t === 'frames'
        ? 'fixed-list'
        : 'measured';
const a = (type: LogAttrType, optional = false): LogAttrSpec =>
  optional ? { type, source: sourceOf(type), optional: true } : { type, source: sourceOf(type) };
const en = (values: readonly string[], optional = false): LogAttrSpec =>
  optional ? { type: 'enum', source: 'fixed-list', values, optional: true } : { type: 'enum', source: 'fixed-list', values };
const ev = <N extends string>(name: N, level: LogLevel, senders: readonly ProcessKind[], attrs: Record<string, LogAttrSpec>) =>
  ({ name, level, senders, attrs }) as const;
const SIGS = ws('SIGHUP SIGINT SIGQUIT SIGILL SIGTRAP SIGABRT SIGBUS SIGFPE SIGKILL SIGSEGV SIGPIPE SIGTERM');
const GONE = ws('clean-exit abnormal-exit killed crashed oom launch-failed integrity-failure unknown');
const REJ = ws('schema sender-not-allowed size-limit unknown-event version-forbidden');
const FATAL_KINDS = ws('uncaught-exception unhandled-rejection fatal-error');
const LOC_ALL = ws('local synced network unknown');
const LOC_BAD = ws('network synced unknown');
const IPC_REJ = ws('invalid-path reused-token wrong-window missing-token');
const EXPORT_STAGES = ws('init mkdir session index-and-zip commit rename');
const INDEX_SET_ASIDE_REASONS = ws('application-id schema-version unexpected-objects schema-mismatch corrupt');

export const LOG_EVENT_REGISTRY = Object.freeze({
  'log.opened': ev('log.opened', 'info', W, { version: a('version'), build_hash: a('sha256'), dirty: a('bool', true), os: a('os'), proc: en(W) }),
  'log.moved': ev('log.moved', 'info', W, { dir_sha256: a('sha256') }),
  'log.capped': ev('log.capped', 'warn', W, { reason: en(['file-cap', 'dir-cap']), bytes: a('bytes') }),
  'log.pruned': ev('log.pruned', 'info', W, { date: a('date'), proc: en(W), bytes: a('bytes'), reason: en(['age', 'size']) }),
  'log.relay-rejected': ev('log.relay-rejected', 'warn', W, { sender_proc: en(ALL), reason: en(REJ) }),
  'log.relay-throttled': ev('log.relay-throttled', 'warn', W, { sender_proc: en(ALL), dropped: a('count') }),
  'file.flush-refused': ev('file.flush-refused', 'warn', W, { path_sha256: a('sha256') }),
  'process.started': ev('process.started', 'info', ALL, { proc: en(ALL) }),
  'process.gone': ev('process.gone', 'error', W, { child_proc: en(ALL), exit_code: a('count', true), signal: en(SIGS, true), reason: en(GONE, true) }),
  'process.fatal': ev('process.fatal', 'fatal', ALL, { kind: en(FATAL_KINDS), error: a('error'), frames: a('frames', true) }),
  'location.checked': ev('location.checked', 'debug', ['main', 'cli'], { path_sha256: a('sha256'), location_class: en(LOC_ALL) }),
  'location.refused': ev('location.refused', 'warn', ['main', 'cli'], { path_sha256: a('sha256'), location_class: en(LOC_BAD) }),
  'markers.set': ev('markers.set', 'debug', W, { path_sha256: a('sha256'), exit_code: a('count') }),
  'library.acl-unchecked': ev('library.acl-unchecked', 'info', W, { path_sha256: a('sha256') }),
  'ingest.done': ev('ingest.done', 'info', ['utility', 'cli'], { sources: a('count'), ms: a('ms') }),
  'ingest.record-error': ev('ingest.record-error', 'warn', ['utility', 'parse', 'cli'], {
    file_sha256: a('sha256'),
    locator: a('locator'),
    error: a('error', true),
  }),
  'ipc.path-rejected': ev('ipc.path-rejected', 'warn', ['main'], { path_sha256: a('sha256'), reason: en(IPC_REJ) }),
  'export.failed': ev('export.failed', 'error', ['utility', 'export', 'cli'], {
    stage: en(EXPORT_STAGES),
    error: a('error', true),
    undeleted_count: a('count'),
    partial_sha256: a('sha256', true),
  }),
  'search.completed': ev('search.completed', 'info', ['search', 'cli'], {
    keyword_count: a('count'),
    semantic_count: a('count'),
    total_results: a('count'),
    keyword_ms: a('ms'),
    semantic_ms: a('ms'),
    total_ms: a('ms'),
    incomplete: a('bool'),
  }),
  'index.set-aside': ev('index.set-aside', 'warn', ['index', 'cli'], {
    index_sha256: a('sha256'),
    refused_sha256: a('sha256'),
    reason: en(INDEX_SET_ASIDE_REASONS),
    bytes: a('bytes'),
  }),
});
export type LogEventName = keyof typeof LOG_EVENT_REGISTRY;
export type LogEventDefinition = (typeof LOG_EVENT_REGISTRY)[LogEventName];
type RecordMeta = { proc: ProcessKind; pid: number; run: string; job?: string };
type ThrottleState = { second: number; count: number; dropped: number; proc: ProcessKind };
type RelayRejectReason = 'schema' | 'sender-not-allowed' | 'size-limit' | 'unknown-event' | 'version-forbidden';
type ParsedRelay =
  | { ok: true; event: LogEventName; attrs: Readonly<Record<string, unknown>>; run: string; job?: string }
  | { ok: false; reason: RelayRejectReason };

const UTF8 = new TextEncoder();
const [HEX32_RE, DATE_RE, OS_REL_RE, FRAME_REL_RE] = [/^[0-9a-f]{32}$/, /^(\d{4})-(\d{2})-(\d{2})$/, /^[0-9A-Za-z._-]{1,32}$/, /^[A-Za-z0-9._/-]+:\d+:\d+$/];
const SEMVER_RE =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*))*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
const [MS_PER_DAY, MAX_COLLISION_ATTEMPTS, MAX_FRAMES] = [86_400_000, 10_000, 16];
const [PLATFORMS, ARCHES, LOCATOR_KINDS] = [wordSet('darwin win32 linux'), wordSet('arm64 x64 ia32 arm'), wordSet('line sqlite-row sqlite-kv file json')];
const [ALL_PROC_SET, RELAY_KEYS] = [new Set<string>(ALL), wordSet('v ts level sev proc pid run job event attrs')];
const OBJ_KEYS: Readonly<Record<'os' | 'locator' | 'error', ReadonlySet<string>>> = {
  os: wordSet('platform arch release'),
  locator: wordSet('kind line byte_offset rowid key_sha256'),
  error: wordSet('class code syscall errno'),
};
const ERROR_CLASSES = wordSet(
  'Error TypeError RangeError SyntaxError ReferenceError URIError EvalError AggregateError SystemError AssertionError DOMException AbortError',
);
const ERROR_CODES = wordSet(
  'EACCES EAGAIN EBADF EBUSY ECANCELED ECONNABORTED ECONNREFUSED ECONNRESET EEXIST EFAULT EFBIG EINTR EINVAL EIO EISDIR ELOOP EMFILE ENAMETOOLONG ENFILE ENODEV ENOENT ENOMEM ENOSPC ENOTDIR ENOTEMPTY EPERM EPIPE EROFS ESPIPE ETIMEDOUT EXDEV ERR_ACCESS_DENIED ERR_INVALID_ARG_TYPE ERR_INVALID_ARG_VALUE ERR_OUT_OF_RANGE ERR_FS_EISDIR ERR_SQLITE_ERROR ERR_IPC_CHANNEL_CLOSED ERR_STREAM_DESTROYED SQLITE_BUSY SQLITE_CORRUPT SQLITE_FULL SQLITE_IOERR SQLITE_LOCKED SQLITE_NOMEM SQLITE_NOTADB SQLITE_PERM SQLITE_READONLY SQLITE_CANTOPEN SQLITE_CONSTRAINT SQLITE_MISMATCH SQLITE_MISUSE SQLITE_PROTOCOL SQLITE_SCHEMA SQLITE_TOOBIG SQLITE_ERROR',
);
const ERROR_SYSCALLS = wordSet(
  'open close read write stat lstat fstat mkdir rmdir unlink rename fsync fdatasync scandir realpath copyfile chmod chown utime futime statfs spawn kill connect bind listen send recv access truncate ftruncate',
);
const isPlain = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v) && (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);
const isNonNeg = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
const isPos = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 1;
const isStrIn = (v: unknown, s: ReadonlySet<string>): v is string => typeof v === 'string' && s.has(v);
const isSha = (v: unknown): v is string => typeof v === 'string' && SHA256_HEX_RE.test(v);
const errCode = (e: unknown): string | undefined => (typeof e === 'object' && e !== null && 'code' in e && typeof e.code === 'string' ? e.code : undefined);
const defPlatform = (): Platform => (process.platform === 'darwin' || process.platform === 'win32' ? process.platform : 'linux');
const defArch = (): LogOsInfo['arch'] => (ARCHES.has(process.arch) ? (process.arch as LogOsInfo['arch']) : 'x64');
const cleanRel = (raw: string): string => {
  const c = raw.replace(/[^0-9A-Za-z._-]/g, '-').slice(0, 32);
  return OS_REL_RE.test(c) ? c : 'unknown';
};
const genRunId = (): string => toHex(globalThis.crypto.getRandomValues(new Uint8Array(16)));
function parseDateMs(s: string): number | null {
  const m = DATE_RE.exec(s);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d ? dt.getTime() : null;
}
const DEFAULT_TIMER_OPS: LoggerTimerOps = {
  setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms),
  clearTimeout: (h) => globalThis.clearTimeout(h as ReturnType<typeof setTimeout>),
};
const DEFAULT_FS_OPS: LoggerFsOps = {
  mkdir: (dir, opts) => fs.mkdir(dir, opts),
  open: async (filePath, flags, mode) => {
    const h = await fs.open(filePath, flags, mode);
    const write = async (data: Uint8Array): Promise<void> => {
      for (let off = 0; off < data.byteLength; ) {
        const { bytesWritten } = await h.write(data, off, data.byteLength - off);
        if (bytesWritten <= 0) throw new Error('Short write (0 bytes) appending log record; check disk space and retry.');
        off += bytesWritten;
      }
    };
    return { write, sync: () => h.sync(), close: () => h.close() };
  },
  readdir: (dir) => fs.readdir(dir),
  stat: (p) => fs.stat(p),
  unlink: (p) => fs.unlink(p),
};
const unlinkIfPresent = (fsOps: LoggerFsOps, p: string): Promise<boolean> =>
  fsOps.unlink(p).then(
    () => true,
    (err: unknown) => (errCode(err) === 'ENOENT' ? false : Promise.reject(err)),
  );
const SCALAR_OK: Record<string, (v: unknown, s: LogAttrSpec) => boolean> = {
  count: isNonNeg,
  bytes: isNonNeg,
  ms: isNonNeg,
  bool: (v) => typeof v === 'boolean',
  enum: (v, s) => typeof v === 'string' && (s.values ?? []).includes(v),
  version: (v) => typeof v === 'string' && v.length <= 64 && SEMVER_RE.test(v),
  sha256: isSha,
  id: (v) => typeof v === 'string' && HEX32_RE.test(v),
  date: (v) => typeof v === 'string' && parseDateMs(v) !== null,
};
const LOC_CHECKS: readonly (readonly [string, (v: unknown) => boolean])[] = [
  ['line', isNonNeg],
  ['byte_offset', isNonNeg],
  ['rowid', isNonNeg],
  ['key_sha256', isSha],
];
const ERR_CHECKS: readonly (readonly [string, (v: unknown) => boolean])[] = [
  ['code', (v) => isStrIn(v, ERROR_CODES)],
  ['syscall', (v) => isStrIn(v, ERROR_SYSCALLS)],
  ['errno', (v) => typeof v === 'number' && Number.isSafeInteger(v)],
];
function validateSingleAttr(event: LogEventName, key: string, spec: LogAttrSpec, value: unknown): unknown {
  const fail = (d: string): Error => new Error(`Invalid attribute "${event}.${key}": ${d}; match RFC-0013 "${spec.type}" schema.`);
  const scalar = SCALAR_OK[spec.type];
  if (scalar) {
    if (!scalar(value, spec)) throw fail(`invalid ${spec.type} value`);
    return value;
  }
  if (spec.type === 'frames') {
    if (!Array.isArray(value) || value.length > MAX_FRAMES) throw fail(`expected <= ${MAX_FRAMES} frames`);
    return value.map((f: unknown) => {
      if (f === '<external>' || (typeof f === 'string' && FRAME_REL_RE.test(f) && !f.startsWith('/') && !f.split('/').includes('..'))) return f;
      throw fail('invalid relative frame');
    });
  }
  if (!isPlain(value)) throw fail(`expected ${spec.type} object`);
  const objType = spec.type as 'os' | 'locator' | 'error';
  for (const k of Object.keys(value)) if (!OBJ_KEYS[objType].has(k)) throw fail(`unexpected ${objType} key "${k}"`);
  if (objType === 'os') {
    if (!isStrIn(value.platform, PLATFORMS) || !isStrIn(value.arch, ARCHES) || typeof value.release !== 'string' || !OS_REL_RE.test(value.release))
      throw fail('invalid os object');
    return { platform: value.platform, arch: value.arch, release: value.release };
  }
  const [reqKey, reqSet, checks] = objType === 'locator' ? ['kind', LOCATOR_KINDS, LOC_CHECKS] : ['class', ERROR_CLASSES, ERR_CHECKS];
  if (!isStrIn(value[reqKey], reqSet)) throw fail(`invalid ${objType}.${reqKey}`);
  const out: Record<string, unknown> = { [reqKey]: value[reqKey] };
  for (const [k, ok] of checks) {
    if (value[k] === undefined) continue;
    if (!ok(value[k])) throw fail(`invalid ${objType}.${k}`);
    out[k] = value[k];
  }
  return out;
}

/** Resolves the permitted `logs/` directory for an open library or `state` role (REQ-LOG-017, REQ-LOG-018, REQ-SEC-020). @pre `target` names a non-empty absolute `libraryRoot` or `stateDir` without NUL bytes.
 * @post Returns `<root>/logs` using platform path semantics without filesystem I/O. @undefinedBehaviour Throws `Error` when the base path is empty, relative, or contains NUL bytes. */
export function resolveLogDirectory(target: LogTarget, platform: Platform = defPlatform()): string {
  const base = target.kind === 'library' ? target.libraryRoot : target.stateDir;
  const p = platform === 'win32' ? path.win32 : path.posix;
  if (typeof base !== 'string' || base.length === 0 || base.includes('\0') || !p.isAbsolute(base))
    throw new Error(`Invalid ${target.kind} base path; pass an absolute path without NUL bytes.`);
  return p.join(base, 'logs');
}
/** Parses an RFC-0013 product log filename into date, writer process kind, PID, and collision sequence (REQ-LOG-025, REQ-LOG-041). @pre `fileName` is a single basename string.
 * @post Returns parsed components iff `fileName` matches `viewsesh-<YYYY-MM-DD>-<main|utility|cli>-<pid>[-<n>].jsonl` with valid calendar date and `n >= 2`; else `null`. @undefinedBehaviour None. */
export function parseLogFileName(fileName: string): ParsedLogFileName | null {
  const m = LOG_FILE_NAME_PATTERN.exec(fileName);
  const date = m?.[1];
  if (!m || !date || parseDateMs(date) === null) return null;
  const [pid, seq] = [Number(m[3]), m[4] !== undefined ? Number(m[4]) : null];
  return isPos(pid) && (seq === null || (Number.isSafeInteger(seq) && seq >= 2)) ? { date, proc: m[2] as WriterProcessKind, pid, sequence: seq } : null;
}
/** Formats a canonical RFC-0013 product log filename (REQ-LOG-041, REQ-PTH-018). @pre `date` is valid `YYYY-MM-DD`, `proc` is a writer kind, `pid` is a positive safe integer, and optional `sequence >= 2`.
 * @post Returns `viewsesh-<date>-<proc>-<pid>[-<sequence>].jsonl` matching `ENTRY_NAME_PATTERN`. @undefinedBehaviour Throws `RangeError` or `Error` when any input violates its pre-condition. */
export function formatLogFileName(date: string, proc: WriterProcessKind, pid: number, sequence?: number): string {
  if (parseDateMs(date) === null) throw new RangeError(`Invalid UTC date "${date}"; pass YYYY-MM-DD.`);
  if (!WRITER_PROCESS_KINDS.has(proc)) throw new Error(`Invalid writer process kind "${proc}"; use main, utility, or cli.`);
  if (!isPos(pid)) throw new RangeError(`Invalid PID ${pid}; pass a positive safe integer.`);
  if (sequence !== undefined && (!Number.isSafeInteger(sequence) || sequence < 2)) throw new RangeError(`Invalid sequence ${sequence}; pass an integer >= 2.`);
  return `viewsesh-${date}-${proc}-${pid}${sequence === undefined ? '' : `-${sequence}`}.jsonl`;
}
/** Formats a `Date` as an RFC-0013 millisecond-precision UTC timestamp `YYYY-MM-DDTHH:MM:SS.mmmZ` (REQ-LOG-003). @pre `date` is a valid `Date` with finite epoch milliseconds and UTC year in `0000..9999`.
 * @post Returns a 24-character UTC ISO-8601 string ending in `Z`. @undefinedBehaviour Throws `RangeError` when `date` is invalid or outside four-digit UTC years. */
export function formatUtcTimestamp(date: Date): string {
  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) throw new RangeError('Invalid Date instance; pass a finite Date.');
  const y = date.getUTCFullYear();
  if (y < 0 || y > 9999) throw new RangeError(`UTC year ${y} is out of range; pass a year in 0000..9999.`);
  return date.toISOString();
}
/** Computes the pseudonymous lowercase SHA-256 hex digest of a filesystem path via `hashPath` (REQ-SEC-525, PRV-4, D7141-134). @pre `input` is a path string or raw OS path bytes.
 * @post Returns a 64-character lowercase SHA-256 hex digest identical to `hashPath(input)` without mutating `input`. @undefinedBehaviour None. */
export function hashLogPath(input: string | Uint8Array): string {
  return hashPath(input);
}
/** Converts a raw record locator into a log-safe RFC-0013 locator carrying only kind, numeric coordinates, and SHA-256 of locator bytes (REQ-SEC-526, REQ-SEC-049). @pre `input.kind` is an allowed `LogLocatorKind` and provided coordinates are non-negative safe integers.
 * @post Returns a `LogLocator` replacing raw `keyBytes` with `key_sha256` and omitting unhashed locator text. @undefinedBehaviour Throws `RangeError` if `kind` is invalid or any coordinate is negative or non-integer. */
export function sanitizeLogLocator(input: RawLocatorInput): LogLocator {
  if (!LOCATOR_KINDS.has(input.kind)) throw new RangeError(`Invalid locator kind "${input.kind}"; use an allowed LogLocatorKind.`);
  const out: { kind: LogLocatorKind; line?: number; byte_offset?: number; rowid?: number; key_sha256?: string } = { kind: input.kind };
  for (const [k, dst] of [
    ['line', 'line'],
    ['byteOffset', 'byte_offset'],
    ['rowid', 'rowid'],
  ] as const) {
    const val = input[k];
    if (val === undefined) continue;
    if (!isNonNeg(val)) throw new RangeError(`Invalid locator ${dst} ${val}; pass a non-negative safe integer.`);
    out[dst] = val;
  }
  if (input.keyBytes !== undefined) out.key_sha256 = hashBytes(typeof input.keyBytes === 'string' ? UTF8.encode(input.keyBytes) : input.keyBytes);
  return out;
}
function relativizeFrameFile(rawFile: string, codeRoot: string | undefined): string | null {
  if (!codeRoot) return null;
  let candidate = rawFile.trim();
  if (candidate.startsWith('file://')) {
    try {
      candidate = fileURLToPath(candidate);
    } catch {
      return null;
    }
  }
  if (!path.isAbsolute(candidate)) return null;
  const rel = path.relative(path.resolve(codeRoot), path.resolve(candidate));
  const posixRel = rel.replaceAll('\\', '/');
  return rel && !rel.startsWith('..') && !path.isAbsolute(rel) && /^[A-Za-z0-9._/-]+$/.test(posixRel) && !posixRel.split('/').includes('..') ? posixRel : null;
}
function parseStackLine(raw: string): [string, string, string] | null {
  const s = raw.trim();
  if (!s.startsWith('at ')) return null;
  let body = s.slice(3).trim();
  const open = body.lastIndexOf('(');
  if (open !== -1 && body.endsWith(')')) body = body.slice(open + 1, -1);
  const c2 = body.lastIndexOf(':');
  if (c2 <= 0) return null;
  const col = body.slice(c2 + 1);
  const c1 = body.lastIndexOf(':', c2 - 1);
  if (c1 <= 0) return null;
  const [file, line] = [body.slice(0, c1), body.slice(c1 + 1, c2)];
  return file.length > 0 && /^\d+$/.test(line) && /^\d+$/.test(col) ? [file, line, col] : null;
}
/** Sanitizes an unknown error into allow-listed RFC-0013 error metadata and relative stack frames with zero message or raw path text (REQ-SEC-527, REQ-SEC-048). @pre `err` is any thrown value; optional `codeRoot` is the application code root directory.
 * @post Returns `{ error, frames? }` holding only allow-listed `class`, `code`, `syscall`, integer `errno`, and at most 16 relative or `<external>` frames. @undefinedBehaviour None; unknown classes collapse to `'Error'` and messages/external paths are stripped. */
export function sanitizeLogError(err: unknown, codeRoot?: string): SanitizedLogError {
  const obj = typeof err === 'object' && err !== null ? (err as Record<string, unknown>) : null;
  const rawName = typeof obj?.name === 'string' ? obj.name : typeof obj?.constructor?.name === 'string' ? obj.constructor.name : 'Error';
  const error: { class: string; code?: string; syscall?: string; errno?: number } = { class: ERROR_CLASSES.has(rawName) ? rawName : 'Error' };
  if (isStrIn(obj?.code, ERROR_CODES)) error.code = obj.code;
  if (isStrIn(obj?.syscall, ERROR_SYSCALLS)) error.syscall = obj.syscall;
  if (typeof obj?.errno === 'number' && Number.isSafeInteger(obj.errno)) error.errno = obj.errno;
  const frames: string[] = [];
  for (const line of (typeof obj?.stack === 'string' ? obj.stack : '').split(/\r?\n/)) {
    if (frames.length >= MAX_FRAMES) break;
    const parsed = parseStackLine(line);
    if (!parsed) continue;
    const rel = relativizeFrameFile(parsed[0], codeRoot);
    frames.push(rel !== null ? `${rel}:${parsed[1]}:${parsed[2]}` : '<external>');
  }
  return frames.length > 0 ? { error, frames } : { error };
}
/** Validates structured attributes against `LOG_EVENT_REGISTRY` (REQ-LOG-004, REQ-LOG-005, REQ-LOG-006, REQ-SEC-048, REQ-SEC-525). @pre `event` is a registered `LogEventName` and `attrs` is a plain object matching `LOG_EVENT_REGISTRY[event].attrs`.
 * @post Returns a validated copy with declared keys only; rejects free text, raw paths, extra keys, and relayed `version` attributes. @undefinedBehaviour Throws `Error` with remediation text on unknown events, unexpected keys, missing required fields, or invalid values. */
export function validateLogAttrs(event: LogEventName, attrs: unknown, options?: { readonly relayed?: boolean }): Readonly<Record<string, unknown>> {
  if (typeof event !== 'string' || !Object.hasOwn(LOG_EVENT_REGISTRY, event))
    throw new Error(`Unknown log event "${String(event)}"; register it in LOG_EVENT_REGISTRY first.`);
  const def = LOG_EVENT_REGISTRY[event];
  if (options?.relayed === true && Object.values(def.attrs).some((s) => s.type === 'version'))
    throw new Error(`Relayed event "${event}" cannot carry version (REQ-LOG-006); omit version attributes from relayed events.`);
  const src = attrs === undefined ? {} : attrs;
  if (!isPlain(src)) throw new Error(`Invalid attrs for event "${event}"; pass a plain object matching the event schema.`);
  for (const key of Object.keys(src))
    if (!Object.hasOwn(def.attrs, key)) throw new Error(`Unexpected attribute "${key}" on event "${event}" (REQ-LOG-005); remove undeclared keys.`);
  const validated: Record<string, unknown> = {};
  for (const [key, spec] of Object.entries(def.attrs)) {
    const val = src[key];
    if (val === undefined) {
      if (!spec.optional) throw new Error(`Missing required attribute "${event}.${key}" (type: ${spec.type}); supply a valid value.`);
      continue;
    }
    validated[key] = validateSingleAttr(event, key, spec, val);
  }
  return validated;
}
function parseRelayPayload(channel: RelayChannel, rawRecord: unknown): ParsedRelay {
  let parsed: unknown = rawRecord;
  try {
    const serialized = typeof rawRecord === 'string' ? rawRecord : JSON.stringify(rawRecord);
    if (typeof serialized !== 'string') return { ok: false, reason: 'schema' };
    if (UTF8.encode(serialized).byteLength > MAX_RELAY_RECORD_BYTES) return { ok: false, reason: 'size-limit' };
    if (typeof rawRecord === 'string') parsed = JSON.parse(rawRecord);
  } catch {
    return { ok: false, reason: 'schema' };
  }
  if (!isPlain(parsed) || Object.keys(parsed).some((k) => !RELAY_KEYS.has(k)) || typeof parsed.run !== 'string' || !HEX32_RE.test(parsed.run))
    return { ok: false, reason: 'schema' };
  if (parsed.job !== undefined && (typeof parsed.job !== 'string' || !HEX32_RE.test(parsed.job))) return { ok: false, reason: 'schema' };
  if (typeof parsed.event !== 'string' || !Object.hasOwn(LOG_EVENT_REGISTRY, parsed.event)) return { ok: false, reason: 'unknown-event' };
  const event = parsed.event as LogEventName;
  const def = LOG_EVENT_REGISTRY[event];
  if (Object.values(def.attrs).some((s) => s.type === 'version')) return { ok: false, reason: 'version-forbidden' };
  if (!def.senders.includes(channel.proc)) return { ok: false, reason: 'sender-not-allowed' };
  try {
    const attrs = validateLogAttrs(event, parsed.attrs, { relayed: true });
    return { ok: true, event, attrs, run: parsed.run, ...(typeof parsed.job === 'string' ? { job: parsed.job } : {}) };
  } catch {
    return { ok: false, reason: 'schema' };
  }
}
function normalizeConfig(o: ProductLoggerOptions) {
  if (!WRITER_PROCESS_KINDS.has(o.proc))
    throw new Error(`Process kind "${String(o.proc)}" is not a permitted log writer (REQ-LOG-010); use main, utility, or cli.`);
  const platform = o.platform ?? defPlatform();
  if (!PLATFORMS.has(platform)) throw new Error(`Unsupported platform "${String(platform)}"; use darwin, win32, or linux.`);
  const fsPlatform = o.fsOps ? platform : defPlatform();
  const dir = resolveLogDirectory(o.target, fsPlatform);
  const [pid, run] = [o.pid ?? process.pid, o.run ?? genRunId()];
  if (!isPos(pid) || !HEX32_RE.test(run)) throw new RangeError('Invalid PID or run ID; pass a positive PID and 32 lowercase hex chars.');
  if (o.appVersion.length > 64 || !SEMVER_RE.test(o.appVersion)) throw new Error(`Invalid SemVer appVersion "${o.appVersion}"; pass SemVer <= 64 chars.`);
  const buildDirty = o.buildHash.endsWith('-dirty');
  const buildHash = buildDirty ? o.buildHash.slice(0, -6) : o.buildHash;
  if (!SHA256_HEX_RE.test(buildHash)) throw new Error('Invalid buildHash; pass 64 lowercase hex characters (optional -dirty).');
  const [arch, release] = [o.arch ?? defArch(), o.osRelease ?? cleanRel(getOsRelease())];
  if (!ARCHES.has(arch) || !OS_REL_RE.test(release)) throw new Error('Invalid OS arch or release; pass supported arch and <= 32-char release.');
  const [maxFile, maxDir, retDays, graceMs] = [
    o.maxFileBytes ?? DEFAULT_MAX_FILE_BYTES,
    o.maxDirBytes ?? DEFAULT_MAX_DIR_BYTES,
    o.retentionDays ?? DEFAULT_RETENTION_DAYS,
    o.activeGraceMs ?? DEFAULT_ACTIVE_GRACE_MS,
  ];
  if (!isPos(maxFile) || !isPos(maxDir) || !isNonNeg(retDays) || !isNonNeg(graceMs))
    throw new RangeError('Invalid cap or retention option; pass positive byte caps and non-negative retention values.');
  const id = { proc: o.proc, pid, run, ver: o.appVersion, buildHash, buildDirty };
  const env = { platform, fsPlatform, osInfo: { platform, arch, release } as LogOsInfo };
  const lim = { maxFile, maxDir, retDays, graceMs };
  const io = { now: o.now ?? (() => new Date()), fs: o.fsOps ?? DEFAULT_FS_OPS, timers: o.timerOps ?? DEFAULT_TIMER_OPS, sink: o.debugSink };
  return { dir, cfg: { id, env, lim, io } };
}
type LoggerConfig = ReturnType<typeof normalizeConfig>['cfg'];

/** RFC-0013 structured JSON Lines product log writer enforcing owner-only file creation, caps, retention, rollover, directory moves, and relay validation (REQ-LOG-001..041, REQ-SEC-020, 048, 500..527). */
export class ProductLogger {
  readonly #cfg: LoggerConfig;
  #s = {
    verbose: false,
    dir: '',
    handle: null as LoggerFsHandle | null,
    filePath: null as string | null,
    fileDate: null as string | null,
    fileBytes: 0,
    capped: false,
    closed: false,
  };
  #timer: LoggerTimerHandle | null = null;
  #throttles = new Map<string, ThrottleState>();
  #queue: Promise<unknown> = Promise.resolve();

  /** Constructs a `ProductLogger` without opening a log file until `open()` or the first write (REQ-LOG-010, REQ-LOG-017, REQ-LOG-018, REQ-SEC-020, REQ-CLI-112). @pre `options.proc` is in `WRITER_PROCESS_KINDS`, `options.target` is a valid absolute path for the host OS when using default `fsOps` or for `options.platform` when custom `fsOps` is injected, `appVersion` is SemVer `<= 64` chars, and `buildHash` is 64-hex SHA-256.
   * @post Initializes in-memory writer state, caps, retention parameters, and injectable clock without writing files, resolving and joining paths with host OS semantics for default `fsOps` and `options.platform` semantics for injected `fsOps` while recording `options.platform` in `log.opened` metadata. @undefinedBehaviour Throws `Error` or `RangeError` for non-writer process kinds or invalid options. */
  constructor(options: ProductLoggerOptions) {
    const { cfg, dir } = normalizeConfig(options);
    this.#cfg = cfg;
    this.#s.verbose = options.verbose === true;
    this.#s.dir = dir;
  }
  get currentFilePath(): string | null {
    return this.#s.filePath;
  }
  get currentDirectory(): string {
    return this.#s.dir;
  }
  get isCapped(): boolean {
    return this.#s.capped;
  }
  get runId(): string {
    return this.#cfg.id.run;
  }
  /** Returns whether in-memory verbose (`debug`) logging is enabled (REQ-LOG-008). @pre None.
   * @post Returns current in-memory verbose flag without reading disk. @undefinedBehaviour None. */
  isVerbose(): boolean {
    return this.#s.verbose;
  }
  /** Toggles in-memory verbose (`debug`) logging without writing any state file (REQ-LOG-008). @pre `enabled` is a boolean.
   * @post Updates only the in-memory verbose flag. @undefinedBehaviour None. */
  setVerbose(enabled: boolean): void {
    this.#s.verbose = Boolean(enabled);
  }
  #enqueue<T>(fn: () => Promise<T>): Promise<T> {
    const next = this.#queue.then(fn, fn);
    this.#queue = next.catch(() => undefined);
    return next;
  }
  #pathApi(): typeof path.posix {
    return this.#cfg.env.fsPlatform === 'win32' ? path.win32 : path.posix;
  }
  #record(event: LogEventName, attrs: Readonly<Record<string, unknown>>, d: Date, m?: RecordMeta): LogRecord {
    const { level } = LOG_EVENT_REGISTRY[event];
    const [proc, pid, run] = [m?.proc ?? this.#cfg.id.proc, m?.pid ?? this.#cfg.id.pid, m?.run ?? this.#cfg.id.run];
    const r: Record<string, unknown> = { v: 1, ts: formatUtcTimestamp(d), level, sev: LOG_SEVERITY[level], proc, pid, run };
    if (m?.job) r.job = m.job;
    r.event = event;
    if (Object.keys(attrs).length) r.attrs = attrs;
    return r as LogRecord;
  }
  async #append(record: LogRecord, flushFatal = false): Promise<void> {
    if (!this.#s.handle) throw new Error('Attempted write with no open log file; call open() before appending.');
    const line = `${JSON.stringify(record)}\n`;
    const bytes = UTF8.encode(line);
    await this.#s.handle.write(bytes);
    this.#s.fileBytes += bytes.byteLength;
    this.#cfg.io.sink?.(line);
    if (flushFatal) await this.#s.handle.sync().catch((e: unknown) => (errCode(e) === 'ERR_ACCESS_DENIED' ? undefined : Promise.reject(e)));
  }
  #clearTimer(): void {
    if (this.#timer !== null) {
      this.#cfg.io.timers.clearTimeout(this.#timer);
      this.#timer = null;
    }
  }
  #armMidnightTimer(todayDate: string, nowMs: number): void {
    this.#clearTimer();
    const dayMs = parseDateMs(todayDate);
    if (dayMs === null) return;
    const delay = Math.max(1, dayMs + MS_PER_DAY - nowMs);
    this.#timer = this.#cfg.io.timers.setTimeout(() => {
      void this.checkRollover();
    }, delay);
    this.#timer.unref?.();
  }
  async #flushAndClose(nowDate: Date, movedToDir?: string): Promise<void> {
    this.#clearTimer();
    await this.#flushThrottlesLocked(nowDate);
    if (movedToDir !== undefined && !this.#s.capped) await this.#append(this.#record('log.moved', { dir_sha256: hashPath(movedToDir) }, nowDate));
    const h = this.#s.handle;
    Object.assign(this.#s, { handle: null, filePath: null, fileDate: null, fileBytes: 0, capped: false });
    if (h) await h.close();
  }
  async #capFile(reason: 'file-cap' | 'dir-cap', bytes: number, nowDate: Date): Promise<void> {
    await this.#append(this.#record('log.capped', { reason, bytes }, nowDate));
    this.#s.capped = true;
  }
  async #pruneDirectory(dir: string, todayDate: string, nowMs: number, ownName: string): Promise<void> {
    const todayMs = parseDateMs(todayDate);
    if (todayMs === null) return;
    const { fs: fsOps } = this.#cfg.io;
    const { maxDir, retDays, graceMs } = this.#cfg.lim;
    const names = await fsOps.readdir(dir).catch((e: unknown) => (errCode(e) === 'ENOENT' ? ([] as string[]) : Promise.reject(e)));
    const kept: Array<{ name: string; parsed: ParsedLogFileName; size: number; mtimeMs: number }> = [];
    const pruned: Array<{ date: string; proc: WriterProcessKind; bytes: number; reason: 'age' | 'size' }> = [];
    for (const name of names) {
      const parsed = parseLogFileName(name);
      if (!parsed) continue;
      const fullPath = this.#pathApi().join(dir, name);
      const st = await fsOps.stat(fullPath).catch((e: unknown) => (errCode(e) === 'ENOENT' ? null : Promise.reject(e)));
      const fileMs = st?.isFile() ? parseDateMs(parsed.date) : null;
      if (!st || fileMs === null) continue;
      if (name !== ownName && Math.floor((todayMs - fileMs) / MS_PER_DAY) > retDays) {
        if (await unlinkIfPresent(fsOps, fullPath)) pruned.push({ date: parsed.date, proc: parsed.proc, bytes: st.size, reason: 'age' });
        continue;
      }
      kept.push({ name, parsed, size: name === ownName ? Math.max(st.size, this.#s.fileBytes) : st.size, mtimeMs: st.mtimeMs });
    }
    let totalBytes = kept.reduce((sum, e) => sum + e.size, 0);
    if (totalBytes > maxDir) {
      const candidates = kept
        .filter((e) => e.name !== ownName && e.parsed.date !== todayDate && nowMs - e.mtimeMs >= graceMs)
        .sort((x, y) => (x.parsed.date !== y.parsed.date ? (x.parsed.date < y.parsed.date ? -1 : 1) : x.name < y.name ? -1 : x.name > y.name ? 1 : 0));
      for (const c of candidates) {
        if (totalBytes <= maxDir) break;
        const deleted = await unlinkIfPresent(fsOps, this.#pathApi().join(dir, c.name));
        totalBytes -= c.size;
        if (deleted) pruned.push({ date: c.parsed.date, proc: c.parsed.proc, bytes: c.size, reason: 'size' });
      }
    }
    const nowDate = new Date(nowMs);
    for (const p of pruned) await this.#append(this.#record('log.pruned', p, nowDate));
    if (totalBytes > maxDir) await this.#capFile('dir-cap', totalBytes, nowDate);
  }
  async #openLocked(): Promise<string> {
    if (this.#s.closed) throw new Error('ProductLogger is closed; create a new logger instance before opening.');
    const nowDate = this.#cfg.io.now();
    const todayDate = formatUtcTimestamp(nowDate).slice(0, 10);
    if (this.#s.handle && this.#s.filePath && this.#s.fileDate === todayDate) return this.#s.filePath;
    if (this.#s.handle) await this.#flushAndClose(nowDate);
    await this.#cfg.io.fs.mkdir(this.#s.dir, { recursive: true, mode: 0o700 });
    let [handle, filePath]: [LoggerFsHandle | null, string] = [null, ''];
    for (let i = 1; i <= MAX_COLLISION_ATTEMPTS; i += 1) {
      filePath = this.#pathApi().join(this.#s.dir, formatLogFileName(todayDate, this.#cfg.id.proc, this.#cfg.id.pid, i === 1 ? undefined : i));
      try {
        handle = await this.#cfg.io.fs.open(filePath, 'wx', 0o600);
        break;
      } catch (err) {
        if (errCode(err) !== 'EEXIST') throw err;
      }
    }
    if (!handle) throw new Error(`Could not create exclusive log file after ${MAX_COLLISION_ATTEMPTS} attempts; clean stale log collisions.`);
    Object.assign(this.#s, { handle, filePath, fileDate: todayDate, fileBytes: 0, capped: false });
    this.#armMidnightTimer(todayDate, nowDate.getTime());
    const { id, env } = this.#cfg;
    const openAttrs = { version: id.ver, build_hash: id.buildHash, ...(id.buildDirty ? { dirty: true } : {}), os: env.osInfo, proc: id.proc };
    await this.#append(this.#record('log.opened', openAttrs, nowDate));
    await this.#pruneDirectory(this.#s.dir, todayDate, nowDate.getTime(), this.#pathApi().basename(filePath));
    return filePath;
  }
  async #writeValidatedLocked(event: LogEventName, attrs: Readonly<Record<string, unknown>>, m?: RecordMeta): Promise<LogWriteResult> {
    if (this.#s.closed) return { written: false, reason: 'closed' };
    const { level } = LOG_EVENT_REGISTRY[event];
    if (level === 'debug' && !this.#s.verbose) return { written: false, reason: 'filtered-debug' };
    await this.#openLocked();
    const nowDate = this.#cfg.io.now();
    const record = this.#record(event, attrs, nowDate, m);
    if (level === 'fatal') {
      await this.#append(record, true);
      return { written: true, record };
    }
    if (this.#s.capped) return { written: false, reason: 'capped' };
    if (this.#s.fileBytes + UTF8.encode(`${JSON.stringify(record)}\n`).byteLength > this.#cfg.lim.maxFile) {
      await this.#capFile('file-cap', this.#s.fileBytes, nowDate);
      return { written: false, reason: 'capped' };
    }
    await this.#append(record);
    if (this.#s.fileBytes >= this.#cfg.lim.maxFile) await this.#capFile('file-cap', this.#s.fileBytes, nowDate);
    return { written: true, record };
  }
  async #flushThrottlesLocked(nowDate: Date, onlyBeforeSec?: number): Promise<void> {
    if (this.#s.closed || !this.#s.handle) return;
    for (const [key, st] of this.#throttles) {
      if (onlyBeforeSec !== undefined && st.second >= onlyBeforeSec) continue;
      if (st.dropped > 0) {
        const dropped = st.dropped;
        st.dropped = 0;
        if (!this.#s.capped) {
          await this.#append(this.#record('log.relay-throttled', { sender_proc: st.proc, dropped }, nowDate));
          if (this.#s.fileBytes >= this.#cfg.lim.maxFile) await this.#capFile('file-cap', this.#s.fileBytes, nowDate);
        }
      }
      if (onlyBeforeSec !== undefined) this.#throttles.delete(key);
    }
  }
  /** Opens the writer's exclusive log file in the active `logs/` directory, writes `log.opened`, arms the UTC-midnight timer, prunes expired/over-cap logs, and enforces the directory cap (REQ-LOG-015..018, 022..025, 034, 035, 037, 040, 041, REQ-SEC-500, 501). @pre Writer is not closed.
   * @post Ensures `logs/` (`0o700`), exclusively creates `viewsesh-<date>-<proc>-<pid>[-<n>].jsonl` (`0o600`), writes `log.opened`, prunes with `log.pruned`, and caps if still over dir cap. @undefinedBehaviour Rejects with `Error` if closed or filesystem creation fails. */
  open(): Promise<string> {
    return this.#enqueue(() => this.#openLocked());
  }
  /** Writes one schema-validated structured log record to the active log file (REQ-LOG-001..008, 020, 021, 028, 034, 038). @pre `event` is registered in `LOG_EVENT_REGISTRY`, `attrs` matches its schema, and optional `job` is 32 lowercase hex chars.
   * @post Handles UTC date rollover, debug filtering, 16 MiB cap (`log.capped`), and `fatal` flushing (`REQ-LOG-028`), writing one BOM-free UTF-8 JSON line ending in `\n`. @undefinedBehaviour Rejects with `Error` on validation failures or non-`ERR_ACCESS_DENIED` fatal flush errors. */
  log(event: LogEventName, attrs?: Readonly<Record<string, unknown>>, options?: { readonly job?: string }): Promise<LogWriteResult> {
    return this.#enqueue(async () => {
      const validated = validateLogAttrs(event, attrs);
      if (options?.job !== undefined && !HEX32_RE.test(options.job)) throw new RangeError('Invalid job ID; pass 32 lowercase hex characters.');
      const { proc, pid, run } = this.#cfg.id;
      return this.#writeValidatedLocked(event, validated, options?.job !== undefined ? { proc, pid, run, job: options.job } : undefined);
    });
  }
  /** Validates, rate-limits, stamps, and writes a relayed record from a non-writer child process (REQ-LOG-012..014, 033, 039). @pre `channel.proc` is a valid `ProcessKind` and `channel.pid` is a positive safe integer.
   * @post Stamps `proc`/`pid` from `channel`, keeps valid `run`, enforces 4 KiB cap, sender allow-list, schema validation, and 100/s rate limit, logging `log.relay-rejected` or `log.relay-throttled`. @undefinedBehaviour Rejects with `Error` if `channel` is malformed; malformed payloads drop safely with `log.relay-rejected`. */
  relay(channel: RelayChannel, rawRecord: unknown): Promise<LogWriteResult> {
    return this.#enqueue(async () => {
      if (!ALL_PROC_SET.has(channel.proc) || !isPos(channel.pid)) throw new Error('Invalid relay channel; pass a valid ProcessKind and positive PID.');
      if (this.#s.closed) return { written: false, reason: 'closed' };
      await this.#openLocked();
      const nowDate = this.#cfg.io.now();
      const sec = Math.floor(nowDate.getTime() / 1000);
      await this.#flushThrottlesLocked(nowDate, sec);
      const key = `${channel.proc}:${channel.pid}`;
      let st = this.#throttles.get(key);
      if (!st || st.second !== sec) {
        st = { second: sec, count: 0, dropped: 0, proc: channel.proc };
        this.#throttles.set(key, st);
      }
      if (st.count >= MAX_RELAY_RECORDS_PER_SECOND) {
        st.dropped += 1;
        return { written: false, reason: 'throttled' };
      }
      st.count += 1;
      const res = parseRelayPayload(channel, rawRecord);
      if (!res.ok) {
        await this.#writeValidatedLocked('log.relay-rejected', { sender_proc: channel.proc, reason: res.reason });
        return { written: false, reason: 'rejected' };
      }
      return this.#writeValidatedLocked(res.event, res.attrs, { proc: channel.proc, pid: channel.pid, run: res.run, ...(res.job ? { job: res.job } : {}) });
    });
  }
  /** Moves logging to a new library or state `logs/` target (REQ-LOG-017, REQ-LOG-018, REQ-LOG-019, REQ-LOG-035, REQ-SEC-020). @pre `target` is a valid `LogTarget` for the host OS (default `fsOps`) or `options.platform` (injected `fsOps`), and the logger is not closed.
   * @post Writes `log.moved` with `hashPath(newDir)` unless capped, closes the old file, switches to `<target>/logs` using host OS path semantics for default `fsOps` or `options.platform` for injected `fsOps`, and opens a new file starting with `log.opened` and dir-cap check. @undefinedBehaviour Rejects with `Error` when `target` is invalid or the logger is closed. */
  setTarget(target: LogTarget): Promise<string> {
    return this.#enqueue(async () => {
      if (this.#s.closed) throw new Error('ProductLogger is closed; create a new logger instance before changing target.');
      const nextDir = resolveLogDirectory(target, this.#cfg.env.fsPlatform);
      const todayDate = formatUtcTimestamp(this.#cfg.io.now()).slice(0, 10);
      if (nextDir === this.#s.dir && this.#s.handle && this.#s.filePath && this.#s.fileDate === todayDate) return this.#s.filePath;
      if (this.#s.handle) await this.#flushAndClose(this.#cfg.io.now(), nextDir);
      this.#s.dir = nextDir;
      return this.#openLocked();
    });
  }
  /** Closes the active log file if the UTC calendar date has advanced (REQ-LOG-034). @pre None.
   * @post Closes the active file without opening a new file when current UTC date differs from the open file's date; returns `true` iff closed. @undefinedBehaviour None. */
  checkRollover(): Promise<boolean> {
    return this.#enqueue(async () => {
      if (this.#s.closed || !this.#s.handle || !this.#s.fileDate) return false;
      const nowDate = this.#cfg.io.now();
      if (formatUtcTimestamp(nowDate).slice(0, 10) === this.#s.fileDate) return false;
      await this.#flushAndClose(nowDate);
      return true;
    });
  }
  /** Flushes pending writes and emits any buffered `log.relay-throttled` summaries (REQ-LOG-039). @pre None.
   * @post Ensures all queued writes and pending throttle summaries are written to the active file. @undefinedBehaviour None. */
  flush(): Promise<void> {
    return this.#enqueue(() => this.#flushThrottlesLocked(this.#cfg.io.now()));
  }
  /** Flushes pending throttle summaries, clears the rollover timer, and closes the active file handle (REQ-LOG-034, REQ-LOG-039). @pre None.
   * @post Closes the open file handle idempotently and marks the logger closed so later writes return `{ written: false, reason: 'closed' }`. @undefinedBehaviour None. */
  close(): Promise<void> {
    return this.#enqueue(async () => {
      if (this.#s.closed) return;
      await this.#flushAndClose(this.#cfg.io.now());
      this.#s.closed = true;
    });
  }
}
/** Creates a `ProductLogger` instance for a permitted writer process kind (REQ-LOG-010). @pre `options` satisfies `ProductLogger` constructor pre-conditions.
 * @post Returns a new `ProductLogger` configured with `options`. @undefinedBehaviour Propagates `ProductLogger` constructor validation errors. */
export function createProductLogger(options: ProductLoggerOptions): ProductLogger {
  return new ProductLogger(options);
}
