import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { antigravityAdapter } from '../adapters/antigravity.ts';
import { claudeCodeAdapter, parseJsonObjectBounded, scanSecrets } from '../adapters/claude-code.ts';
import { codexAdapter } from '../adapters/codex.ts';
import { cursorCliAdapter } from '../adapters/cursor-cli.ts';
import { capSourceValue, hashBytes, hashCanonicalJson, SHA256_HEX_RE, splitLines } from '../provenance/hash.ts';
import type * as S from '../store/index.ts';
import { parseForeignSqliteInWorkerSync, type SqliteSourceSetBytes, type SqliteWorkerOptions, type SqliteWorkerSuccess } from './sqlite-worker.ts';

type Ro<T> = Readonly<T>;
type SN = string | null;
type NN = number | null;
type BN = bigint | null;
type RecU = Ro<Record<string, unknown>>;
type RecN = Ro<Record<string, number>>;
type DMap = Ro<Record<string, string | number>>;
type EntryType = 'file' | 'dir' | 'symlink' | 'other';
type LinkMethod = 'id' | 'sidecar-id' | 'path-id' | 'position';
export type ClaimKind = 'transcript-candidate' | 'source-set' | 'preserved-file' | 'sidecar' | 'excluded-credential' | 'unclaimed';
export type SearchRole = 'text' | 'tool' | 'harness' | 'none';
export type RenderRole = 'message-text' | 'tool-name' | 'tool-arguments' | 'command-line' | 'tool-result' | 'command-output' | 'other';
export type ClaimDecision = Ro<{ kind: ClaimKind; adapter: SN; rule: string; outcome: string }>;
export type ParseLimits = Ro<{ parseBytes: number; jsonValues: number; nesting: number }>;
type CatA = Ro<{ path: string; type: string; searchRole: SearchRole; renderRole: RenderRole }>;
export type FieldCatalogEntry = CatA & Ro<{ tabWidth: number; key?: boolean; personal?: boolean }>;
export type ParseObservation = Ro<{ kind: 'parse-limit' | 'duplicate-key' | 'no-identity' | 'preserved' | 'same-id'; lineNo?: number; detail: DMap }>;
export type DerivedLink = Ro<{ kind: string; method: LinkMethod; from: string; to: string; resolved: boolean; sidecarSha256?: string }>;
export type SecretScanReport = Ro<{ patternListVersion: string; counts: RecN; total: number }>;
export type RouteJsonlResult = Ro<{ adapter: SN; matchedLine: NN; linesTested: number }>;
export type SafeReadResult = Ro<{ ok: boolean; bytes?: Uint8Array; reason?: string }>;
export type WalkOptions = Ro<{ libraryDir?: string; maxDepth?: number; fsOps?: AcquisitionFsOps }>;
export type VersionRelationSummary = Ro<{ transcriptIdentity: string; a: string; b: string; kind: 'extends' | 'divergent'; firstDiff: NN | string }>;
export type IngestFileSecretSummary = Ro<{ relPath: string; fileSha256: string; patternListVersion: string; counts: RecN; total: number }>;
type PR1 = Ro<{ lineNo: number; byteOffset: number; recordSha256: string; kind: string; role: 'user' | 'assistant' | 'tool' | 'system' | 'harness' | 'none' }>;
type PR2 = Ro<{ naturalKey: SN; tsRaw: SN; tsUtc: SN; tsPrecision: S.TimestampPrecision; tsZoneSource: S.ZoneSource; tsSource: S.TimeSource }>;
type PR3 = Ro<{ harnessVersion: SN; sessionId: SN; agentId: SN; isSidechain: boolean; parentUuid: SN; logicalParentUuid: SN; messageId: SN }>;
type PR4 = Ro<{ requestId: SN; requestRef: SN; model: SN; usage: RecU | null; rawNumbers: Ro<Record<string, string>>; data: RecU | null }>;
type PR5 = Ro<{ toolCalls: readonly Ro<{ id: string; name: string }>[]; toolResults: readonly Ro<{ toolUseId: string; isError: boolean }>[] }>;
type PR6 = Ro<{
  uninterpreted: readonly (readonly [string, string])[];
  uninterpretedPaths: readonly string[];
  locatorKind?: S.LocatorKind;
  locator?: Ro<Record<string, string | number>>;
}>;
export type ParsedRecord = PR1 & PR2 & PR3 & PR4 & PR5 & PR6;
type PT1 = Ro<{ adapter: string; adapterVersion: string; harness: string; identity: SN; sessionNativeId: SN; mixedSessionIds: boolean; damaged: boolean }>;
type PT2 = Ro<{ records: readonly ParsedRecord[]; observations: readonly ParseObservation[]; links: readonly DerivedLink[] }>;
export type ParsedTranscriptResult = PT1 & PT2 & Ro<{ timestampInversions: readonly number[]; secrets: SecretScanReport }>;
type IA1 = Ro<{ name: string; version: string; harness: string; retention: string; claimRules: readonly string[]; credentialNames: readonly string[] }>;
type IA2 = Ro<{ nativeHashes: readonly string[]; catalog: readonly FieldCatalogEntry[] }> & {
  matchJsonlLine?(obj: RecU): boolean;
  parseSqliteDump?(dump: SqliteWorkerSuccess, limits?: ParseLimits): ParsedTranscriptResult;
};
export type IngestAdapter = IA1 & IA2 & { parseBytes(bytes: Uint8Array, limits?: ParseLimits, relPath?: string): ParsedTranscriptResult };
type WE1 = Ro<{ relPath: string; absPath: string; type: EntryType; linkTarget: SN; linkCount: number; size: BN; mtimeNs: BN }>;
export type WalkedEntry = WE1 & Ro<{ mode: NN; uid: NN; ino: BN; dev: BN; outsideRoot: boolean; skipReason: SN; claim: ClaimDecision | null }>;
type FS1 = { readdirSync(p: string): string[]; readlinkSync(p: string): string; openSync(p: string, flags: number): number; closeSync(fd: number): void };
type FS2 = { lstatSync(p: string): fs.BigIntStats; fstatSync(fd: number): fs.BigIntStats };
export type AcquisitionFsOps = FS1 & FS2 & { readSync(fd: number, buf: Uint8Array, offset: number, length: number, position: NN): number };
type IO1 = Ro<{ relPath: string; type: EntryType; outcome: string; rule: SN; reason: SN; fileSha256: SN; fileId: BN }>;
export type IngestOccurrence = IO1 & Ro<{ adapter: SN; adapterVersion: SN; linkTarget: SN; linkCount: number }>;
type Opt1 = Ro<{ adapters?: readonly IngestAdapter[]; context: S.CustodyRuntimeContext; custodian?: string; credentialOptIn?: boolean; libraryDir?: string }>;
type Opt2 = { maxDepth?: number; entryCap?: number; limits?: ParseLimits; fsOps?: AcquisitionFsOps };
export type IngestOptions = Opt1 & Ro<Opt2 & { sqliteWorker?: SqliteWorkerOptions | ((relPath: string) => SqliteWorkerOptions | undefined) }>;
type IR1 = Ro<{ acquisitionStarted: S.CustodyEntryRow; acquisitionCompleted: S.CustodyEntryRow; occurrences: readonly IngestOccurrence[] }>;
type IR2 = Ro<{ files: readonly S.StoreSourceFileResult[]; versions: readonly S.VersionRow[]; records: readonly S.RecordRow[] }>;
type IR3 = Ro<{ observations: readonly (ParseObservation & Ro<{ fileSha256?: string }>)[]; relations: readonly VersionRelationSummary[] }>;
export type IngestResult = IR1 &
  IR2 &
  IR3 &
  Ro<{ acquisitionId?: bigint; links: readonly DerivedLink[]; secretReport: readonly IngestFileSecretSummary[]; entryCapExceeded: boolean }>;

