// corpus-guard: keeps real transcripts and the identities in them out of the
// repository (D7141-010). Rules G1 to G9 come from research 7141-5 section
// 8.2; requirements REQ-HRN-007, 012, 017 and 029 to 040 are in RFC-0005.
//
// Run with Node 26 (it strips the types): node tools/agent-hooks/src/corpus-guard.ts --help
//
// The guard never prints what it matched: a finding names the file, line,
// rule, a SHA-256 prefix of the match and its byte offset (REQ-HRN-039).

import { isUtf8 } from 'node:buffer';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import { agyAllow, agyDeny, agyInternalErrorDeny, gitCommonDir, hasViaAgy, normalizeAgyInput, parseJsonObject, sanitizeErrorMessage } from './agy-hook.ts';

export type RuleId = 'G1' | 'G2' | 'G3' | 'G4' | 'G5' | 'G6' | 'G7' | 'G8' | 'G9' | 'ALLOW';

export interface Finding {
  rule: RuleId;
  /** Repository-relative path, or `path-sha256:<prefix>` when the path itself matched G7 or G8. */
  file: string;
  /** 1-based line; 0 when the finding is about the path or the whole file. */
  line: number;
  /** Byte offset of the match in the file; null when the finding has no single match. */
  offset: number | null;
  /** First 12 hex characters of the SHA-256 of the matched bytes; null when nothing was matched. */
  sha: string | null;
  reason: string;
  /** Commit the file was read from (--range, --pre-push, --tree); null for the index or the hook. */
  commit: string | null;
}

/** A set of files at one point: a commit, the index, or an in-memory map. */
export interface State {
  label: string | null;
  paths(): string[];
  size(p: string): number;
  read(p: string): Buffer;
  /** Loads the given paths' bytes in one batch before they are read (git states). */
  prefetch?(paths: string[]): void;
  /** Entries that are not files, such as submodules; they hold no content to scan. */
  others?: Set<string>;
}

export interface ScanOptions {
  /** Absolute repository root, for G8's "inside the corpus" check. */
  repoRoot: string;
  /** Lower-case local denylist terms (G7). */
  denylist: string[];
  /** Absolute corpus directories from VIEWSESH_CORPUS (G8). */
  corpusPaths: string[];
  /** Paths to scan; every path of the state when absent. G2 always reads the whole state. */
  changed?: string[];
}

export interface HookResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

interface AllowEntry {
  rule: 'G4' | 'G5' | 'G6';
  glob: RegExp;
  value: string;
  reason: string;
}

class UsageError extends Error {}

const SELF = 'node tools/agent-hooks/src/corpus-guard.ts';
const SYNTH = 'fixtures/synthetic/';
const MANIFEST = 'fixtures/synthetic/MANIFEST.json';
const ALLOW_FILE = '.guard-allow';
const DENYLIST_FILE = '.viewsesh-guard.local';
const MIB = 1024 * 1024;
const MAX_FILE = MIB;
const MAX_FIXTURE = 256 * 1024;
/** Larger files are not read; G6 fails them and no .guard-allow entry can excuse it. */
const MAX_CONTENT_SCAN = 64 * MIB;
/** Bytes of blobs loaded per `git cat-file --batch` call. */
const BATCH_BYTES = 256 * MIB;
const MAX_BLOCK_LINES = 400;
const ZERO_SHA = /^0+$/;
const OBJECT_ID = /^[0-9a-f]{40}([0-9a-f]{24})?$/;

/**
 * G3 marker in its designated field (7141-5 section 8.2): for a Claude Code
 * record, a `cwd` under /synthetic/viewsesh-fixture/; for other harnesses,
 * until their fields are fixed, a JSON string value that is exactly
 * `viewsesh-synthetic-fixture` or starts with /synthetic/viewsesh-fixture/.
 * An escaped quote (a record quoted inside another record) never counts.
 */
const CC_MARKER_RE = /(?<!\\)"cwd"\s*:\s*"\/synthetic\/viewsesh-fixture\//;
const VALUE_MARKER_RE = /(?<!\\)"(?:viewsesh-synthetic-fixture"|\/synthetic\/viewsesh-fixture\/)/;
const FIXTURE_DOCS = new Set(['README.md', 'AGENTS.md', 'CLAUDE.md', 'MANIFEST.json']);
const SQLITE_MAGIC = Buffer.from('SQLite format 3\0', 'latin1');
const UTF8_BOM = '\xEF\xBB\xBF';

/** Transcript and database names, also rotated, compressed or copied (`.jsonl.gz`, `.db-wal`, `.vscdb.bak2`). */
const TRANSCRIPT_EXT = /\.(jsonl|ndjson|pb)(\.[^/]+)?$/i;
const DB_EXT = /\.(db|sqlite|sqlite3|vscdb)([-.][^/]+)?$/i;
/** Source, configuration and document extensions: a name ending in one is never G1 by extension. */
const TEXT_SOURCE = /\.(sql|json|textproto|txt|md|ts|mts|cts|tsx|js|mjs|cjs|jsx|yaml|yml|toml|html|css|csv|go|c|cc|cpp|h|hpp|py|rs|swift|java|kt|rb|php|cs)$/i;
/** Directories and files that hold real data (7141-5 section 8.1; the dev library of RFC-0001 REQ-STO-003). */
const REAL_DATA = /^(corpus|\.corpus-out)\/|(^|\/)\.viewsesh-dev\/|\.viewsesh(\/|$)/i;
/** Leading bytes of gzip, zip (also empty or spanned), 7z, xz, zstd, bzip2, lz4 (also legacy) and zlib data, read as latin1. */
const ARCHIVE_MAGIC =
  // biome-ignore lint/suspicious/noControlCharactersInRegex: the magic numbers of binary formats are control bytes.
  /^(?:\x1f\x8b|PK\x03\x04|PK\x05\x06|PK\x07\x08|7z\xbc\xaf\x27\x1c|\xfd7zXZ\x00|\x28\xb5\x2f\xfd|BZh[1-9]1AY&SY|\x04\x22\x4d\x18|\x02\x21\x4c\x18)/;
/** zlib headers 78 01, 78 9c and 78 da: their second byte never follows an "x" in text. */
// biome-ignore lint/suspicious/noControlCharactersInRegex: a zlib header's second byte can be a control byte.
const ZLIB_MAGIC = /^x[\x01\x9c\xda]/;
/** zlib 78 5e is "x^" in text: it counts only with a non-whitespace control byte in the first 16 bytes. */
// biome-ignore lint/suspicious/noControlCharactersInRegex: the pattern looks for control bytes.
// biome-ignore lint/correctness/noEmptyCharacterClassInRegex: [^] matches any byte, line breaks included.
const ZLIB_TEXTLIKE_MAGIC = /^x\x5e[^]{0,14}[\x00-\x08\x0e-\x1f]/;

/** Whether the first bytes are valid UTF-8, allowing a character cut at the end. */
function headIsUtf8(head: Buffer): boolean {
  for (let cut = 0; cut < 4 && cut < head.length; cut++) {
    if (isUtf8(head.subarray(0, head.length - cut))) return true;
  }
  return false;
}

/** A zlib stream by its header (78 5e only when its first 16 bytes do not read as text). */
function isZlib(buf: Buffer): boolean {
  const head = buf.toString('latin1', 0, 16);
  if (ZLIB_MAGIC.test(head)) return true;
  return head.startsWith('x^') && (ZLIB_TEXTLIKE_MAGIC.test(head) || !headIsUtf8(buf.subarray(0, 16)));
}

/** Envelope keys per harness (research notes 7141-1 to 7141-3; RFC-0003 "Content signatures"). */
const CC_KEYS = [
  'sessionId',
  'parentUuid',
  'uuid',
  'cwd',
  'gitBranch',
  'isSidechain',
  'userType',
  'requestId',
  'leafUuid',
  'logicalParentUuid',
  'toolUseResult',
  'agentId',
];
const CODEX_KEYS = ['timestamp', 'type', 'payload'];
const AGY_KEYS = ['step_index', 'source', 'type', 'status', 'created_at'];
const ALL_KEYS = [...new Set([...CC_KEYS, ...CODEX_KEYS, ...AGY_KEYS])];
/** A quoted key (also JSON-escaped), then the first character of its value. */
const KEY_RE = new RegExp(String.raw`\\*"(${ALL_KEYS.join('|')})\\*"\s*:\s*(\S?)`, 'g');
/** Envelope keys whose record values are objects (Claude Code toolUseResult, Codex payload); the others count only with a scalar value. */
const OBJECT_KEYS = new Set(['toolUseResult', 'payload']);