const words = (s: string): Set<string> => new Set(s.split(' '));
/** Default record-level hostile-input parse limits (RFC-0002 REQ-SEC-055, REQ-PRV-074; RFC-0003 REQ-ING-022).
 * @pre None; immutable default configuration object.
 * @post Provides default limits of 4 MiB per line/value, 1,000,000 JSON values, and 256 nesting levels.
 * @undefinedBehaviour None. */
export const DEFAULT_PARSE_LIMITS: ParseLimits = { parseBytes: 4 * 1024 * 1024, jsonValues: 1_000_000, nesting: 256 };
/** Catalogued Codex `RolloutItem` record `type` names recognized by the JSON Lines router (RFC-0003 REQ-ING-004).
 * @pre None; immutable set of Codex rollout types.
 * @post Contains all 13 catalogued Codex `RolloutItem` type identifiers used to match Codex JSONL lines.
 * @undefinedBehaviour None. */
export const CODEX_ROLLOUT_TYPES: ReadonlySet<string> = words(
  'session_meta dynamic_tools_updated response_item inter_agent_communication inter_agent_communication_metadata compacted turn_context token_usage_record world_state security_risk_score retained_context event_msg realtime_item',
);
/** Maximum number of leading lines tested by the JSON Lines router before returning no match (RFC-0003 REQ-ING-004, REQ-ING-022).
 * @pre None; constant window bound.
 * @post Equals 64 per RFC-0003 REQ-ING-004.
 * @undefinedBehaviour None. */
export const JSONL_ROUTER_WINDOW = 64;
const CC_SIG_TYPES = words(
  'assistant user attachment api-request-blob api-request progress queue-operation system file-history-snapshot last-prompt mode permission-mode ai-title atis-latch pr-link session-owner api-request-shape agent-name frame-link file-history-delta artifact-autoreact-ledger tools-used data-flow-records cost-state artifact-comment-monitor api-request-route custom-title data-flow-incomplete continued-in derived-from',
);
const CRED_EXACT = words(
  'state.vscdb auth.json credentials.json secrets.json id_rsa id_dsa id_ecdsa id_ed25519 oauth_creds.json mcp-oauth-tokens.json a2a-oauth-tokens.json unified-install-secret',
);
const STORE_DB_NAMES = words('store.db store.db-wal store.db-shm store.db-journal');
const SESSION_SQLITE_NAMES = words('session.sqlite session.sqlite-wal session.sqlite-shm session.sqlite-journal');
/** Rule and occurrence reason for macOS folder metadata (`.DS_Store`) and AppleDouble (`._*`) files, which ingest never claims or opens (RFC-0003 REQ-ING-039, REQ-ING-040; D65ce-036, D65ce-037). */
const OS_METADATA_RULE = 'os-metadata';
const isOsMetadata = (base: string): boolean => base === '.DS_Store' || base.startsWith('._');
const UTF8_FATAL = new TextDecoder('utf-8', { fatal: true });
const cmpByte = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const fsA: FS1 = { readdirSync: (p) => fs.readdirSync(p), readlinkSync: fs.readlinkSync, openSync: fs.openSync, closeSync: fs.closeSync };
const fsB: FS2 = { lstatSync: (p) => fs.lstatSync(p, { bigint: true }), fstatSync: (fd) => fs.fstatSync(fd, { bigint: true }) };
const DEFAULT_FS: AcquisitionFsOps = { ...fsA, ...fsB, readSync: fs.readSync };
const normSegs = (p: string): string[] => p.split(/[\\/]/).filter((x) => x !== '' && x !== '.');
const isDbMember = (b: string): boolean => b.endsWith('.db') || b.endsWith('.db-wal') || b.endsWith('.db-shm') || b.endsWith('.db-journal');
const capStr = (v: SN): SN => (v !== null && Buffer.byteLength(v, 'utf8') >= 64 ? capSourceValue(v) : v);
const capNk = (v: string): string => (Buffer.byteLength(v, 'utf8') === 64 && SHA256_HEX_RE.test(v) ? v : capSourceValue(v));
const hexStr = (s: string): string => Buffer.from(s, 'utf8').toString('hex');
const dec = (kind: ClaimKind, adapter: SN, rule: string, outcome: string): ClaimDecision => ({ kind, adapter, rule, outcome });
const hasKeys = (o: RecU, ...ks: string[]): boolean => ks.every((k) => Object.hasOwn(o, k));
const inRoot = (t: string, r: string, d = path.relative(r, t)): boolean => d === '' || (d !== '..' && !d.startsWith(`..${path.sep}`) && !path.isAbsolute(d));
const errCode = (e: unknown): string | undefined => (e as NodeJS.ErrnoException | null)?.code;
const errMsg = (e: unknown, m = e instanceof Error ? e.message : String(e), c = errCode(e)): string => (c && !m.includes(c) ? `${c}: ${m}` : m);
const logCust = (s: S.LibraryStore, event: string, o: IngestOptions, inputs: unknown, outputs: unknown): S.CustodyEntryRow =>
  s.appendCustodyEntry({ event, context: o.context, inputs, outputs });
function tryRes<T>(fn: () => T): [T, null] | [null, string] {
  try {
    return [fn(), null];
  } catch (e) {
    return [null, errMsg(e)];
  }
}
const tryOr = <T>(fn: () => T, fb: T): T => tryRes(fn)[0] ?? fb;

function matchCredential(base: string, relSegs: string[], absSegs: string[]): SN {
  const [lb, bare] = [base.toLowerCase(), base.startsWith('.') ? base.slice(1).toLowerCase() : base.toLowerCase()];
  const pfx = (p: string): boolean => lb.startsWith(p) || bare.startsWith(p);
  if (CRED_EXACT.has(bare)) return bare;
  if (lb === '.env' || bare === '.env' || pfx('.env.')) return pfx('.env.') ? '.env.*' : '.env';
  if (pfx('state.vscdb.') || pfx('state.vscdb-')) return pfx('state.vscdb.') ? 'state.vscdb.*' : 'state.vscdb-*';
  if (lb.endsWith('.pem')) return '*.pem';
  return [absSegs, relSegs].some((a) => a.slice(-3).join('/').toLowerCase() === '.gemini/config/config.json') ? '.gemini/config/config.json' : null;
}

/** Classifies a directory entry purely from its relative path, absolute path, and sibling filenames without opening the file (RFC-0003 REQ-ING-003, REQ-ING-015, REQ-ING-039, REQ-SEC-101, REQ-SEC-106, REQ-SEC-107; RFC-0002 REQ-PRV-011, REQ-PRV-054).
 * @pre `relPath` is the POSIX-style path relative to the chosen root; `absPath` is the entry's full path; optional `siblings` lists filenames in the same directory.
 * @post Returns a deterministic `ClaimDecision` applying RFC-0003 precedence (macOS metadata names, credential list, sidecars, preserved files, then remaining rows in table order) without performing any I/O; a `.DS_Store` or `._*` name is unclaimed with rule `os-metadata` and outcome `skipped`.
 * @undefinedBehaviour None; empty or unrecognized paths return an unclaimed decision. */
export function classifyPath(relPath: string, absPath: string, siblings?: ReadonlySet<string>): ClaimDecision {
  const [s, absSegs] = [normSegs(relPath), normSegs(absPath)];
  const segs = s.length >= 2 ? s : absSegs;
  const [n, base] = [segs.length, segs[segs.length - 1] ?? ''];
  if (isOsMetadata(base)) return dec('unclaimed', null, OS_METADATA_RULE, 'skipped');
  const [p1, p2, p3, p4, p5] = [segs[n - 2], segs[n - 3], segs[n - 4], segs[n - 5], segs[n - 6]];
  const cred = matchCredential(base, s, absSegs);
  if (cred) return dec('excluded-credential', null, cred, 'excluded (credential list)');
  const [cc, cu, ag, sg] = ['claude-code', 'cursor-cli', 'antigravity', p2 === '.system_generated'];
  const mk = (k: ClaimKind, ad: string, r: string): ClaimDecision => dec(k, ad, r, `${k.replace('-', ' ')} (${ad})`);
  const sc = (ad: string, r: string): ClaimDecision => mk('sidecar', ad, r);
  const tc = (r: string): ClaimDecision => dec('transcript-candidate', null, r, 'transcript candidate (JSON Lines router)');
  if (base === 'journal.jsonl' && p2 === 'workflows' && p3 === 'subagents') return sc(cc, '**/subagents/workflows/*/journal.jsonl');
  if (base.endsWith('.meta.json') && segs.slice(0, -1).includes('subagents')) return sc(cc, '**/subagents/**/*.meta.json');
  if (base.endsWith('.txt') && p1 === 'tool-results') return sc(cc, '**/tool-results/*.txt');
  if ((base === 'meta.json' || base === 'prompt_history.json') && siblings?.has('store.db')) return sc(cu, `${base} beside a store.db`);
  if ((base === 'meta.json' || base === 'usage.json') && siblings?.has('session.sqlite')) return sc(cu, `${base} beside a session.sqlite`);
  if (p4 === 'brain' && sg && p1 === 'messages' && base.endsWith('.json')) return sc(ag, '**/brain/*/.system_generated/messages/*.json');
  if (p5 === 'brain' && p3 === '.system_generated' && p2 === 'steps' && base === 'output.txt') return sc(ag, '**/brain/*/.system_generated/steps/*/output.txt');
  if (p4 === 'brain' && sg && p1 === 'tasks' && base.endsWith('.log')) return sc(ag, '**/brain/*/.system_generated/tasks/*.log');
  if (p2 === 'brain' && base.endsWith('.md.metadata.json')) return sc(ag, '**/brain/*/*.md.metadata.json');
  if (p2 === 'brain' && (base.includes('.md.resolved') || base.endsWith('.md'))) return sc(ag, `**/brain/*/*.md${base.endsWith('.md') ? '' : '.resolved*'}`);
  if (p1 === 'annotations' && base.endsWith('.pbtxt')) return sc(ag, '**/annotations/*.pbtxt');
  if ((p1 === 'conversations' || p1 === 'implicit') && base.endsWith('.pb')) return mk('preserved-file', ag, `**/${p1}/*.pb`);
  if (base.startsWith('rollout-') && base.endsWith('.jsonl.zst')) return mk('preserved-file', 'codex', '**/rollout-*.jsonl.zst');
  if (base.endsWith('.jsonl')) return tc('**/*.jsonl');
  if (p4 === 'brain' && sg && p1 === 'logs' && base === 'overview.txt') return tc('**/brain/*/.system_generated/logs/overview.txt');
  if (STORE_DB_NAMES.has(base) || SESSION_SQLITE_NAMES.has(base)) return mk('source-set', cu, base.startsWith('store') ? '**/store.db' : '**/session.sqlite');
  if ((p1 === 'conversations' || p1 === 'conversations_precompact') && isDbMember(base)) return mk('source-set', ag, `**/${p1}/*.db`);
  return dec('unclaimed', null, 'none', 'not claimed');
}

/** Routes raw JSON Lines bytes to an adapter by testing at most the first 64 lines in signature table order while enforcing parseBytes, nesting, and jsonValues limits (RFC-0003 REQ-ING-004, REQ-ING-022, REQ-ING-023; RFC-0002 REQ-SEC-055).
 * @pre `bytes` holds unmodified file bytes; optional `options.limits` supplies parse bounds (`DEFAULT_PARSE_LIMITS` by default).
 * @post Inspects at most `JSONL_ROUTER_WINDOW` leading lines in order without hashing the full file, skipping lines over `parseBytes`, `nesting`, or `jsonValues`, and returns the first matching adapter or `adapter: null`.
 * @undefinedBehaviour None; invalid UTF-8, malformed JSON, over-limit lines, or empty buffers never throw and yield `adapter: null`. */
export function routeJsonlBytes(bytes: Uint8Array, options?: Ro<{ limits?: ParseLimits; adapters?: readonly IngestAdapter[] }>): RouteJsonlResult {
  const limits = options?.limits ?? DEFAULT_PARSE_LIMITS;
  let [pos, tested] = [bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf ? 3 : 0, 0];
  while (pos < bytes.length && tested < JSONL_ROUTER_WINDOW) {
    const start = pos;
    while (pos < bytes.length && bytes[pos] !== 0x0a) pos += 1;
    const end = pos > start && bytes[pos - 1] === 0x0d ? pos - 1 : pos;
    if (pos < bytes.length) pos += 1;
    tested += 1;
    if (end - start > limits.parseBytes) continue;
    const text = tryOr<SN>(() => UTF8_FATAL.decode(bytes.subarray(start, end)), null);
    const parsed = text !== null ? parseJsonObjectBounded(text, start, limits) : null;
    if (!parsed?.ok) continue;
    const [o, hit] = [parsed.value, (adapter: string): RouteJsonlResult => ({ adapter, matchedLine: tested, linesTested: tested })];
    if (hasKeys(o, 'timestamp', 'payload') && typeof o.type === 'string' && CODEX_ROLLOUT_TYPES.has(o.type)) return hit('codex');
    if (hasKeys(o, 'step_index', 'source', 'type', 'status', 'created_at')) return hit('antigravity');
    if (Object.keys(o).length === 2 && hasKeys(o, 'role', 'message')) return hit('cursor-cli');
    if (typeof o.type === 'string' && CC_SIG_TYPES.has(o.type)) return hit('claude-code');
    for (const a of options?.adapters ?? []) if (a.matchJsonlLine?.(o)) return hit(a.name);
  }
  return { adapter: null, matchedLine: null, linesTested: tested };
}

function buildWalkedEntry(relPath: string, absPath: string, absRoot: string, ops: AcquisitionFsOps, siblings?: ReadonlySet<string>): WalkedEntry {
  const e1 = { linkTarget: null as SN, linkCount: 0, size: null as BN, mtimeNs: null as BN, mode: null as NN, uid: null as NN };
  const e2 = { ino: null as BN, dev: null as BN, outsideRoot: false, claim: null as ClaimDecision | null };
  const [st, stErr] = tryRes(() => ops.lstatSync(absPath));
  if (!st) return { relPath, absPath, type: 'other', ...e1, ...e2, skipReason: stErr };
  const b1 = { relPath, absPath, linkCount: Number(st.nlink), size: st.size, mtimeNs: st.mtimeNs, mode: Number(st.mode), uid: Number(st.uid) };
  const b2 = { ino: st.ino, dev: st.dev };
  const mk = (type: EntryType, skipReason: SN, claim: ClaimDecision | null, linkTarget: SN = null, outsideRoot = false): WalkedEntry => {
    return { ...b1, ...b2, type, linkTarget, outsideRoot, skipReason, claim };
  };
  if (st.isSymbolicLink()) {
    const lt = tryOr<SN>(() => ops.readlinkSync(absPath), null);
    const out = lt !== null && !inRoot(path.resolve(path.dirname(absPath), lt), absRoot);
    return mk('symlink', out ? 'outside root, not followed' : 'symlink, not followed', null, lt, out);
  }
  if (st.isFile() || st.isDirectory()) return mk(st.isFile() ? 'file' : 'dir', null, st.isFile() ? classifyPath(relPath, absPath, siblings) : null);
  const k = (st.isFIFO() && 'fifo') || (st.isSocket() && 'socket') || (st.isBlockDevice() && 'block device') || (st.isCharacterDevice() && 'character device');
  return mk('other', `${k || 'non-regular entry'}, skipped`, null);
}