/** A path separator, also JSON-escaped once or twice (`\/`, `\\\/`). */
const SEP = String.raw`\\{0,3}/`;
/** A user name: anything up to a separator, quote, space or punctuation that ends a path. */
const NAME = String.raw`([^\s/\\"'<>\x60(),;:*?|]+)`;
/**
 * /Users, /home and /var/home in any case, also under a Git Bash drive (/c), a WSL or Cygwin
 * mount (/mnt/c, /cygdrive/c) or the macOS data volume (/System/Volumes/Data).
 */
const UNIX_HOME_RE = new RegExp(
  `(?<![A-Za-z0-9._~-])(?:${SEP}(?:mnt|cygdrive))?(?:${SEP}[A-Za-z])?` +
    String.raw`(?:${SEP}System${SEP}Volumes${SEP}Data|${SEP}Volumes${SEP}[^/\\\s"']+)?` +
    `${SEP}(?:Users|home|var${SEP}home)${SEP}${NAME}`,
  'gi',
);
/** WSL paths and URIs: //wsl.localhost/<distro>/home/<name>, //wsl$/..., file://wsl.localhost/... */
const WSL_HOME_RE = new RegExp(String.raw`/{2}wsl(?:\.localhost|\$)/[^/\s]+/(?:home|Users)/${NAME}`, 'gi');
/** C:\Users, C:/Users, escaped backslashes and the URL-encoded colon (%3A), any case. */
const WIN_HOME_RE = new RegExp(String.raw`(?<![A-Za-z0-9])[A-Za-z](?::|%3A)(?:\\{1,4}|/)Users(?:\\{1,4}|/)${NAME}`, 'gi');
/** UNC paths: \\wsl.localhost\<distro>\home\<name>, \\wsl$\..., \\host\c$\Users\<name>. */
const UNC_HOME_RE = new RegExp(String.raw`(?<![A-Za-z0-9])\\{2,8}[^\\\s"'/]+(?:\\{1,4}[^\\\s"'/]+){0,4}\\{1,4}(?:home|Users)\\{1,4}${NAME}`, 'gi');
/** VS Code remote URIs: vscode-remote://wsl+<distro>/home/<name>. */
const REMOTE_HOME_RE = new RegExp(String.raw`vscode-remote:/{2}[^/\s]+/(?:home|Users)/${NAME}`, 'gi');
const HOME_RES = [UNIX_HOME_RE, WIN_HOME_RE, UNC_HOME_RE, REMOTE_HOME_RE, WSL_HOME_RE];
const EMAIL_RE = /(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})(?![A-Za-z0-9-])/g;
const RESERVED_USERS = new Set(['fixture-user', 'shared', 'public', 'default']);
const RESERVED_DOMAINS = ['example.com', 'example.org', 'example.net'];
const RESERVED_TLDS = ['test', 'invalid', 'example', 'localhost'];

const WORKFLOW_RE = /^\.github\/workflows\/[^/]+\.ya?ml$/;
const CORPUS_TEST_RE = /(^|\/)corpus\/.*\.test\.[cm]?[jt]sx?$|\.corpus\.test\.[cm]?[jt]sx?$/;
const SNAPSHOT_RE =
  /\b(toMatchSnapshot|toMatchInlineSnapshot|toMatchFileSnapshot|toThrowErrorMatchingSnapshot|toThrowErrorMatchingInlineSnapshot)\b|\.snapshot\(/;
const CORPUS_VAR = 'VIEWSESH_CORPUS';

const USAGE = `Usage: ${SELF} <mode> [--counts]

Rejects transcript-shaped files, identities and corpus data before they
reach the repository (D7141-010; RFC-0005; rules G1 to G9 of research
7141-5 section 8.2).

Modes (exactly one):
  --staged               the staged content (git pre-commit)
  --pre-push [remote]    every commit being pushed, refs read from stdin
                         as git's pre-push hook passes them
  --range <base>..<head> every commit in the range (pull requests)
  --tree [--ref <rev>]   every file of a revision, default HEAD
  --hook                 agent hook: Claude Code or Cursor PreToolUse JSON
                         on stdin; blocks with exit 2 (REQ-HRN-007)
  --via claude|cursor|agy
                         harness mode for --hook: claude steps aside on Cursor
                         payloads (REQ-HRN-025), cursor enforces on Cursor and
                         agent CLI payloads, and agy emits Antigravity protojson
                         with exit 0 (REQ-HRN-287, 274)

Options:
  --counts               print one "<rule> <count> <file>" line per rule and
                         file instead of each finding
  --help                 this text

Exit: 0 clean, 1 findings, 2 usage error (or a blocked hook call),
3 internal error (fails closed, REQ-HRN-012).

Inputs outside git: ${DENYLIST_FILE} at the repository root (G7, local
only, one term per line, # comments) and VIEWSESH_CORPUS (G8). Exceptions
for G4, G5 and G6 live in the tracked ${ALLOW_FILE}, each with a reason:
  <rule> <path-glob> <value|*> -- <reason>
`;

// ------------------------------------------------------------------ helpers

function sha256(data: string | Buffer): string {
  return createHash('sha256').update(data).digest('hex');
}

/** Lower-cases ASCII letters only, so byte offsets and non-ASCII bytes stay as they are. */
function asciiLower(s: string): string {
  return s.replace(/[A-Z]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 32));
}

/** A string as its UTF-8 bytes, one character per byte, to search latin1-decoded content. */
function asBytes(s: string): string {
  return Buffer.from(s, 'utf8').toString('latin1');
}

/** Whether a record of this shape carries the synthetic marker in its designated field. */
function hasMarker(text: string, shape: string | null): boolean {
  return shape === 'Claude Code' ? CC_MARKER_RE.test(text) : VALUE_MARKER_RE.test(text);
}

function globToRegex(glob: string): RegExp {
  let re = '';
  for (let i = 0; i < glob.length; ) {
    if (glob.startsWith('**/', i)) {
      re += '(?:.*/)?';
      i += 3;
    } else if (glob.startsWith('**', i)) {
      re += '.*';
      i += 2;
    } else if (glob[i] === '*') {
      re += '[^/]*';
      i += 1;
    } else if (glob[i] === '?') {
      re += '[^/]';
      i += 1;
    } else {
      re += glob[i].replace(/[.+^${}()|[\]\\]/g, '\\$&');
      i += 1;
    }
  }
  return new RegExp(`^${re}$`);
}

interface Line {
  no: number;
  start: number;
  /** The line decoded as latin1: one character per byte, so indexes are byte offsets. */
  text: string;
}

function splitLines(buf: Buffer): Line[] {
  const out: Line[] = [];
  let start = 0;
  let no = 1;
  while (start < buf.length) {
    let end = buf.indexOf(0x0a, start);
    if (end === -1) end = buf.length;
    out.push({ no, start, text: buf.toString('latin1', start, end) });
    no += 1;
    start = end + 1;
  }
  return out;
}

/** The UTF-16 byte order of a buffer, by its BOM or by NULs in every other byte; null if it is not UTF-16. */
function utf16Order(buf: Buffer): 'le' | 'be' | null {
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) return 'le';
  if (buf.length >= 2 && buf[0] === 0xfe && buf[1] === 0xff) return 'be';
  const n = Math.min(buf.length, 8000) & ~1;
  if (n < 8) return null;
  let evenNul = 0;
  let oddNul = 0;
  for (let i = 0; i < n; i += 2) {
    if (buf[i] === 0) evenNul += 1;
    if (buf[i + 1] === 0) oddNul += 1;
  }
  const pairs = n / 2;
  if (oddNul > pairs * 0.4 && evenNul < pairs * 0.1) return 'le';
  if (evenNul > pairs * 0.4 && oddNul < pairs * 0.1) return 'be';
  return null;
}

/**
 * The byte views the text rules read. UTF-16 is decoded to UTF-8 (offsets
 * then refer to that decoding). In any other file with NUL bytes, the rules
 * read it twice: with NULs as line breaks (binary noise cannot hide a record),
 * and with NULs removed (a UTF-16 or UTF-32 run after other text becomes
 * ASCII again).
 */
interface View {
  bytes: Buffer;
  note: string;
  kind: 'raw' | 'nul-removed' | 'utf16';
}