/** Deterministically walks a source tree without following symlinks, skipping the library directory and non-regular entries, and stopping at depth 64 (RFC-0002 REQ-PRV-001, REQ-SEC-050..053, REQ-SEC-069..071, REQ-SEC-076; RFC-0003 REQ-ING-002).
 * @pre `rootDir` names a readable directory; optional `options.maxDepth` defaults to 64 and `options.fsOps` defaults to `node:fs`.
 * @post Returns `WalkedEntry[]` in deterministic byte-sorted order leaving the source tree unchanged, never following symlinks, never descending into `options.libraryDir` or past `maxDepth`, and never opening files.
 * @undefinedBehaviour Records unreadable directories or unsupported entry types with `skipReason` instead of mutating the source tree. */
export function walkSourceTree(rootDir: string, options?: WalkOptions): WalkedEntry[] {
  const [ops, maxDepth, absRoot] = [options?.fsOps ?? DEFAULT_FS, options?.maxDepth ?? 64, path.resolve(rootDir)];
  const [absLib, out] = [options?.libraryDir ? path.resolve(options.libraryDir) : null, [] as WalkedEntry[]];
  const readDir = (d: string) => tryRes(() => [...ops.readdirSync(d)].sort(cmpByte));
  const [rootNames] = readDir(absRoot);
  if (!rootNames) return out;
  const stack = [{ dirAbs: absRoot, dirRel: '', depth: 0, names: rootNames, idx: 0, siblings: new Set(rootNames) }];
  while (stack.length > 0) {
    const top = stack[stack.length - 1];
    const name = top.names[top.idx++];
    if (name === undefined) {
      stack.pop();
    } else {
      const [entryAbs, entryRel] = [path.join(top.dirAbs, name), top.dirRel ? `${top.dirRel}/${name}` : name];
      if (absLib && inRoot(entryAbs, absLib)) continue;
      const entry = buildWalkedEntry(entryRel, entryAbs, absRoot, ops, top.siblings);
      if (entry.type === 'dir' && top.depth + 1 < maxDepth) {
        const [sub, err] = readDir(entryAbs);
        out.push(sub ? entry : { ...entry, skipReason: err });
        if (sub) stack.push({ dirAbs: entryAbs, dirRel: entryRel, depth: top.depth + 1, names: sub, idx: 0, siblings: new Set(sub) });
      } else out.push(entry);
    }
  }
  return out;
}

/** Opens and reads a regular file without following links or blocking, verifying open-handle `(dev, ino)` identity against `expected` to detect TOCTOU swaps (RFC-0002 REQ-SEC-063, REQ-SEC-072, REQ-SEC-073, REQ-SEC-054).
 * @pre `absPath` is the target file path; `expected` holds `dev`, `ino`, and `size` captured by `lstatSync`; optional `fsOps` overrides `node:fs`.
 * @post Opens with `O_NOFOLLOW` and `O_NONBLOCK` where supported, verifies `fstatSync` reports a regular file with matching `dev` and `ino`, reads up to `expected.size` bytes, closes the handle, and returns `{ ok: true, bytes }`.
 * @undefinedBehaviour Returns `{ ok: false, reason: 'changed during read' }` on handle type/`dev`/`ino` mismatch or `{ ok: false, reason }` on OS error, always closing any opened file descriptor. */
export function readFileSafely(absPath: string, expected: Ro<{ dev: bigint; ino: bigint; size: bigint }>, fsOps?: AcquisitionFsOps): SafeReadResult {
  const [ops, flags] = [fsOps ?? DEFAULT_FS, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW ?? 0) | (fs.constants.O_NONBLOCK ?? 0)];
  if (expected.size < 0n || expected.size > BigInt(Number.MAX_SAFE_INTEGER)) return { ok: false, reason: 'invalid file size' };
  let fd: NN = null;
  try {
    fd = ops.openSync(absPath, flags);
    const st = ops.fstatSync(fd);
    if (!st.isFile() || st.dev !== expected.dev || st.ino !== expected.ino) return { ok: false, reason: 'changed during read' };
    const [cap, buf] = [Number(expected.size), Buffer.allocUnsafe(Number(expected.size))];
    let off = 0;
    for (let n = 0; off < cap; off += n) {
      n = ops.readSync(fd, buf, off, cap - off, off);
      if (n <= 0) break;
    }
    return { ok: true, bytes: new Uint8Array(buf.buffer, buf.byteOffset, off) };
  } catch (err) {
    return { ok: false, reason: errMsg(err) };
  } finally {
    if (fd !== null) ops.closeSync(fd);
  }
}

const mkOcc = (e: WalkedEntry, outcome: string, rule: SN, reason: SN, f?: S.StoreSourceFileResult, ad: SN = null, av: SN = null): IngestOccurrence => ({
  ...{ relPath: e.relPath, type: e.type, outcome, rule, reason, fileSha256: f?.sha256 ?? null, fileId: f?.fileId ?? null },
  ...{ adapter: ad, adapterVersion: av, linkTarget: e.linkTarget, linkCount: e.linkCount },
});
const getMap = <V>(m: Map<string, Map<string, V>>, k: string): Map<string, V> => m.get(k) ?? (m.set(k, new Map()).get(k) as Map<string, V>);
function compareVersions(transcriptIdentity: string, s1: string, b1: Uint8Array, s2: string, b2: Uint8Array): VersionRelationSummary {
  for (let i = 0; i < Math.min(b1.byteLength, b2.byteLength); i += 1)
    if (b1[i] !== b2[i]) return { transcriptIdentity, a: s1 < s2 ? s1 : s2, b: s1 < s2 ? s2 : s1, kind: 'divergent', firstDiff: i };
  const [a, b] = b1.byteLength < b2.byteLength ? [s1, s2] : [s2, s1];
  return { transcriptIdentity, a, b, kind: 'extends', firstDiff: null };
}
type RecMap = ReadonlyMap<string, string>;
function compareSetVersions(transcriptIdentity: string, s1: string, m1: RecMap, s2: string, m2: RecMap): VersionRelationSummary {
  const isSub = (a: RecMap, b: RecMap) => a.size < b.size && [...a].every(([k, v]) => b.get(k) === v);
  if (isSub(m1, m2)) return { transcriptIdentity, a: s1, b: s2, kind: 'extends', firstDiff: null };
  if (isSub(m2, m1)) return { transcriptIdentity, a: s2, b: s1, kind: 'extends', firstDiff: null };
  const diff = [...new Set([...m1.keys(), ...m2.keys()])].sort(cmpByte).find((k) => m1.get(k) !== m2.get(k)) ?? null;
  return { transcriptIdentity, a: s1 < s2 ? s1 : s2, b: s1 < s2 ? s2 : s1, kind: 'divergent', firstDiff: diff };
}
function insertParsed(store: S.LibraryStore, versionId: bigint, parsed: ParsedTranscriptResult, r: ParsedRecord): S.RecordRow {
  const m1 = { sessionId: capStr(r.sessionId), agentId: capStr(r.agentId), isSidechain: r.isSidechain, parentUuid: capStr(r.parentUuid) };
  const m2 = { logicalParentUuid: capStr(r.logicalParentUuid), messageId: capStr(r.messageId), requestId: capStr(r.requestId), model: capStr(r.model) };
  const locatorKind = r.locatorKind ?? ('line' as const);
  const locator = r.locator ?? { line: r.lineNo, offset: r.byteOffset };
  const p1 = { versionId, locatorKind, locator, recordSha256: r.recordSha256, seq: r.lineNo };
  const p2 = { kind: r.kind, role: r.role, naturalKey: r.naturalKey, tsRaw: r.tsRaw, tsUtc: r.tsUtc, tsPrecision: r.tsPrecision, tsZoneSource: r.tsZoneSource };
  const p3 = { tsSource: r.tsSource, harnessVersion: r.harnessVersion, adapter: parsed.adapter, adapterVersion: parsed.adapterVersion };
  return store.insertRecord({ ...p1, ...p2, ...p3, uninterpreted: r.uninterpreted, meta: { ...m1, ...m2 } });
}

function sourceSetRole(relPath: string): { base: string; role: 'db' | 'wal' | 'shm' | 'journal' } {
  for (const sfx of ['-wal', '-shm', '-journal'] as const) {
    if (relPath.endsWith(sfx)) return { base: relPath.slice(0, -sfx.length), role: sfx.slice(1) as 'wal' | 'shm' | 'journal' };
  }
  return { base: relPath, role: 'db' };
}

function scanNewLineSecrets(bytes: Uint8Array, stored: S.StoreSourceFileResult, full: SecretScanReport, maxBytes: number): SecretScanReport | null {
  if (stored.deduplicated || stored.newLineCount === 0) return null;
  if (stored.newLineCount === stored.lineCount) return full.total > 0 ? full : null;
  const [pending, counts] = [new Set(stored.newLineHashes), {} as Record<string, number>];
  let total = 0;
  for (const l of splitLines(bytes).lines) {
    const text = pending.delete(l.sha256) && l.bytes.byteLength <= maxBytes ? tryOr<SN>(() => UTF8_FATAL.decode(l.bytes), null) : null;
    if (text !== null) for (const [k, n] of Object.entries(scanSecrets(text).counts)) [counts[k], total] = [(counts[k] ?? 0) + n, total + n];
  }
  return total > 0 ? { patternListVersion: full.patternListVersion, counts, total } : null;
}