function textForScan(buf: Buffer): View[] {
  const raw: View[] = [];
  if (!buf.includes(0)) {
    raw.push({ bytes: buf, note: '', kind: 'raw' });
  } else {
    const breaks = Buffer.from(buf);
    for (let i = 0; i < breaks.length; i++) if (breaks[i] === 0) breaks[i] = 0x0a;
    raw.push(
      { bytes: breaks, note: '', kind: 'raw' },
      { bytes: Buffer.from(buf.filter((b) => b !== 0)), note: ' (NUL bytes removed; offset in that copy)', kind: 'nul-removed' },
    );
  }
  const order = utf16Order(buf);
  if (order === null) return raw;
  // UTF-16 first, then the raw views too: a BOM or UTF-16 prefix must not hide other bytes after it.
  let body = buf;
  if (buf.length >= 2 && (buf[0] === 0xff || buf[0] === 0xfe) && (buf[1] === 0xfe || buf[1] === 0xff)) body = buf.subarray(2);
  const even = body.subarray(0, body.length & ~1);
  const le = order === 'le' ? even : Buffer.from(even).swap16();
  return [{ bytes: Buffer.from(le.toString('utf16le'), 'utf8'), note: ' (UTF-16 file; offset in its UTF-8 decoding)', kind: 'utf16' }, ...raw];
}

// ------------------------------------------------------------------ allowlist and denylist

export function parseAllow(text: string): { entries: AllowEntry[]; errors: { line: number; reason: string }[] } {
  const entries: AllowEntry[] = [];
  const errors: { line: number; reason: string }[] = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (line === '' || line.startsWith('#')) return;
    const tokens = line.split(/\s+/);
    const sep = tokens.indexOf('--');
    const fields = sep === -1 ? tokens : tokens.slice(0, sep);
    const reason = sep === -1 ? '' : tokens.slice(sep + 1).join(' ');
    if (fields.length !== 3 || reason === '') {
      errors.push({ line: i + 1, reason: 'entry must be "<rule> <path-glob> <value|*> -- <reason>" with a reason' });
      return;
    }
    const [rule, glob, value] = fields;
    if (rule !== 'G4' && rule !== 'G5' && rule !== 'G6') {
      errors.push({ line: i + 1, reason: `rule ${rule} cannot be allowed; only G4, G5 and G6 take exceptions` });
      return;
    }
    if (rule !== 'G5' && value !== '*') {
      errors.push({ line: i + 1, reason: `${rule} exceptions cover whole files: the value must be *` });
      return;
    }
    entries.push({ rule, glob: globToRegex(glob), value: value === '*' ? '*' : asciiLower(value), reason });
  });
  return { entries, errors };
}

export function parseDenylist(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l !== '' && !l.startsWith('#'))
    .map((l) => asciiLower(l));
}

function allowed(entries: AllowEntry[], rule: RuleId, file: string, value: string | null): boolean {
  return entries.some((e) => e.rule === rule && e.glob.test(file) && (e.value === '*' || (value !== null && e.value === asciiLower(value))));
}

// ------------------------------------------------------------------ rules

interface FileCtx {
  file: string;
  display: string;
  commit: string | null;
  allow: AllowEntry[];
  out: Finding[];
  /** Appended to every reason, e.g. when offsets refer to a UTF-16 file's decoding. */
  note: string;
}

function add(
  ctx: FileCtx,
  rule: RuleId,
  line: number,
  offset: number | null,
  matched: string | null,
  reason: string,
  value: string | null = null,
  allowable = true,
): void {
  if (allowable && allowed(ctx.allow, rule, ctx.file, value)) return;
  ctx.out.push({
    rule,
    file: ctx.display,
    line,
    offset,
    sha: matched === null ? null : sha256(Buffer.from(matched, 'latin1')).slice(0, 12),
    reason: reason + ctx.note,
    commit: ctx.commit,
  });
}

/** G7 and G8 path checks; a path that matches either is shown only as its hash (REQ-HRN-039). */
function pathCheck(p: string, opts: ScanOptions): { display: string; g7: number; g8: boolean } {
  // Compare bytes with bytes: terms are held as their UTF-8 bytes, so non-ASCII terms match too.
  const lowerPath = asciiLower(asBytes(p));
  const absolute = path.resolve(opts.repoRoot, ...p.split('/'));
  const g7 = opts.denylist.findIndex((t) => lowerPath.includes(asBytes(t)));
  const g8 = opts.corpusPaths.some((c) => isInside(absolute, c));
  return { display: g7 !== -1 || g8 ? `path-sha256:${sha256(p).slice(0, 12)}` : p, g7, g8 };
}

/** G1 by name: no real-data directory, transcript formats only as .jsonl under fixtures/synthetic/, databases nowhere. */
function g1Path(p: string): string | null {
  if (REAL_DATA.test(p)) return 'file in a real-data directory (corpus/, .corpus-out/, .viewsesh/, .viewsesh-dev/ or *.viewsesh)';
  if (TEXT_SOURCE.test(p)) return null;
  if (DB_EXT.test(p)) return 'database file; commit SQLite and other binary stores as text sources built at test time (7141-5 section 8.3)';
  if (TRANSCRIPT_EXT.test(p) && !(p.startsWith(SYNTH) && /\.jsonl$/i.test(p))) {
    return 'transcript-format file outside fixtures/synthetic/';
  }
  return null;
}

/**
 * The envelope keys present in a text. A key followed by an object or array
 * is skipped unless records hold an object there (OBJECT_KEYS), so a field
 * catalog that maps each key to its statistics is not a record.
 */
function keysOn(text: string): Set<string> {
  const keys = new Set<string>();
  for (const m of text.matchAll(KEY_RE)) {
    const [, key, next] = m;
    if ((next === '{' || next === '[') && !OBJECT_KEYS.has(key)) continue;
    keys.add(key);
  }
  return keys;
}

/** The harness whose envelope keys a set of keys holds, or null. */
function shapeOf(keys: Set<string>): string | null {
  if (CC_KEYS.filter((k) => keys.has(k)).length >= 3) return 'Claude Code';
  if (CODEX_KEYS.every((k) => keys.has(k))) return 'Codex';
  if (keys.has('step_index') && AGY_KEYS.filter((k) => k !== 'step_index' && keys.has(k)).length >= 2) return 'Antigravity';
  // The Cursor plain-transcript shape is judged on parsed objects only (objectShape).
  return null;
}

const MARKER_VALUE = 'viewsesh-synthetic-fixture';
const MARKER_PATH = '/synthetic/viewsesh-fixture/';

/** Nesting depth of JSON values and JSON-in-strings that the shape rules follow. */
const MAX_DEPTH = 12;
/** Longest balanced `{...}` or `[...]` span tried as JSON inside other text. */
const MAX_SPAN = 4 * MIB;
/** Text that names no envelope key cannot hold a record; it skips the span search. */
const ANY_KEY_RE = new RegExp(String.raw`\\*"(${[...ALL_KEYS, 'role'].join('|')})\\*"\s*:`);

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/**
 * Candidate `{...}` and `[...]` spans as open index -> close indexes, in
 * three linear passes: skipping JSON strings with each line starting outside
 * a string, the same with each line starting inside one (so one stray `"`
 * earlier on a line leaves the right parity), and ignoring quotes. A string
 * cannot span a line break. Every distinct close is kept; JSON.parse later
 * rejects the wrong ones.
 */
function bracketPairs(text: string): Map<number, number[]> {
  const pairs = new Map<number, number[]>();
  for (const [skipStrings, lineStartsInString] of [
    [true, false],
    [true, true],
    [false, false],
  ] as const) {
    const stack: number[] = [];
    let inString: boolean = lineStartsInString;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (c === '\n') inString = lineStartsInString;
      if (inString) {
        if (c === '\\') i += 1;
        else if (c === '"') inString = false;
      } else if (skipStrings && c === '"') inString = true;
      else if (c === '{' || c === '[') stack.push(i);
      else if (c === '}' || c === ']') {
        const open = stack.pop();
        if (open !== undefined && i - open <= MAX_SPAN) {
          const ends = pairs.get(open);
          if (ends === undefined) pairs.set(open, [i]);
          else if (!ends.includes(i)) ends.push(i);
        }
      }
    }
  }
  return pairs;
}

/** Envelope keys among an object's own keys; each counts only with a scalar value, except OBJECT_KEYS. */
function ownKeys(o: Record<string, unknown>): Set<string> {
  const keys = new Set<string>();
  for (const [k, v] of Object.entries(o)) {
    if (!ALL_KEYS.includes(k)) continue;
    if (v !== null && typeof v === 'object' && !OBJECT_KEYS.has(k)) continue;
    keys.add(k);
  }
  return keys;
}