function runIngestEntries(
  store: S.LibraryStore,
  entries: readonly WalkedEntry[],
  started: S.CustodyEntryRow,
  options: IngestOptions,
  method: string,
  absRoot: string,
): IngestResult {
  const startedUtc = tryOr(() => JSON.parse(started.entryJson) as { utc?: string }, {}).utc ?? new Date().toISOString();
  const [v, cx] = [process.versions, options.context];
  const a1 = { started: `${started.seq}:${started.entryHash}`, startedUtc, method, host: cx.host, os: process.platform, osVersion: os.release() };
  const a2 = { osUser: cx.osUser, root: absRoot, zone: tryOr(() => Intl.DateTimeFormat().resolvedOptions().timeZone, 'UTC') || 'UTC' };
  const a3 = {
    custodian: options.custodian ?? 'unspecified',
    credentialOptIn: Boolean(options.credentialOptIn),
    toolVersion: cx.toolVersion,
    buildHash: cx.buildHash,
  };
  const a4 = { runtime: cx.runtime, sqlite: v.sqlite ?? '', zlib: v.zlib ?? '', icu: v.icu ?? '', tzdata: v.tz ?? '' };
  const acq = store.insertAcquisition({ ...a1, ...a2, ...a3, ...a4 });
  const [files, versions, records, links] = [[] as S.StoreSourceFileResult[], [] as S.VersionRow[], [] as S.RecordRow[], [] as DerivedLink[]];
  const [secretReport, observations] = [[] as IngestFileSecretSummary[], [] as (ParseObservation & Ro<{ fileSha256?: string }>)[]];
  const [idByRel, trBytes, trKeys] = [
    new Map<string, string>(),
    new Map<string, Map<string, Uint8Array>>(),
    new Map<string, Map<string, [string, string, number]>>(),
  ];
  const [setIdByOcc, touchedTr] = [new Map<number, bigint>(), new Set<string>()];
  const [adapters, toolIds, agentIds, knownIds] = [
    options.adapters ?? [claudeCodeAdapter, codexAdapter, antigravityAdapter, cursorCliAdapter],
    new Set<string>(),
    new Set<string>(),
    new Set<string>(),
  ];
  const [metaSc, toolSc, cuSc, idByDir] = [
    [] as { relPath: string; sha256: string; bytes: Uint8Array }[],
    [] as { relPath: string; sha256: string }[],
    [] as { relPath: string; dir: string; sha256: string }[],
    new Map<string, string>(),
  ];
  type SqlMem = { occIdx: number; entry: WalkedEntry; rule: string; bytes: Uint8Array };
  const sqlSets = new Map<string, { adapter: SN; members: Map<'db' | 'wal' | 'shm' | 'journal', SqlMem> }>();
  const watchdogSets: string[] = [];
  const [outRefs, patVer, lim] = [[] as { from: string; outPath: string }[], { v: '1.0.0' }, options.limits ?? DEFAULT_PARSE_LIMITS];
  const persistObs = (kind: string, detail: Ro<Record<string, unknown>>, fileIds: readonly bigint[] = [], recordIds: readonly bigint[] = []) =>
    store.insertObservation({ kind, detail, fileIds, recordIds });
  const persistParsedObs = (obsList: readonly ParseObservation[], fileId: bigint, bySeq: ReadonlyMap<number, bigint>) => {
    for (const obs of obsList)
      persistObs(obs.kind, obs.detail, [fileId], obs.lineNo !== undefined && bySeq.has(obs.lineNo) ? [bySeq.get(obs.lineNo) as bigint] : []);
  };
  const noId = (e: WalkedEntry, o: string, r: string, f: S.StoreSourceFileResult, d: DMap, ad: SN, av: SN = null): IngestOccurrence => {
    observations.push({ kind: 'no-identity', detail: d, fileSha256: f.sha256 });
    persistObs('no-identity', {}, [f.fileId]);
    return mkOcc(e, o, r, null, f, ad, av);
  };
  const occurrences = entries.map((e, occIdx): IngestOccurrence => {
    if (e.type !== 'file' || e.skipReason)
      return mkOcc(e, e.type === 'dir' ? (e.skipReason ? 'skipped' : 'directory') : (e.skipReason ?? 'skipped'), null, e.skipReason);
    const c = e.claim ?? classifyPath(e.relPath, e.absPath);
    if (c.kind === 'unclaimed' || (c.kind === 'excluded-credential' && !options.credentialOptIn))
      return mkOcc(e, c.outcome, c.rule, c.kind === 'excluded-credential' || c.rule === OS_METADATA_RULE ? c.rule : null);
    const { ok, bytes, reason } = readFileSafely(e.absPath, { dev: e.dev ?? 0n, ino: e.ino ?? 0n, size: e.size ?? 0n }, options.fsOps);
    if (!ok || !bytes) return mkOcc(e, 'unreadable', c.rule, reason ?? 'read failed');
    if (c.kind === 'source-set') {
      const ad = adapters.find((a) => a.name === c.adapter && a.parseSqliteDump);
      if (!ad) {
        const stored = store.storeSourceFile({ bytes, format: 'sqlite', lineBased: false });
        files.push(stored);
        return noId(e, 'stored', c.rule, stored, { kind: c.kind }, c.adapter);
      }
      const { base, role } = sourceSetRole(e.relPath);
      const bucket = sqlSets.get(base) ?? { adapter: c.adapter, members: new Map() };
      bucket.members.set(role, { occIdx, entry: e, rule: c.rule, bytes });
      sqlSets.set(base, bucket);
      return mkOcc(e, 'stored', c.rule, null, undefined, ad.name, ad.version);
    }
    if (c.kind === 'excluded-credential' || c.kind === 'sidecar') {
      const stored = store.storeSourceFile({ bytes, format: c.kind === 'sidecar' ? 'sidecar' : 'raw', lineBased: false });
      files.push(stored);
      if (c.rule === '**/subagents/**/*.meta.json') metaSc.push({ relPath: e.relPath, sha256: stored.sha256, bytes });
      if (c.rule === '**/tool-results/*.txt') toolSc.push({ relPath: e.relPath, sha256: stored.sha256 });
      if (c.kind === 'sidecar' && c.adapter === 'cursor-cli') cuSc.push({ relPath: e.relPath, dir: path.posix.dirname(e.relPath), sha256: stored.sha256 });
      return noId(e, c.kind === 'excluded-credential' ? 'stored (credential opt-in)' : 'stored', c.rule, stored, { kind: c.kind }, c.adapter);
    }
    if (c.kind === 'preserved-file') {
      const [stored, ad] = [store.storeSourceFile({ bytes, format: 'preserved', lineBased: false }), c.adapter ?? 'preserved'];
      const av = adapters.find((a) => a.name === ad)?.version ?? '0.1.0';
      files.push(stored);
      const sess = store.upsertSession(ad, 'preserved');
      const ver = store.ensureTranscriptAndVersion({ sessionId: sess.id, identity: `preserved:${stored.sha256}`, fileId: stored.fileId });
      if (!store.getRecordsByVersion(ver.id).some((r) => r.adapter === ad && r.adapterVersion === av)) {
        versions.push(ver);
        const p1 = { versionId: ver.id, locatorKind: 'byte-range' as const, locator: { start: '0', length: String(bytes.byteLength) } };
        const p2 = { recordSha256: stored.sha256, seq: 1, kind: 'preserved', role: 'none', tsPrecision: 'none' as const, tsZoneSource: 'none' as const };
        records.push(store.insertRecord({ ...p1, ...p2, tsSource: 'none', adapter: ad, adapterVersion: av }));
      }
      observations.push({ kind: 'preserved', detail: { adapter: ad }, fileSha256: stored.sha256 });
      persistObs('preserved', {}, [stored.fileId]);
      return mkOcc(e, 'stored', c.rule, null, stored, ad, av);
    }
    const stored = store.storeSourceFile({ bytes, format: 'jsonl', lineBased: true });
    files.push(stored);
    const routed = routeJsonlBytes(bytes, { limits: lim, adapters });
    const adapter = routed.adapter ? adapters.find((a) => a.name === routed.adapter) : undefined;
    if (!adapter) return noId(e, 'stored', c.rule, stored, { reason: routed.adapter ? 'no-adapter' : 'unmatched' }, routed.adapter);
    const parsed = adapter.parseBytes(bytes, lim, e.relPath);
    patVer.v = parsed.secrets.patternListVersion;
    for (const obs of parsed.observations) observations.push({ ...obs, fileSha256: stored.sha256 });
    links.push(...parsed.links);
    const newSec = scanNewLineSecrets(bytes, stored, parsed.secrets, lim.parseBytes);
    if (newSec) secretReport.push({ relPath: e.relPath, fileSha256: stored.sha256, ...newSec });
    if (parsed.identity === null) return noId(e, 'stored', c.rule, stored, { adapter: parsed.adapter }, parsed.adapter, parsed.adapterVersion);
    knownIds.add(parsed.identity);
    touchedTr.add(parsed.identity);
    const sess = store.upsertSession(parsed.harness, parsed.sessionNativeId ?? parsed.identity);
    const ver = store.ensureTranscriptAndVersion({ sessionId: sess.id, identity: parsed.identity, fileId: stored.fileId });
    idByRel.set(e.relPath, parsed.identity);
    getMap(trBytes, parsed.identity).set(stored.sha256, bytes);
    const kMap = getMap(trKeys, parsed.identity);
    const existingRecs = store.getRecordsByVersion(ver.id);
    const done = existingRecs.some((r) => r.adapter === parsed.adapter && r.adapterVersion === parsed.adapterVersion);
    if (!done) versions.push(ver);
    const recBySeq = new Map<number, bigint>(existingRecs.map((r) => [r.seq, r.id]));
    for (const r of parsed.records) {
      if (r.agentId) agentIds.add(r.agentId);
      for (const tc of r.toolCalls) toolIds.add(tc.id);
      const op = (r.data?.toolUseResult as RecU | undefined)?.persistedOutputPath;
      if (typeof op === 'string') outRefs.push({ from: r.naturalKey ?? `${parsed.identity}:${r.lineNo}`, outPath: op.replace(/\\/g, '/') });
      if (r.naturalKey !== null) {
        const prev = kMap.get(r.naturalKey);
        if (prev !== undefined && prev[0] !== r.recordSha256) {
          const detail = { natural_key: capSourceValue(r.naturalKey), transcript: parsed.identity, first_file: prev[1], first_line: prev[2] };
          observations.push({ kind: 'same-id', lineNo: r.lineNo, detail, fileSha256: stored.sha256 });
        } else if (prev === undefined) kMap.set(r.naturalKey, [r.recordSha256, stored.sha256, r.lineNo]);
      }
      if (!done) {
        const ins = insertParsed(store, ver.id, parsed, r);
        records.push(ins);
        recBySeq.set(ins.seq, ins.id);
      }
    }
    persistParsedObs(parsed.observations, stored.fileId, recBySeq);
    return mkOcc(e, 'stored', c.rule, null, stored, parsed.adapter, parsed.adapterVersion);
  });
  for (const [, setInfo] of sqlSets) {
    const adapter = adapters.find((a) => a.name === setInfo.adapter && a.parseSqliteDump);
    if (!adapter?.parseSqliteDump) continue;
    const memberPairs = [...setInfo.members.entries()].sort((a, b) => cmpByte(a[0], b[0]));
    const dbMember = setInfo.members.get('db');
    if (!dbMember) {
      for (const [, m] of memberPairs) {
        const stored = store.storeSourceFile({ bytes: m.bytes, format: 'sqlite', lineBased: false });
        files.push(stored);
        occurrences[m.occIdx] = noId(m.entry, 'stored', m.rule, stored, { kind: 'source-set', reason: 'missing-db-member' }, adapter.name, adapter.version);
      }
      continue;
    }
    const setHash = hashCanonicalJson(memberPairs.map(([role, m]) => [role, hashBytes(m.bytes)]));
    const rawSet: { db: Uint8Array; wal?: Uint8Array; shm?: Uint8Array; journal?: Uint8Array } = { db: dbMember.bytes };
    for (const r of ['wal', 'shm', 'journal'] as const) rawSet[r] = setInfo.members.get(r)?.bytes;
    const extraW = typeof options.sqliteWorker === 'function' ? options.sqliteWorker(dbMember.entry.relPath) : options.sqliteWorker;
    const wRoot = options.libraryDir ? { workRoot: path.join(options.libraryDir, 'work') } : {};
    const workerRes = parseForeignSqliteInWorkerSync(rawSet as SqliteSourceSetBytes, { maxCellBytes: lim.parseBytes, ...wRoot, ...extraW });
    if (!workerRes.ok && workerRes.reason === 'watchdog') {
      watchdogSets.push(setHash);
      for (const [, m] of memberPairs) occurrences[m.occIdx] = mkOcc(m.entry, 'skipped', m.rule, 'watchdog', undefined, adapter.name, adapter.version);
      continue;
    }
    const storedPairs = memberPairs.map(([role, m]) => {
      const stored = store.storeSourceFile({ bytes: m.bytes, format: 'sqlite', lineBased: false });
      files.push(stored);
      return { role, m, stored };
    });
    const setMembers = storedPairs.map((x) => ({ role: x.role, fileId: x.stored.fileId }));
    const [setId, dbStored] = [store.ensureSourceSet(setHash, setMembers), storedPairs.find((x) => x.role === 'db')?.stored];
    for (const x of storedPairs) setIdByOcc.set(x.m.occIdx, setId);
    if (!dbStored) continue;
    if (!workerRes.ok) {
      const outcome = workerRes.reason === 'row-budget' || workerRes.reason === 'output-limit' ? `not parsed: ${workerRes.reason}` : 'stored';
      for (const x of storedPairs) occurrences[x.m.occIdx] = mkOcc(x.m.entry, outcome, x.m.rule, null, x.stored, adapter.name, adapter.version);
      observations.push({ kind: 'no-identity', detail: { kind: 'source-set', reason: workerRes.reason }, fileSha256: dbStored.sha256 });
      persistObs('no-identity', {}, [dbStored.fileId]);
      continue;
    }
    for (const x of storedPairs) occurrences[x.m.occIdx] = mkOcc(x.m.entry, 'stored', x.m.rule, null, x.stored, adapter.name, adapter.version);
    const parsed = adapter.parseSqliteDump(workerRes, lim);
    patVer.v = parsed.secrets.patternListVersion;
    for (const obs of parsed.observations) observations.push({ ...obs, fileSha256: dbStored.sha256 });
    links.push(...parsed.links);
    if (storedPairs.some((x) => !x.stored.deduplicated) && parsed.secrets.total > 0)
      secretReport.push({ relPath: dbMember.entry.relPath, fileSha256: dbStored.sha256, ...parsed.secrets });
    if (parsed.identity === null) {
      for (const obs of parsed.observations) persistObs(obs.kind, obs.detail, [dbStored.fileId]);
      if (!parsed.observations.some((o) => o.kind === 'no-identity')) {
        observations.push({ kind: 'no-identity', detail: { adapter: parsed.adapter }, fileSha256: dbStored.sha256 });
        persistObs('no-identity', {}, [dbStored.fileId]);
      }
      continue;
    }
    knownIds.add(parsed.identity);
    touchedTr.add(parsed.identity);
    if (parsed.adapter === 'cursor-cli') idByDir.set(path.posix.dirname(dbMember.entry.relPath), parsed.identity);
    const sess = store.upsertSession(parsed.harness, parsed.sessionNativeId ?? parsed.identity);
    const ver = store.ensureTranscriptAndVersion({ sessionId: sess.id, identity: parsed.identity, setId });
    const existingSetRecs = store.getRecordsByVersion(ver.id);
    const setRecBySeq = new Map<number, bigint>(existingSetRecs.map((r) => [r.seq, r.id]));
    if (!existingSetRecs.some((r) => r.adapter === parsed.adapter && r.adapterVersion === parsed.adapterVersion)) {
      versions.push(ver);
      for (const r of parsed.records) {
        const ins = insertParsed(store, ver.id, parsed, r);
        records.push(ins);
        setRecBySeq.set(ins.seq, ins.id);
      }
    }
    persistParsedObs(parsed.observations, dbStored.fileId, setRecBySeq);
  }
  for (let i = 0; i < entries.length; i += 1) {
    const [e, o] = [entries[i], occurrences[i]];
    const o1 = { acquisitionId: acq.id, fileId: o.fileId, setId: setIdByOcc.get(i) ?? null, path: o.relPath, type: o.type, linkTarget: o.linkTarget };
    const isOsErr = o.outcome === 'unreadable' || (e.type === 'dir' && e.skipReason !== null);
    const o2 = { linkCount: o.linkCount, outcome: o.outcome, reason: o.reason ?? o.rule, reasonIsOsError: isOsErr, sizeStart: e.size, sizeEnd: e.size };
    const o3 = { hashStart: o.fileSha256, hashCopy: o.fileSha256, hashEnd: o.fileSha256, attempts: o.fileId !== null ? 1 : 0, mtime: e.mtimeNs };
    const o4 = { owner: e.uid !== null ? String(e.uid) : null, mode: e.mode, osFileId: e.ino, osVolumeId: e.dev, placeholder: false };
    store.insertOccurrence({ ...o1, ...o2, ...o3, ...o4, adapter: o.adapter, adapterVersion: o.adapterVersion });
  }
  const relations: VersionRelationSummary[] = [];
  const forPairs = <T>(a: readonly T[], fn: (x: T, y: T) => void) => {
    for (let i = 0; i < a.length; i += 1) for (let j = i + 1; j < a.length; j += 1) fn(a[i], a[j]);
  };
  const saveRel = (id: string, vi: S.VersionDetailRow, vj: S.VersionDetailRow, si: string, rel: VersionRelationSummary) => {
    relations.push(rel);
    const [aVersionId, bVersionId] = rel.a === si ? [vi.id, vj.id] : [vj.id, vi.id];
    const firstDiff = rel.firstDiff !== null ? String(rel.firstDiff) : null;
    store.insertVersionRelation({ transcriptIdentity: id, aVersionId, bVersionId, kind: rel.kind, firstDiff });
  };
  for (const id of [...touchedTr].sort(cmpByte)) {
    const allVers = store.getVersionsByTranscript(id);
    const [fileVers, setVers] = [
      allVers.filter((v) => v.fileId !== null && v.fileSha256 !== null),
      allVers.filter((v) => v.setId !== null && v.setHash !== null),
    ];
    const [cached, bytesBySha] = [trBytes.get(id), new Map<string, Uint8Array>()];
    for (const v of fileVers) bytesBySha.set(v.fileSha256 as string, cached?.get(v.fileSha256 as string) ?? store.rebuildSourceFile(v.fileId as bigint));
    forPairs(fileVers, (vi, vj) => {
      const [si, sj] = [vi.fileSha256 as string, vj.fileSha256 as string];
      saveRel(id, vi, vj, si, compareVersions(id, si, bytesBySha.get(si) as Uint8Array, sj, bytesBySha.get(sj) as Uint8Array));
    });
    const setRecMaps = new Map(setVers.map((v) => [v.id, new Map(store.getRecordsByVersion(v.id).map((r) => [r.locator, r.recordSha256 ?? r.rowHash]))]));
    forPairs(setVers, (vi, vj) => {
      const [si, sj] = [vi.setHash as string, vj.setHash as string];
      saveRel(id, vi, vj, si, compareSetVersions(id, si, setRecMaps.get(vi.id) as RecMap, sj, setRecMaps.get(vj.id) as RecMap));
    });
    const byNk = new Map<string, { recId: bigint; fileId: bigint | null; sha: string }[]>();
    for (const v of allVers) {
      for (const r of store.getRecordsByVersion(v.id)) {
        if (r.naturalKey === null || r.recordSha256 === null) continue;
        byNk.set(r.naturalKey, [...(byNk.get(r.naturalKey) ?? []), { recId: r.id, fileId: v.fileId, sha: r.recordSha256 }]);
      }
    }
    for (const [nk, list] of byNk) {
      const detail = { natural_key: capNk(nk) };
      forPairs(list, (x, y) => {
        if (x.sha === y.sha) return;
        const fids = [x.fileId, y.fileId].filter((z): z is bigint => z !== null);
        persistObs('same-id', detail, fids, [x.recId, y.recId]);
      });
    }
    const p = id.split(':');
    if (p[0] === 'claude-code' && p.length === 3 && p[2] !== 'main') {
      const to = `claude-code:${p[1]}:main`;
      links.push({ kind: 'subagent-session', method: 'id', from: id, to, resolved: store.getVersionsByTranscript(to).length > 0 });
    }
  }
  for (let i = 0; i < links.length; i += 1) if (!links[i].resolved && knownIds.has(links[i].to)) links[i] = { ...links[i], resolved: true };
  for (const sc of metaSc) {
    if (sc.bytes.byteLength > lim.parseBytes) continue;
    const pm = tryOr(() => parseJsonObjectBounded(UTF8_FATAL.decode(sc.bytes), 0, lim), null);
    if (!pm?.ok) continue;
    const [m, from] = [pm.value, idByRel.get(sc.relPath.replace(/\.meta\.json$/, '.jsonl')) ?? sc.relPath];
    const add = (kind: string, to: string, resolved: boolean) => links.push({ kind, method: 'sidecar-id', from, to, resolved, sidecarSha256: sc.sha256 });
    if (typeof m.toolUseId === 'string' && m.toolUseId) add('subagent-spawn', m.toolUseId, toolIds.has(m.toolUseId));
    if (typeof m.parentAgentId === 'string' && m.parentAgentId) add('subagent-parent', m.parentAgentId, agentIds.has(m.parentAgentId));
  }
  for (const sc of cuSc) {
    const from = idByDir.get(sc.dir);
    if (from) links.push({ kind: 'sidecar', method: 'sidecar-id', from, to: sc.relPath, resolved: true, sidecarSha256: sc.sha256 });
  }
  for (const r of outRefs)
    for (const sc of toolSc)
      if (r.outPath === sc.relPath || r.outPath.endsWith(`/${sc.relPath}`))
        links.push({ kind: 'persisted-output', method: 'path-id', from: r.from, to: sc.relPath, resolved: true, sidecarSha256: sc.sha256 });
  const secretCounts = Object.fromEntries(secretReport.map((s) => [s.fileSha256, { total: s.total, counts: s.counts }]));
  const wdOut = watchdogSets.length > 0 ? { watchdog: watchdogSets } : {};
  const outMeta = {
    files: files.map((f) => f.sha256),
    versions: versions.map((v) => String(v.fileId ?? v.setId ?? '')),
    occurrences: occurrences.length,
    ...wdOut,
  };
  const inMeta = { started: `${started.seq}:${started.entryHash}`, credential_opt_in: Boolean(options.credentialOptIn) };
  const completed = logCust(store, 'ingest-completed', options, inMeta, { ...outMeta, pattern_list_version: patVer.v, secret_counts: secretCounts });
  const r1: IR1 & IR2 = { acquisitionStarted: started, acquisitionCompleted: completed, occurrences, files, versions, records };
  return { ...r1, acquisitionId: acq.id, observations, relations, links, secretReport, entryCapExceeded: false };
}

/** Ingests a directory into `LibraryStore` under the writer lock with entry-cap enforcement, custody logging, read-only acquisition, routing, parsing, preserved files, and secret reporting (RFC-0002 REQ-STO-020, REQ-PRV-001..057, REQ-DED-001..012, REQ-SEC-050..081; RFC-0003 REQ-ING-002..020, REQ-ING-022, REQ-ING-023, REQ-ING-041, REQ-SEC-101..107).
 * @pre `store` is an open `LibraryStore` with no other active writer lock; `rootDir` names the chosen acquisition root; `options.context` supplies custody runtime metadata.
 * @post Acquires the writer lock for the acquisition, commits `ingest-started` before reading any entry, counts entries before reading any file (failing with `ingest-failed` and storing nothing when `entryCap` is exceeded), leaves the source tree untouched, persists acquisitions, occurrences, files, versions, relations, observations, and commits the outcome custody entry.
 * @undefinedBehaviour Throws immediately if another writer holds the library lock (`REQ-STO-020`); records unreadable, TOCTOU-swapped, or unparseable files in `occurrences` without aborting remaining files. */
export function ingestDirectory(store: S.LibraryStore, rootDir: string, options: IngestOptions): IngestResult {
  return store.withWriteLock(() => {
    const [absRoot, cap] = [path.resolve(rootDir), options.entryCap ?? 1_000_000];
    const out0 = { method: 'directory', root: hexStr(absRoot), credential_opt_in: Boolean(options.credentialOptIn) };
    const started = logCust(store, 'ingest-started', options, {}, out0);
    const entries = walkSourceTree(absRoot, { libraryDir: options.libraryDir, maxDepth: options.maxDepth, fsOps: options.fsOps });
    if (entries.length <= cap) return runIngestEntries(store, entries, started, options, 'directory', absRoot);
    const out = { reason: 'entry-cap-exceeded', cap, count: entries.length };
    const completed = logCust(store, 'ingest-failed', options, { started: `${started.seq}:${started.entryHash}` }, out);
    const empty = { occurrences: [], files: [], versions: [], records: [], observations: [], relations: [], links: [], secretReport: [] };
    return { acquisitionStarted: started, acquisitionCompleted: completed, ...empty, entryCapExceeded: true };
  });
}