/** The harness record shape of one parsed object, by its own keys and their value types, or null. */
function objectShape(o: Record<string, unknown>): string | null {
  const shape = shapeOf(ownKeys(o));
  if (shape !== null) return shape;
  const k = Object.keys(o).sort();
  // A Cursor plain-transcript line: exactly a string role and a message (a catalog mapping both keys to statistics is not one).
  return k.length === 2 && k[0] === 'message' && k[1] === 'role' && typeof o.role === 'string' ? 'Cursor agent CLI' : null;
}

/**
 * Walks a parsed JSON value: every object whose own keys form a record shape
 * needs its own marker, however deep it sits; JSON held in a string is
 * judged as text. Returns the first unmarked shape, or null.
 */
function walk(v: unknown, depth: number): string | null {
  // Past the depth limit, any record shape in what is left counts as unmarked (fails closed).
  if (depth > MAX_DEPTH) return shapeOf(keysOn(JSON.stringify(v) ?? ''));
  if (typeof v === 'string') return v.includes('"') && /[{[]/.test(v) ? unmarkedShape(v, depth + 1) : null;
  if (Array.isArray(v)) {
    for (const e of v) {
      const s = walk(e, depth + 1);
      if (s !== null) return s;
    }
    return null;
  }
  if (v !== null && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    const shape = objectShape(o);
    if (shape !== null && !recordMarked(o, shape)) return shape;
    for (const e of Object.values(o)) {
      const s = walk(e, depth + 1);
      if (s !== null) return s;
    }
  }
  return null;
}

/** Whether one parsed record carries the marker in its own designated field. */
function recordMarked(rec: Record<string, unknown>, shape: string): boolean {
  if (shape === 'Claude Code') return typeof rec.cwd === 'string' && rec.cwd.startsWith(MARKER_PATH);
  const isMarker = (v: unknown): boolean => typeof v === 'string' && (v === MARKER_VALUE || v.startsWith(MARKER_PATH));
  for (const v of Object.values(rec)) {
    if (isMarker(v)) return true;
    if (v !== null && typeof v === 'object' && !Array.isArray(v) && Object.values(v).some(isMarker)) return true;
  }
  return false;
}

/**
 * The shape of the first record in a text that lacks its own marker, or null.
 * Text that parses as JSON, and every balanced `{...}` or `[...]` span in
 * other text that parses, is walked record by record, so a marked record
 * never covers another. What is left outside those spans is judged as a
 * whole, by key patterns.
 */
function unmarkedShape(text: string, depth = 0): string | null {
  if (!ANY_KEY_RE.test(text)) return null;
  if (depth > MAX_DEPTH) return shapeOf(keysOn(text)); // fails closed, as in walk()
  let t = text.trim();
  if (t.startsWith(UTF8_BOM)) t = t.slice(UTF8_BOM.length);
  if (t.startsWith('{') || t.startsWith('[')) {
    const whole = parseJson(t);
    if (whole !== undefined) return walk(whole, depth);
  }
  let residual = '';
  let last = 0;
  const pairs = bracketPairs(t);
  // Outermost spans first: an open bracket is tried only after the previous parsed span ends.
  const opens = [...pairs.keys()].sort((a, b) => a - b);
  // Parsing work is capped at a few times the text's length (the search stays linear).
  let budget = 8 * t.length + 65536;
  let exhausted = false;
  for (const i of opens) {
    if (i < last) continue;
    let parsed: { v: unknown; end: number } | null = null;
    for (const end of pairs.get(i) as number[]) {
      budget -= end + 1 - i;
      if (budget < 0) {
        exhausted = true;
        break;
      }
      const v = parseJson(t.slice(i, end + 1));
      if (v !== undefined) {
        parsed = { v, end };
        break;
      }
    }
    if (exhausted) break;
    if (parsed === null) continue;
    const s = walk(parsed.v, depth);
    if (s !== null) return s;
    // An empty placeholder keeps "key": followed by a container, so the key still reads as non-scalar.
    residual += t.slice(last, i) + (t[i] === '{' ? '{}' : '[]');
    last = parsed.end + 1;
  }
  residual += t.slice(last);
  const shape = shapeOf(keysOn(residual));
  // Past the budget no marker can be trusted to belong to its record: any shape left fails closed.
  if (exhausted) return shape;
  return shape !== null && !hasMarker(residual, shape) ? shape : null;
}

/** G3 inside fixtures/synthetic/, G4 elsewhere: transcript-shaped lines and blocks need the marker. */
function shapeRules(ctx: FileCtx, lines: Line[]): void {
  const inSynth = ctx.file.startsWith(SYNTH);
  const rule: RuleId = inSynth ? 'G3' : 'G4';
  const flagged = new Set<number>();
  for (const l of lines) {
    const shape = unmarkedShape(l.text);
    if (shape !== null) {
      flagged.add(l.no);
      const reason = inSynth
        ? `${shape} record in a fixture without the synthetic marker`
        : `${shape} record outside fixtures/synthetic/ without the synthetic marker`;
      add(ctx, rule, l.no, l.start, l.text, reason);
    }
  }
  // Multi-line blocks (pretty-printed records): consecutive non-blank lines.
  let i = 0;
  while (i < lines.length) {
    if (lines[i].text.trim() === '') {
      i += 1;
      continue;
    }
    let j = i;
    while (j < lines.length && lines[j].text.trim() !== '' && j - i < MAX_BLOCK_LINES) j += 1;
    const block = lines.slice(i, j);
    if (block.length > 1 && !block.some((l) => flagged.has(l.no))) {
      const text = block.map((l) => l.text).join('\n');
      const shape = unmarkedShape(text);
      if (shape !== null) {
        add(ctx, rule, block[0].no, block[0].start, text, `${shape} record (multi-line) without the synthetic marker`);
      }
    }
    i = j;
  }
}

/** A line with %2F, %5C, %3A, %2B, %40 and %25 decoded, up to three times (`%252F` is `/` encoded twice). */
function urlDecoded(text: string): string {
  let t = text;
  for (let i = 0; i < 3; i++) {
    const next = t.replace(/%(2F|5C|3A|2B|40|25)/gi, (_, h: string) => String.fromCharCode(parseInt(h, 16)));
    if (next === t) break;
    t = next;
  }
  return t;
}

function identityRules(ctx: FileCtx, l: Line): void {
  // The raw line, then its URL-decoded form (file: and vscode-remote URIs, mailto:), which adds only new values.
  const decoded = urlDecoded(l.text);
  const views = decoded === l.text ? [l.text] : [l.text, decoded];
  const rawValues = new Set<string>();
  const reported = new Set<string>();
  const report = (raw: boolean, value: string, at: number, matched: string, reason: string): void => {
    const key = `${asciiLower(value)} ${raw ? at : 'decoded'}`;
    if (reported.has(key) || (!raw && rawValues.has(asciiLower(value)))) return;
    reported.add(key);
    if (raw) rawValues.add(asciiLower(value));
    // A decoded match has no exact offset in the file: the line's start stands in for it.
    add(ctx, 'G5', l.no, l.start + (raw ? at : 0), matched, reason, value);
  };
  views.forEach((text, n) => {
    const raw = n === 0;
    for (const re of HOME_RES) {
      for (const m of text.matchAll(re)) {
        const user = m[1].replace(/\.+$/, '');
        // Reserved users, an ellipsis (`/Users/...`) and variables ($USER, %USERNAME%, ${HOME}) are placeholders.
        if (user === '' || RESERVED_USERS.has(asciiLower(user)) || /^[$%{[]/.test(user)) continue;
        report(raw, user, m.index ?? 0, m[0], 'home-directory path names a user (use /Users/<name>/ or fixture-user)');
      }
    }
    for (const m of text.matchAll(EMAIL_RE)) {
      const domain = asciiLower(m[1]);
      const tld = domain.slice(domain.lastIndexOf('.') + 1);
      if (RESERVED_DOMAINS.some((d) => domain === d || domain.endsWith(`.${d}`)) || RESERVED_TLDS.includes(tld)) continue;
      report(raw, m[0], m.index ?? 0, m[0], 'email address outside the reserved domains (example.com, .test, .invalid, .example)');
    }
  });
}

function termRules(ctx: FileCtx, l: Line, denylist: string[], corpusNeedles: string[]): void {
  if (denylist.length > 0) {
    const lower = asciiLower(l.text);
    denylist.forEach((term, n) => {
      const needle = asBytes(term);
      const at = lower.indexOf(needle);
      if (at !== -1) {
        add(ctx, 'G7', l.no, l.start + at, l.text.slice(at, at + needle.length), `local denylist term #${n + 1} (${DENYLIST_FILE})`);
      }
    });
  }
  for (const needle of corpusNeedles) {
    const at = l.text.indexOf(needle);
    if (at !== -1) add(ctx, 'G8', l.no, l.start + at, needle, `the ${CORPUS_VAR} path`);
  }
}

function isInside(child: string, parent: string): boolean {
  const rel = path.relative(parent, child);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

function scanFile(p: string, state: State, opts: ScanOptions, allow: AllowEntry[], out: Finding[]): void {
  const pc = pathCheck(p, opts);
  const ctx: FileCtx = { file: p, display: pc.display, commit: state.label, allow, out, note: '' };
  if (pc.g7 !== -1) add(ctx, 'G7', 0, null, null, `path holds local denylist term #${pc.g7 + 1} (${DENYLIST_FILE})`);
  if (pc.g8) add(ctx, 'G8', 0, null, null, `path is inside ${CORPUS_VAR}`);

  const g1 = g1Path(p);
  if (g1 !== null) add(ctx, 'G1', 0, null, null, g1);

  const size = state.size(p);
  const inSynth = p.startsWith(SYNTH);
  if (inSynth && size > MAX_FIXTURE) add(ctx, 'G6', 0, null, null, `fixture of ${size} bytes is over 256 KiB`);
  else if (size > MAX_FILE) add(ctx, 'G6', 0, null, null, `file of ${size} bytes is over 1 MiB`);
  if (size > MAX_CONTENT_SCAN) {
    add(ctx, 'G6', 0, null, null, `file of ${size} bytes is over 64 MiB and is not scanned; no exception applies`, null, false);
    return;
  }

  const buf = state.read(p);
  if (buf.subarray(0, SQLITE_MAGIC.length).equals(SQLITE_MAGIC)) {
    add(ctx, 'G1', 0, 0, null, 'SQLite database (by its header); binary databases are rejected everywhere');
  }
  const head = buf.toString('latin1', 0, 16);
  if (ARCHIVE_MAGIC.test(head) || isZlib(buf)) {
    add(ctx, 'G6', 0, 0, null, 'compressed or archive file (by its header); its content cannot be scanned');
  }
  const corpusNeedles = [...new Set(opts.corpusPaths.flatMap((c) => [asBytes(c), asBytes(c.split(path.sep).join('/'))]))];
  const views = textForScan(buf);
  views.forEach(({ bytes, note }, n) => {
    // A second view (NULs removed) adds only findings the first did not make.
    const target = n === 0 ? out : [];
    const vctx: FileCtx = { ...ctx, out: target, note };
    const lines = splitLines(bytes);
    for (const l of lines) termRules(vctx, l, opts.denylist, corpusNeedles);
    if (p !== ALLOW_FILE) for (const l of lines) identityRules(vctx, l);
    shapeRules(vctx, lines);

    if (WORKFLOW_RE.test(p)) {
      for (const l of lines) {
        const at = l.text.indexOf(CORPUS_VAR);
        if (at !== -1) add(vctx, 'G9', l.no, l.start + at, CORPUS_VAR, `workflow sets or reads ${CORPUS_VAR}; the corpus tier never runs in CI`);
      }
    }
    if (CORPUS_TEST_RE.test(p)) {
      for (const l of lines) {
        const m = SNAPSHOT_RE.exec(l.text);
        if (m) add(vctx, 'G9', l.no, l.start + m.index, m[0], 'snapshot matcher in a corpus-tier test');
      }
    }
    if (n > 0) {
      const have = new Set(out.filter((f) => f.file === ctx.display).map((f) => `${f.rule} ${f.sha}`));
      for (const f of target) if (!have.has(`${f.rule} ${f.sha}`)) out.push(f);
    }
  });
  // Whole-file marker check, once over every view: a UTF-16 fixture holds its marker only in the decoded view.
  // The NUL-removed view is left out: it can join a marker that NUL bytes split.
  const marked = views.some(({ bytes, kind }) => kind !== 'nul-removed' && VALUE_MARKER_RE.test(bytes.toString('latin1')));
  if (inSynth && /\.jsonl$/i.test(p) && buf.length > 0 && !marked && !out.some((f) => f.rule === 'G3' && f.file === ctx.display)) {
    add(ctx, 'G3', 1, 0, null, 'transcript fixture without the synthetic marker in its designated field');
  }
}

function isFixture(p: string): boolean {
  if (!p.startsWith(SYNTH)) return false;
  const rest = p.slice(SYNTH.length);
  return !FIXTURE_DOCS.has(rest) && !rest.startsWith('generators/');
}

/** G2: every fixture is listed in the manifest with its SHA-256, generator and synthetic: true. */
function manifestRule(state: State, all: Set<string>, opts: ScanOptions, out: Finding[]): void {
  const fixtures = [...all].filter(isFixture).sort();
  const g2 = (file: string, line: number, reason: string): void => {
    out.push({ rule: 'G2', file: pathCheck(file, opts).display, line, offset: null, sha: null, reason, commit: state.label });
  };
  if (!all.has(MANIFEST)) {
    for (const f of fixtures) g2(f, 0, `not listed: ${MANIFEST} is missing`);
    return;
  }
  let entries: unknown[];
  try {
    const parsed: unknown = JSON.parse(state.read(MANIFEST).toString('utf8'));
    const files = (parsed as { files?: unknown }).files;
    if (!Array.isArray(files)) throw new Error('no files array');
    entries = files;
  } catch {
    g2(MANIFEST, 1, 'manifest is not JSON with a "files" array');
    return;
  }
  const byPath = new Map<string, Record<string, unknown>>();
  for (const e of entries) {
    if (e !== null && typeof e === 'object' && typeof (e as { path?: unknown }).path === 'string') {
      byPath.set((e as { path: string }).path, e as Record<string, unknown>);
    } else {
      g2(MANIFEST, 1, 'manifest entry without a path');
    }
  }
  for (const f of fixtures) {
    const e = byPath.get(f);
    if (e === undefined) g2(f, 0, `fixture not listed in ${MANIFEST}`);
    else if (e.synthetic !== true) g2(f, 0, 'manifest entry lacks "synthetic": true');
    else if (typeof e.generator !== 'string' || e.generator === '') g2(f, 0, 'manifest entry names no generator');
    else if (e.sha256 !== sha256(state.read(f))) g2(f, 0, 'SHA-256 differs from the manifest');
  }
  for (const listed of byPath.keys()) {
    if (!all.has(listed)) g2(MANIFEST, 1, 'manifest lists a file that does not exist');
  }
}

/** Runs every rule over the changed files of one state (and G2 over the whole state). */
export function scanState(state: State, opts: ScanOptions): Finding[] {
  const out: Finding[] = [];
  const all = new Set(state.paths());
  let allow: AllowEntry[] = [];
  if (all.has(ALLOW_FILE)) {
    const parsed = parseAllow(state.read(ALLOW_FILE).toString('utf8'));
    allow = parsed.entries;
    for (const e of parsed.errors) {
      out.push({ rule: 'ALLOW', file: ALLOW_FILE, line: e.line, offset: null, sha: null, reason: e.reason, commit: state.label });
    }
  }
  const targets = (opts.changed ?? [...all]).filter((p) => all.has(p)).sort();
  // A deleted fixture is in `changed` but not in the state: it still triggers G2.
  const checkManifest = opts.changed === undefined || opts.changed.some((p) => p.startsWith(SYNTH));
  const fixturePaths = checkManifest ? [...all].filter((p) => p.startsWith(SYNTH)) : [];
  state.prefetch?.([...new Set([...targets, ...fixturePaths])].filter((p) => state.size(p) <= MAX_CONTENT_SCAN));
  for (const p of targets) scanFile(p, state, opts, allow, out);
  if (checkManifest) manifestRule(state, all, opts, out);
  return out;
}

export function memoryState(files: Record<string, string | Buffer>, label: string | null = null): State {
  const map = new Map(Object.entries(files).map(([p, c]) => [p, Buffer.isBuffer(c) ? c : Buffer.from(c, 'utf8')]));
  return {
    label,
    paths: () => [...map.keys()],
    size: (p) => map.get(p)?.length ?? 0,
    read: (p) => map.get(p) ?? Buffer.alloc(0),
  };
}

// ------------------------------------------------------------------ git

function git(root: string, args: string[], input?: string): Buffer {
  // Paths are literal, never pathspec magic.
  const r = spawnSync('git', ['--literal-pathspecs', '-C', root, ...args], { input, maxBuffer: 1024 * MIB });
  if (r.error) throw r.error;
  if (r.status !== 0) {
    throw new Error(`git ${args[0]} exited ${r.status}: ${r.stderr.toString('utf8').trim()}`);
  }
  return r.stdout;
}

function gitOk(root: string, args: string[]): boolean {
  return spawnSync('git', ['-C', root, ...args], { stdio: 'ignore' }).status === 0;
}

function nulRecords(buf: Buffer): string[] {
  return buf
    .toString('utf8')
    .split('\0')
    .filter((s) => s !== '');
}

/** Reads many blobs through one `git cat-file --batch` call per BATCH_BYTES of content. */
function readBlobs(root: string, wanted: { sha: string; size: number }[], into: Map<string, Buffer>): void {
  let batch: string[] = [];
  let bytes = 0;
  const flush = (): void => {
    if (batch.length === 0) return;
    const out = git(root, ['cat-file', '--batch'], batch.join('\n') + '\n');
    let at = 0;
    for (const sha of batch) {
      const nl = out.indexOf(0x0a, at);
      const header = out.toString('utf8', at, nl).split(' ');
      if (header[0] !== sha || header[1] !== 'blob') throw new Error(`git cat-file --batch: unexpected answer for ${sha}`);
      const size = Number(header[2]);
      into.set(sha, out.subarray(nl + 1, nl + 1 + size));
      at = nl + 1 + size + 1;
    }
    batch = [];
    bytes = 0;
  };
  const queued = new Set<string>();
  for (const w of wanted) {
    if (into.has(w.sha) || queued.has(w.sha)) continue;
    if (bytes + w.size > BATCH_BYTES) flush();
    batch.push(w.sha);
    queued.add(w.sha);
    bytes += w.size;
  }
  flush();
}

function blobState(root: string, label: string | null, blobs: Map<string, { sha: string; size: number }>): State {
  const cache = new Map<string, Buffer>();
  return {
    label,
    paths: () => [...blobs.keys()],
    size: (p) => blobs.get(p)?.size ?? 0,
    prefetch: (paths) =>
      readBlobs(
        root,
        paths.flatMap((p) => blobs.get(p) ?? []),
        cache,
      ),
    read: (p) => {
      const b = blobs.get(p);
      if (b === undefined) return Buffer.alloc(0);
      if (!cache.has(b.sha)) readBlobs(root, [b], cache);
      return cache.get(b.sha) as Buffer;
    },
  };
}

/** Adds a path, failing closed when two names decode to the same string (names that are not UTF-8). */
function setOnce<V>(map: Map<string, V>, p: string, v: V): void {
  if (map.has(p)) throw new Error('two file names that are not valid UTF-8 decode to the same text; rename them to scan this tree');
  map.set(p, v);
}

/** A commit's blobs; with `paths`, only those paths plus the fixtures and .guard-allow, which every scan reads. */
function treeState(root: string, rev: string, paths?: string[]): State {
  const commit = git(root, ['rev-parse', '--verify', '--end-of-options', `${rev}^{commit}`])
    .toString('utf8')
    .trim();
  // A name that is not UTF-8 decodes with U+FFFD and no longer works as a pathspec: list the whole tree then.
  const limited = paths !== undefined && paths.length <= 1000 && !paths.some((p) => p.includes('�'));
  const limit = limited ? ['--', ...paths, SYNTH, ALLOW_FILE] : [];
  const blobs = new Map<string, { sha: string; size: number }>();
  const others = new Set<string>();
  for (const rec of nulRecords(git(root, ['ls-tree', '-r', '-z', '-l', '--full-tree', commit, ...limit]))) {
    const tab = rec.indexOf('\t');
    const [, type, sha, size] = rec.slice(0, tab).split(/\s+/);
    if (type === 'blob') setOnce(blobs, rec.slice(tab + 1), { sha, size: Number(size) });
    else others.add(rec.slice(tab + 1));
  }
  return { ...blobState(root, commit, blobs), others };
}

function indexState(root: string): State {
  const shaOf = new Map<string, string>();
  for (const rec of nulRecords(git(root, ['ls-files', '-s', '-z']))) {
    const tab = rec.indexOf('\t');
    const [mode, sha] = rec.slice(0, tab).split(/\s+/);
    if (mode !== '160000') setOnce(shaOf, rec.slice(tab + 1), sha);
  }
  const unique = [...new Set(shaOf.values())];
  const sizes = new Map<string, number>();
  if (unique.length > 0) {
    for (const line of git(root, ['cat-file', '--batch-check'], unique.join('\n') + '\n')
      .toString('utf8')
      .split('\n')) {
      const [sha, , size] = line.split(' ');
      if (sha) sizes.set(sha, Number(size));
    }
  }
  const blobs = new Map([...shaOf].map(([p, sha]) => [p, { sha, size: sizes.get(sha) ?? 0 }]));
  return blobState(root, null, blobs);
}

/** Paths a commit adds, changes or deletes against its first parent; deletions only trigger G2. */
function changedIn(root: string, commit: string): { changed: string[]; deleted: Set<string> } {
  const fields = nulRecords(
    git(root, [
      'diff-tree',
      '-r',
      '-z',
      '--root',
      '--no-commit-id',
      '--no-renames',
      '--diff-filter=ACMRTD',
      '--name-status',
      '--diff-merges=first-parent',
      commit,
    ]),
  );
  const changed: string[] = [];
  const deleted = new Set<string>();
  for (let i = 0; i + 1 < fields.length; i += 2) {
    changed.push(fields[i + 1]);
    if (fields[i] === 'D') deleted.add(fields[i + 1]);
  }
  return { changed, deleted };
}

function scanCommits(root: string, commits: string[], opts: Omit<ScanOptions, 'changed'>): Finding[] {
  const out: Finding[] = [];
  const allowSeen = new Set<string>();
  for (const c of commits) {
    const { changed, deleted } = changedIn(root, c);
    if (changed.length === 0) continue;
    const state = treeState(root, c, changed);
    const present = new Set(state.paths());
    // Every added or changed file must be read; one that cannot be found fails closed (REQ-HRN-012).
    if (changed.some((p) => !deleted.has(p) && !present.has(p) && !state.others?.has(p))) {
      throw new Error(`commit ${c.slice(0, 12)}: a changed file could not be read from its tree`);
    }
    for (const f of scanState(state, { ...opts, changed })) {
      // A bad .guard-allow entry is reported once, not once per commit that carries it.
      if (f.rule === 'ALLOW') {
        const key = `${f.line}\t${f.reason}`;
        if (allowSeen.has(key)) continue;
        allowSeen.add(key);
      }
      out.push(f);
    }
  }
  return out;
}

/** Commits oldest first. `revs` are user-given revisions; `--end-of-options` keeps them from being read as options. */
function revList(root: string, revs: string[], tail: string[] = []): string[] {
  return git(root, ['rev-list', '--reverse', '--end-of-options', ...revs, ...tail])
    .toString('utf8')
    .split('\n')
    .filter((s) => s !== '');
}

// ------------------------------------------------------------------ CLI

interface Args {
  mode: 'staged' | 'pre-push' | 'range' | 'tree' | 'hook' | 'help';
  via?: 'agy' | 'claude' | 'cursor';
  range?: string;
  ref?: string;
  remote?: string;
  counts: boolean;
}

function parseViaValue(v: string | undefined): 'agy' | 'claude' | 'cursor' {
  if (v === 'agy' || v === 'claude' || v === 'cursor') return v;
  throw new UsageError('--via needs agy, claude or cursor');
}

function parseArgs(argv: string[]): Args {
  let mode: Args['mode'] | undefined;
  const a: Partial<Args> = { counts: false };
  const setMode = (m: Args['mode']): void => {
    if (mode !== undefined) throw new UsageError('give exactly one mode');
    mode = m;
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith('--via=')) {
      a.via = parseViaValue(arg.slice('--via='.length));
      continue;
    }
    switch (arg) {
      case '--help':
      case '-h':
        return { mode: 'help', counts: false };
      case '--staged':
        setMode('staged');
        break;
      case '--tree':
        setMode('tree');
        break;
      case '--hook':
        setMode('hook');
        break;
      case '--via':
        a.via = parseViaValue(argv[++i]);
        break;
      case '--counts':
        a.counts = true;
        break;
      case '--range': {
        setMode('range');
        const v = argv[++i];
        const m = v === undefined || v.includes('...') ? null : /^(\S+?)\.\.(\S+)$/.exec(v);
        if (m === null || m[1].startsWith('-') || m[2].startsWith('-')) {
          throw new UsageError('--range needs <base>..<head>, neither starting with "-"');
        }
        a.range = v;
        break;
      }
      case '--ref': {
        const v = argv[++i];
        if (v === undefined || v.startsWith('-')) throw new UsageError('--ref needs a revision');
        a.ref = v;
        break;
      }
      case '--pre-push':
        setMode('pre-push');
        // git passes the remote name and URL; only the name is used.
        // For `git push <url>`, git passes the URL as the name; main() checks it against `git remote`.
        if (argv[i + 1] !== undefined && !argv[i + 1].startsWith('-')) a.remote = argv[++i];
        if (argv[i + 1] !== undefined && !argv[i + 1].startsWith('-')) i += 1;
        break;
      default:
        throw new UsageError(`unknown argument: ${arg}`);
    }
  }
  if (mode === undefined && a.via === 'agy') mode = 'hook';
  if (mode === undefined) throw new UsageError('give a mode');
  if (a.via !== undefined && mode !== 'hook') throw new UsageError('--via goes with --hook');
  if (a.ref !== undefined && mode !== 'tree') throw new UsageError('--ref goes with --tree');
  return { ...a, mode } as Args;
}

function corpusPathsFrom(env: Record<string, string | undefined>): string[] {
  const v = env[CORPUS_VAR];
  if (v === undefined || v.trim() === '') return [];
  return v
    .split(path.delimiter)
    .filter((s) => s.trim() !== '')
    .map((s) => path.resolve(s).replace(/[\\/]+$/, ''));
}

function readDenylist(root: string): string[] {
  const dirs: string[] = [];
  const seenDirs = new Set<string>();
  const addDir = (dir: string): void => {
    const resolved = path.resolve(dir);
    let key = resolved;
    try {
      key = fs.realpathSync(resolved);
    } catch {
      // Directory may not resolve via realpath; fall back to resolved path.
    }
    if (process.platform === 'win32') key = key.toLowerCase();
    if (!seenDirs.has(key)) {
      seenDirs.add(key);
      dirs.push(resolved);
    }
  };

  const common = gitCommonDir(root);
  if (common !== null && path.basename(common).toLowerCase() === '.git') {
    addDir(path.dirname(common));
  }
  addDir(root);

  const terms = new Set<string>();
  for (const dir of dirs) {
    const p = path.join(dir, DENYLIST_FILE);
    if (fs.existsSync(p)) {
      for (const term of parseDenylist(fs.readFileSync(p, 'utf8'))) {
        terms.add(term);
      }
    }
  }
  return [...terms];
}

function formatFinding(f: Finding): string {
  const where = f.line > 0 ? `${f.file}:${f.line}` : f.file;
  const match = f.sha !== null ? ` (sha256:${f.sha}, offset ${f.offset})` : f.offset !== null ? ` (offset ${f.offset})` : '';
  const commit = f.commit !== null ? ` [commit ${f.commit.slice(0, 12)}]` : '';
  return `ERROR ${where} ${f.rule} ${f.reason}${match}${commit}`;
}

function report(findings: Finding[], counts: boolean, reproduce: string, write: (s: string) => void): number {
  if (counts) {
    const tally = new Map<string, number>();
    for (const f of findings) {
      const k = `${f.rule}\t${f.file}`;
      tally.set(k, (tally.get(k) ?? 0) + 1);
    }
    for (const [k, n] of [...tally].sort()) {
      const [rule, file] = k.split('\t');
      write(`${rule}\t${n}\t${file}\n`);
    }
  } else {
    for (const f of findings) write(formatFinding(f) + '\n');
  }
  if (findings.length === 0) {
    write('corpus-guard: clean\n');
    return 0;
  }
  const perRule = new Map<string, number>();
  for (const f of findings) perRule.set(f.rule, (perRule.get(f.rule) ?? 0) + 1);
  const files = new Set(findings.map((f) => f.file)).size;
  const rules = [...perRule]
    .sort()
    .map(([r, n]) => `${r} ${n}`)
    .join(', ');
  write(
    `corpus-guard: ${findings.length} findings in ${files} files (${rules}). ` +
      `Rules: research 7141-5 section 8.2, RFC-0005 REQ-HRN-017 and REQ-HRN-029 to 040. ` +
      `Fix the file, or for G4, G5 and G6 add a ${ALLOW_FILE} entry with a reason. ` +
      `Reproduce: ${reproduce}\n`,
  );
  return 1;
}

function blockResult(message: string): HookResult {
  return {
    exitCode: 2,
    stdout: JSON.stringify({ permission: 'deny', user_message: message, agent_message: message }) + '\n',
    stderr: message + '\n',
  };
}

function findRoot(start: string): string {
  let dir = path.resolve(start);
  for (;;) {
    if (fs.existsSync(path.join(dir, '.git'))) return dir;
    const up = path.dirname(dir);
    if (up === dir) return path.resolve(start);
    dir = up;
  }
}

/**
 * Agent-hook mode (REQ-HRN-007): blocks a write or edit that would put a
 * transcript-shaped file outside fixtures/synthetic/. Reads Claude Code and
 * Cursor PreToolUse input; exit 2 blocks in both, and Cursor also reads the
 * `permission` JSON. Any error blocks (fails closed, REQ-HRN-012).
 */
export function runHook(stdin: string, env: Record<string, string | undefined>, via?: 'agy' | 'claude' | 'cursor'): HookResult {
  try {
    const raw = parseJsonObject(stdin);
    if (via === 'claude' && 'cursor_version' in raw) return { exitCode: 0, stdout: '', stderr: '' };
    const ti = raw.tool_input ?? raw.toolInput;
    if (ti === null || typeof ti !== 'object' || Array.isArray(ti)) throw new Error('hook input has no tool_input');
    const t = ti as Record<string, unknown>;
    const filePath = t.file_path ?? t.filePath ?? t.path;
    if (typeof filePath !== 'string' || filePath === '') throw new Error('tool_input has no file_path');
    const parts: string[] = [];
    // A Write carries the whole new file; an Edit only fragments of it.
    const wholeFile = typeof t.content === 'string' || typeof t.contents === 'string';
    for (const k of ['content', 'new_string', 'newString', 'contents']) if (typeof t[k] === 'string') parts.push(t[k] as string);
    if (Array.isArray(t.edits)) {
      for (const e of t.edits) {
        if (e === null || typeof e !== 'object') continue;
        const item = e as { new_string?: unknown; newString?: unknown };
        if (typeof item.new_string === 'string') parts.push(item.new_string);
        if (typeof item.newString === 'string') parts.push(item.newString);
      }
    }
    const wsFirst = Array.isArray(raw.workspace_roots) && typeof raw.workspace_roots[0] === 'string' ? raw.workspace_roots[0] : '';
    const nonEmpty = (v: unknown): string => (typeof v === 'string' && v !== '' ? v : '');
    const base =
      nonEmpty(raw.cwd) ||
      nonEmpty(wsFirst) ||
      nonEmpty(raw.workspaceRoot) ||
      nonEmpty(env.CLAUDE_PROJECT_DIR) ||
      nonEmpty(env.CURSOR_PROJECT_DIR) ||
      process.cwd();
    const root = findRoot(base);
    const rel = path.relative(root, path.resolve(base, filePath));
    if (rel === '' || rel.startsWith('..') || path.isAbsolute(rel)) return { exitCode: 0, stdout: '', stderr: '' };
    const p = rel.split(path.sep).join('/');
    const buf = Buffer.from(parts.join('\n'), 'utf8');

    const out: Finding[] = [];
    const ctx: FileCtx = { file: p, display: p, commit: null, allow: [], out, note: '' };
    const g1 = g1Path(p);
    if (g1 !== null) add(ctx, 'G1', 0, null, null, g1);
    shapeRules(ctx, splitLines(buf));
    if (wholeFile && p.startsWith(SYNTH) && /\.jsonl$/i.test(p) && buf.length > 0 && !VALUE_MARKER_RE.test(buf.toString('latin1')) && out.length === 0) {
      add(ctx, 'G3', 1, 0, null, 'transcript fixture without the synthetic marker in its designated field');
    }
    if (out.length === 0) return { exitCode: 0, stdout: '', stderr: '' };
    const first = out[0];
    const where = first.line > 0 ? `${p}:${first.line}` : p;
    return blockResult(
      `corpus-guard blocked the write to ${where}: ${first.rule} ${first.reason} (REQ-HRN-007; ${out.length} findings). ` +
        'Transcripts live only in fixtures/synthetic/, synthetic and marked (D7141-010).',
    );
  } catch (e) {
    return blockResult(`corpus-guard blocked the call: internal error: ${sanitizeErrorMessage(e)} (fails closed, REQ-HRN-012)`);
  }
}

/**
 * Antigravity hook mode (`--via agy`, REQ-HRN-287, REQ-HRN-274): blocks a
 * `write_file` or `edit_file` call with exit 0 and `{"decision":"deny","reason":"..."}`,
 * catching any internal error at top level so workspace hooks fail closed.
 */
export function runAgyHook(stdin: string, env: Record<string, string | undefined>): HookResult {
  try {
    const input = normalizeAgyInput(stdin);
    if (input.toolCall === null || input.filePath === '') {
      throw new Error('hook input has no toolCall Path');
    }
    const t = input.toolArgs;
    const parts: string[] = [];
    const wholeFile = (typeof t.Content === 'string' && t.Append !== true) || typeof t.content === 'string' || typeof t.contents === 'string';
    for (const k of ['Content', 'Replacement', 'content', 'new_string', 'newString', 'contents']) {
      if (typeof t[k] === 'string') parts.push(t[k] as string);
    }
    for (const listKey of ['Edits', 'edits']) {
      const edits = t[listKey];
      if (!Array.isArray(edits)) continue;
      for (const e of edits) {
        if (e === null || typeof e !== 'object') continue;
        const item = e as { Replacement?: unknown; new_string?: unknown; newString?: unknown };
        if (typeof item.Replacement === 'string') parts.push(item.Replacement);
        if (typeof item.new_string === 'string') parts.push(item.new_string);
        if (typeof item.newString === 'string') parts.push(item.newString);
      }
    }
    const base = input.cwd !== '' ? input.cwd : (env.CLAUDE_PROJECT_DIR ?? process.cwd());
    const root = findRoot(base);
    const rel = path.relative(root, path.resolve(base, input.filePath));
    if (rel === '' || rel.startsWith('..') || path.isAbsolute(rel)) return agyAllow();
    const p = rel.split(path.sep).join('/');
    const buf = Buffer.from(parts.join('\n'), 'utf8');

    const out: Finding[] = [];
    const ctx: FileCtx = { file: p, display: p, commit: null, allow: [], out, note: '' };
    const g1 = g1Path(p);
    if (g1 !== null) add(ctx, 'G1', 0, null, null, g1);
    shapeRules(ctx, splitLines(buf));
    if (wholeFile && p.startsWith(SYNTH) && /\.jsonl$/i.test(p) && buf.length > 0 && !VALUE_MARKER_RE.test(buf.toString('latin1')) && out.length === 0) {
      add(ctx, 'G3', 1, 0, null, 'transcript fixture without the synthetic marker in its designated field');
    }
    if (out.length === 0) return agyAllow();
    const first = out[0];
    const where = first.line > 0 ? `${p}:${first.line}` : p;
    return agyDeny(
      `corpus-guard blocked the write to ${where}: ${first.rule} ${first.reason} (REQ-HRN-007, REQ-HRN-274; ${out.length} findings). ` +
        'Transcripts live only in fixtures/synthetic/, synthetic and marked (D7141-010).',
    );
  } catch (e) {
    return agyInternalErrorDeny('corpus-guard', e);
  }
}

export function main(
  argv: string[],
  env: Record<string, string | undefined>,
  readStdin: () => string,
  write: (s: string) => void,
  writeErr: (s: string) => void,
): number {
  let args: Args;
  try {
    args = parseArgs(argv);
  } catch (e) {
    if (hasViaAgy(argv)) {
      const r = agyInternalErrorDeny('corpus-guard', e);
      write(r.stdout);
      writeErr(r.stderr);
      return r.exitCode;
    }
    if (e instanceof UsageError) {
      writeErr(`corpus-guard: ${e.message}\n\n${USAGE}`);
      return 2;
    }
    throw e;
  }
  if (args.mode === 'help') {
    write(USAGE);
    return 0;
  }
  if (args.mode === 'hook' && args.via === 'agy') {
    let r: HookResult;
    try {
      r = runAgyHook(readStdin(), env);
    } catch (e) {
      r = agyInternalErrorDeny('corpus-guard', e);
    }
    write(r.stdout);
    writeErr(r.stderr);
    return r.exitCode;
  }
  if (args.mode === 'hook') {
    let stdin: string;
    try {
      stdin = readStdin();
    } catch {
      stdin = '';
    }
    const r = runHook(stdin, env, args.via);
    write(r.stdout);
    writeErr(r.stderr);
    return r.exitCode;
  }
  try {
    const root = git(process.cwd(), ['rev-parse', '--show-toplevel']).toString('utf8').trim();
    const opts = { repoRoot: root, denylist: readDenylist(root), corpusPaths: corpusPathsFrom(env) };
    let findings: Finding[];
    let reproduce = SELF;
    if (args.mode === 'staged') {
      const state = indexState(root);
      const changed = gitOk(root, ['rev-parse', '--verify', '-q', 'HEAD'])
        ? nulRecords(git(root, ['diff', '--cached', '-z', '--name-only', '--no-renames', '--diff-filter=ACMRTD']))
        : state.paths();
      findings = scanState(state, { ...opts, changed });
      reproduce += ' --staged';
    } else if (args.mode === 'tree') {
      const ref = args.ref ?? 'HEAD';
      findings = scanState(treeState(root, ref), opts);
      reproduce += args.ref !== undefined ? ` --tree --ref ${args.ref}` : ' --tree';
    } else if (args.mode === 'range') {
      findings = scanCommits(root, revList(root, [args.range as string]), opts);
      reproduce += ` --range ${args.range}`;
    } else {
      const commits: string[] = [];
      const remotes = git(root, ['remote'])
        .toString('utf8')
        .split('\n')
        .filter((s) => s !== '');
      const remotesArg = args.remote !== undefined && remotes.includes(args.remote) ? `--remotes=${args.remote}` : '--remotes';
      for (const line of readStdin().split('\n')) {
        if (line.trim() === '') continue;
        const [, localSha, , remoteSha] = line.trim().split(/\s+/);
        if (localSha === undefined || remoteSha === undefined || !OBJECT_ID.test(localSha) || !OBJECT_ID.test(remoteSha)) {
          throw new Error('pre-push input is not "<local ref> <local sha> <remote ref> <remote sha>" lines');
        }
        if (ZERO_SHA.test(localSha)) continue; // a deletion pushes no content
        const known = !ZERO_SHA.test(remoteSha) && gitOk(root, ['cat-file', '-e', `${remoteSha}^{commit}`]);
        // A new branch, or a remote head this clone lacks: every commit not on the remote.
        const list = known
          ? revList(root, [`${remoteSha}..${localSha}`])
          : git(root, ['rev-list', '--reverse', localSha, '--not', remotesArg])
              .toString('utf8')
              .split('\n')
              .filter((s) => s !== '');
        for (const c of list) if (!commits.includes(c)) commits.push(c);
      }
      findings = scanCommits(root, commits, opts);
      reproduce += ' --pre-push (with the same refs on stdin)';
    }
    if (args.counts) reproduce += ' --counts';
    return report(findings, args.counts, reproduce, write);
  } catch (e) {
    writeErr(`corpus-guard: internal error: ${sanitizeErrorMessage(e)} (fails closed, REQ-HRN-012)\n`);
    return 3;
  }
}

if (import.meta.main === undefined) {
  // A Node that strips types but predates import.meta.main would otherwise exit 0 unchecked.
  const message = 'corpus-guard: needs Node 24.2 or later (import.meta.main); fails closed (REQ-HRN-012)';
  if (hasViaAgy(process.argv.slice(2))) {
    const r = agyInternalErrorDeny('corpus-guard', new Error('Node 24.2 or later is needed (import.meta.main missing)'));
    process.stdout.write(r.stdout);
    process.exitCode = 0;
  } else if (process.argv.includes('--hook')) {
    // Agent hooks block only on exit 2 (Claude Code) or a deny (Cursor).
    const r = blockResult(message);
    process.stdout.write(r.stdout);
    process.stderr.write(r.stderr);
    process.exitCode = 2;
  } else {
    process.stderr.write(message + '\n');
    process.exitCode = 3;
  }
} else if (import.meta.main) {
  process.exitCode = main(
    process.argv.slice(2),
    process.env,
    () => fs.readFileSync(0, 'utf8'),
    (s) => process.stdout.write(s),
    (s) => process.stderr.write(s),
  );
}