/** Ingests a single file into `LibraryStore` under the writer lock using the same library-dir exclusion, claim, routing, safe-read, preservation, and custody pipeline as `ingestDirectory` (RFC-0002 REQ-STO-020, REQ-PRV-001, REQ-PRV-011, REQ-PRV-031, REQ-PRV-033, REQ-SEC-053; RFC-0003 REQ-ING-003, REQ-ING-004, REQ-ING-023).
 * @pre `store` is an open `LibraryStore` with no other active writer lock; `filePath` names the target file; `options.context` supplies custody runtime metadata.
 * @post Acquires the writer lock, commits `ingest-started` and outcome custody entries, skips files inside `options.libraryDir` without opening them, persists acquisitions, occurrences, files, versions, relations, and observations without modifying `filePath`, and returns `IngestResult`.
 * @undefinedBehaviour Throws immediately if another writer holds the library lock (`REQ-STO-020`); records excluded, library-dir, unclaimed, unreadable, or TOCTOU-swapped files in `occurrences` without mutating the source file. */
export function ingestFile(store: S.LibraryStore, filePath: string, options: IngestOptions): IngestResult {
  return store.withWriteLock(() => {
    const [absPath, ops] = [path.resolve(filePath), options.fsOps ?? DEFAULT_FS];
    const out0 = { method: 'file', root: hexStr(absPath), credential_opt_in: Boolean(options.credentialOptIn) };
    const started = logCust(store, 'ingest-started', options, {}, out0);
    if (options.libraryDir && inRoot(absPath, path.resolve(options.libraryDir))) {
      const sk = { relPath: path.basename(absPath), absPath, type: 'file' as const, linkTarget: null, linkCount: 0, size: null, mtimeNs: null };
      const sk2 = { mode: null, uid: null, ino: null, dev: null, outsideRoot: false, skipReason: 'inside library directory', claim: null };
      return runIngestEntries(store, [{ ...sk, ...sk2 }], started, options, 'file', absPath);
    }
    const siblings = tryOr(() => new Set(ops.readdirSync(path.dirname(absPath))), undefined);
    return runIngestEntries(
      store,
      [buildWalkedEntry(path.basename(absPath), absPath, path.dirname(absPath), ops, siblings)],
      started,
      options,
      'file',
      absPath,
    );
  });
}
