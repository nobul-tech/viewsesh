// Shared zero-dependency P11 privacy/secret/envelope/control/bidi detector,
// T8 ANSI/control/bidi sanitizer, and diagnostic redactor
// (RFC-0041 REQ-ISS-007, REQ-ISS-015(6); RFC-0007 REQ-HRN-108; RFC-0004 T8; D1062-005).
//
// Zero-dependency acyclic leaf helper (Node built-ins only; no external packages).
// Every finding is strictly zero-echo (never embeds matched secrets, emails,
// usernames, raw control chars, or raw bidi/invisible characters in messages).

import { createHash } from 'node:crypto';

export type P11FindingKind = 'email' | 'home-path' | 'secret' | 'transcript-envelope' | 'control-char' | 'invisible-bidi';

export interface P11Finding {
  kind: P11FindingKind;
  line: number;
  offset: number;
  sha: string;
  codePoint?: string;
  message: string;
}

/** Exact 24 RFC-0007 REQ-HRN-108 invisible, directional and line-separator code points (D1062-005). */
export const DISALLOWED_INVISIBLE_BIDI_CODEPOINTS: readonly number[] = [
  0x061c, 0x200b, 0x200c, 0x200d, 0x200e, 0x200f, 0x2028, 0x2029, 0x202a, 0x202b, 0x202c, 0x202d, 0x202e, 0x2060, 0x2061, 0x2062, 0x2063, 0x2064, 0x2065,
  0x2066, 0x2067, 0x2068, 0x2069, 0xfeff,
] as const;

export const DISALLOWED_INVISIBLE_BIDI_SET: ReadonlySet<number> = new Set(DISALLOWED_INVISIBLE_BIDI_CODEPOINTS);

const ALLOWED_EXACT_EMAILS: ReadonlySet<string> = new Set(['info@nobul.tech', 'jose@nobul.tech']);
const ALLOWED_EMAIL_DOMAINS: readonly string[] = ['users.noreply.github.com', 'example.com', 'example.org', 'example.net'];
const ALLOWED_EMAIL_TLDS: ReadonlySet<string> = new Set(['test', 'invalid', 'example', 'localhost']);
const RESERVED_USERS: ReadonlySet<string> = new Set(['fixture-user', 'shared', 'public', 'default']);

const SEP = String.raw`\\{0,3}/`;
const NAME = String.raw`([^\s/\\"'<>\x60(),;:*?|]+)`;
const UNIX_HOME_RE = new RegExp(
  `(?<![A-Za-z0-9._~-])(?:${SEP}(?:mnt|cygdrive))?(?:${SEP}[A-Za-z])?` +
    String.raw`(?:${SEP}System${SEP}Volumes${SEP}Data|${SEP}Volumes${SEP}[^/\\\s"']+)?` +
    `${SEP}(?:Users|home|var${SEP}home)${SEP}${NAME}`,
  'gi',
);
const WSL_HOME_RE = new RegExp(String.raw`/{2}wsl(?:\.localhost|\$)/[^/\s]+/(?:home|Users)/${NAME}`, 'gi');
const WIN_HOME_RE = new RegExp(String.raw`(?<![A-Za-z0-9])[A-Za-z](?::|%3A)(?:\\{1,4}|/)Users(?:\\{1,4}|/)${NAME}`, 'gi');
const UNC_HOME_RE = new RegExp(String.raw`(?<![A-Za-z0-9])\\{2,8}[^\\\s"'/]+(?:\\{1,4}[^\\\s"'/]+){0,4}\\{1,4}(?:home|Users)\\{1,4}${NAME}`, 'gi');
const REMOTE_HOME_RE = new RegExp(String.raw`vscode-remote:/{2}[^/\s]+/(?:home|Users)/${NAME}`, 'gi');
const HOME_HINT_RE = /users|home/i;
const HOME_CHECKS: readonly { re: RegExp; canMatch: (s: string, hasSlash: boolean, hasBackslash: boolean) => boolean }[] = [
  { re: UNIX_HOME_RE, canMatch: (_s, hasSlash) => hasSlash },
  { re: WIN_HOME_RE, canMatch: (s) => s.includes(':') || s.includes('%') },
  { re: UNC_HOME_RE, canMatch: (s, _hasSlash, hasBackslash) => hasBackslash && s.includes('\\\\') },
  { re: REMOTE_HOME_RE, canMatch: (s, hasSlash) => hasSlash && s.includes('//') && s.includes(':') },
  { re: WSL_HOME_RE, canMatch: (s, hasSlash) => hasSlash && s.includes('//') },
];

const EMAIL_RE = /(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})(?![A-Za-z0-9-])/g;

const SECRET_CHECKS: readonly { re: RegExp; canMatch: (s: string) => boolean }[] = [
  { re: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/g, canMatch: (s) => s.includes('-----BEGIN ') },
  {
    re: /(?<![A-Za-z0-9_])(?:gh[pousr]_|github_pat_)[A-Za-z0-9_]{4,}/g,
    canMatch: (s) => s.includes('_') && (s.includes('gh') || s.includes('github_pat_')),
  },
  { re: /(?<![A-Za-z0-9_-])sk-(?:ant|proj)-[A-Za-z0-9_-]{4,}/g, canMatch: (s) => s.includes('sk-') },
  { re: /(?<![A-Za-z0-9])(?:AKIA|ASIA)[A-Za-z0-9]{16}(?![A-Za-z0-9])/g, canMatch: (s) => s.includes('AKIA') || s.includes('ASIA') },
  { re: /(?<![A-Za-z0-9_-])xox[baprs]-[A-Za-z0-9-]{4,}/g, canMatch: (s) => s.includes('xox') },
];

const SYNTHETIC_TOKEN_ALLOW = 'viewseshsynthetic';
const MARKER_VALUE = 'viewsesh-synthetic-fixture';
const MARKER_PATH = '/synthetic/viewsesh-fixture/';
const CC_MARKER_RE = /(?<!\\)"cwd"\s*:\s*"\/synthetic\/viewsesh-fixture\//;
const VALUE_MARKER_RE = /(?<!\\)"(?:viewsesh-synthetic-fixture"|\/synthetic\/viewsesh-fixture\/)/;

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
const OBJECT_KEYS: ReadonlySet<string> = new Set(['toolUseResult', 'payload']);
const KEY_RE = new RegExp(String.raw`\\*"(${ALL_KEYS.join('|')})\\*"\s*:\s*(\S?)`, 'g');
const ANY_KEY_RE = new RegExp(String.raw`\\*"(${[...ALL_KEYS, 'role'].join('|')})\\*"\s*:`);
const MAX_DEPTH = 12;
const MAX_SPAN = 4 * 1024 * 1024;
const MAX_BLOCK_LINES = 400;

function sha12(matched: string): string {
  return createHash('sha256').update(matched, 'utf8').digest('hex').slice(0, 12);
}

function formatCodePoint(cp: number): string {
  return `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`;
}

/** Disallowed C0 (including NUL and bare CR after CRLF->LF), DEL, and C1 control codes. */
function isDisallowedControlCode(code: number): boolean {
  if (code === 0x09 || code === 0x0a) return false;
  return (code >= 0x00 && code <= 0x1f) || (code >= 0x7f && code <= 0x9f);
}

function urlDecoded(text: string): string {
  if (!text.includes('%')) return text;
  let t = text;
  for (let i = 0; i < 3; i += 1) {
    const next = t.replace(/%(2F|5C|3A|2B|40|25)/gi, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)));
    if (next === t) break;
    t = next;
  }
  return t;
}

function isAllowedEmail(email: string, domain: string): boolean {
  const lowerEmail = email.toLowerCase();
  if (ALLOWED_EXACT_EMAILS.has(lowerEmail)) return true;
  const lowerDomain = domain.toLowerCase();
  const dotIdx = lowerDomain.lastIndexOf('.');
  const tld = dotIdx === -1 ? lowerDomain : lowerDomain.slice(dotIdx + 1);
  if (ALLOWED_EMAIL_TLDS.has(tld)) return true;
  return ALLOWED_EMAIL_DOMAINS.some((d) => lowerDomain === d || lowerDomain.endsWith(`.${d}`));
}

function isSyntheticHomeUser(rawUser: string): boolean {
  const user = rawUser.replace(/\.+$/, '');
  return user === '' || RESERVED_USERS.has(user.toLowerCase()) || /^[$%{[]/.test(user);
}

function isSyntheticSecretMatch(line: string, index: number, matched: string): boolean {
  if (matched.toLowerCase().includes(SYNTHETIC_TOKEN_ALLOW)) return true;
  let start = index;
  while (start > 0 && /[A-Za-z0-9_-]/.test(line[start - 1])) start -= 1;
  let end = index + matched.length;
  while (end < line.length && /[A-Za-z0-9_-]/.test(line[end])) end += 1;
  return line.slice(start, end).toLowerCase().includes(SYNTHETIC_TOKEN_ALLOW);
}

// ------------------------------------------------------------------ transcript envelope helpers

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function keysOn(text: string): Set<string> {
  const keys = new Set<string>();
  for (const m of text.matchAll(KEY_RE)) {
    const [, key, next] = m;
    if ((next === '{' || next === '[') && !OBJECT_KEYS.has(key)) continue;
    keys.add(key);
  }
  return keys;
}

function shapeOf(keys: Set<string>): string | null {
  if (CC_KEYS.filter((k) => keys.has(k)).length >= 3) return 'Claude Code';
  if (CODEX_KEYS.every((k) => keys.has(k))) return 'Codex';
  if (keys.has('step_index') && AGY_KEYS.filter((k) => k !== 'step_index' && keys.has(k)).length >= 2) return 'Antigravity';
  return null;
}

function hasMarker(text: string, shape: string): boolean {
  return shape === 'Claude Code' ? CC_MARKER_RE.test(text) : VALUE_MARKER_RE.test(text);
}

function ownKeys(o: Record<string, unknown>): Set<string> {
  const keys = new Set<string>();
  for (const [k, v] of Object.entries(o)) {
    if (!ALL_KEYS.includes(k)) continue;
    if (v !== null && typeof v === 'object' && !OBJECT_KEYS.has(k)) continue;
    keys.add(k);
  }
  return keys;
}

function objectShape(o: Record<string, unknown>): string | null {
  const shape = shapeOf(ownKeys(o));
  if (shape !== null) return shape;
  const k = Object.keys(o).sort();
  return k.length === 2 && k[0] === 'message' && k[1] === 'role' && typeof o.role === 'string' ? 'Cursor agent CLI' : null;
}

function recordMarked(rec: Record<string, unknown>, shape: string): boolean {
  if (shape === 'Claude Code') return typeof rec.cwd === 'string' && rec.cwd.startsWith(MARKER_PATH);
  const isMarker = (v: unknown): boolean => typeof v === 'string' && (v === MARKER_VALUE || v.startsWith(MARKER_PATH));
  for (const v of Object.values(rec)) {
    if (isMarker(v)) return true;
    if (v !== null && typeof v === 'object' && !Array.isArray(v) && Object.values(v).some(isMarker)) return true;
  }
  return false;
}

function bracketPairs(text: string): Map<number, number[]> {
  const pairs = new Map<number, number[]>();
  for (const [skipStrings, lineStartsInString] of [
    [true, false],
    [true, true],
    [false, false],
  ] as const) {
    const stack: number[] = [];
    let inString: boolean = lineStartsInString;
    for (let i = 0; i < text.length; i += 1) {
      const c = text[i];
      if (c === '\n') inString = lineStartsInString;
      if (inString) {
        if (c === '\\') i += 1;
        else if (c === '"') inString = false;
      } else if (skipStrings && c === '"') {
        inString = true;
      } else if (c === '{' || c === '[') {
        stack.push(i);
      } else if (c === '}' || c === ']') {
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

function walkJson(v: unknown, depth: number): string | null {
  if (depth > MAX_DEPTH) return shapeOf(keysOn(JSON.stringify(v) ?? ''));
  if (typeof v === 'string') return v.includes('"') && /[{[]/.test(v) ? unmarkedShape(v, depth + 1) : null;
  if (Array.isArray(v)) {
    for (const e of v) {
      const s = walkJson(e, depth + 1);
      if (s !== null) return s;
    }
    return null;
  }
  if (v !== null && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    const shape = objectShape(o);
    if (shape !== null && !recordMarked(o, shape)) return shape;
    for (const e of Object.values(o)) {
      const s = walkJson(e, depth + 1);
      if (s !== null) return s;
    }
  }
  return null;
}

function unmarkedShape(text: string, depth = 0): string | null {
  if (!text.includes('"') || !text.includes(':') || !ANY_KEY_RE.test(text)) return null;
  if (depth > MAX_DEPTH) return shapeOf(keysOn(text));
  let t = text.trim();
  if (t.startsWith('\ufeff')) t = t.slice(1);
  if (t.startsWith('{') || t.startsWith('[')) {
    const whole = parseJson(t);
    if (whole !== undefined) return walkJson(whole, depth);
  }
  let residual = '';
  let last = 0;
  const pairs = bracketPairs(t);
  const opens = [...pairs.keys()].sort((a, b) => a - b);
  let budget = 8 * t.length + 65_536;
  let exhausted = false;
  for (const i of opens) {
    if (i < last) continue;
    const closes = pairs.get(i);
    if (closes === undefined) continue;
    let parsed: { v: unknown; end: number } | null = null;
    for (const end of closes) {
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
    const s = walkJson(parsed.v, depth);
    if (s !== null) return s;
    residual += t.slice(last, i) + (t[i] === '{' ? '{}' : '[]');
    last = parsed.end + 1;
  }
  residual += t.slice(last);
  const shape = shapeOf(keysOn(residual));
  if (exhausted) return shape;
  return shape !== null && !hasMarker(residual, shape) ? shape : null;
}

// ------------------------------------------------------------------ public API

/** True when `text` (after CRLF->LF normalization) contains any disallowed C0/C1 control or 24-bidi code point. */
export function hasDisallowedControlOrBidi(text: string): boolean {
  const normalized = text.includes('\r') ? text.replace(/\r\n/g, '\n') : text;
  for (let i = 0; i < normalized.length; i += 1) {
    const code = normalized.charCodeAt(i);
    if (code >= 0x20 && code <= 0x7e) continue;
    if (isDisallowedControlCode(code) || (code >= 0x061c && DISALLOWED_INVISIBLE_BIDI_SET.has(code))) return true;
  }
  return false;
}

/**
 * Strips ANSI escape sequences (CSI, OSC, DCS/SOS/PM/APC, 2-byte ESC and 8-bit C1 forms),
 * normalizes CRLF to LF, and removes all disallowed C0/C1 control characters (including bare CR
 * and NUL) and all 24 RFC-0007 REQ-HRN-108 invisible/directional/line-separator code points (T8).
 */
export function stripAnsiAndT8(text: string): string {
  const normalized = text.includes('\r') ? text.replace(/\r\n/g, '\n') : text;
  const n = normalized.length;
  const out: string[] = [];

  for (let i = 0; i < n; ) {
    const code = normalized.charCodeAt(i);

    // 7-bit ESC sequences
    if (code === 0x1b) {
      if (i + 1 >= n) {
        i += 1;
        continue;
      }
      const next = normalized.charCodeAt(i + 1);
      // CSI: ESC [ params (0x30-0x3f) intermediates (0x20-0x2f) final (0x40-0x7e)
      if (next === 0x5b) {
        let j = i + 2;
        while (j < n && normalized.charCodeAt(j) >= 0x30 && normalized.charCodeAt(j) <= 0x3f) j += 1;
        while (j < n && normalized.charCodeAt(j) >= 0x20 && normalized.charCodeAt(j) <= 0x2f) j += 1;
        if (j < n && normalized.charCodeAt(j) >= 0x40 && normalized.charCodeAt(j) <= 0x7e) j += 1;
        i = j;
        continue;
      }
      // OSC (ESC ]) or DCS/SOS/PM/APC (ESC P / X / ^ / _)
      if (next === 0x5d || next === 0x50 || next === 0x58 || next === 0x5e || next === 0x5f) {
        let j = i + 2;
        while (j < n) {
          const c = normalized.charCodeAt(j);
          if (c === 0x07 || c === 0x9c) {
            j += 1;
            break;
          }
          if (c === 0x1b && j + 1 < n && normalized.charCodeAt(j + 1) === 0x5c) {
            j += 2;
            break;
          }
          if (c === 0x0a) break; // keep newline boundary
          j += 1;
        }
        i = j;
        continue;
      }
      // 2+ byte ESC sequence: intermediates 0x20-0x2f + final 0x30-0x7e
      if (next >= 0x20 && next <= 0x7e) {
        let j = i + 1;
        while (j < n && normalized.charCodeAt(j) >= 0x20 && normalized.charCodeAt(j) <= 0x2f) j += 1;
        if (j < n && normalized.charCodeAt(j) >= 0x30 && normalized.charCodeAt(j) <= 0x7e) j += 1;
        i = j;
        continue;
      }
      i += 1;
      continue;
    }

    // 8-bit C1 CSI (0x9b)
    if (code === 0x9b) {
      let j = i + 1;
      while (j < n && normalized.charCodeAt(j) >= 0x30 && normalized.charCodeAt(j) <= 0x3f) j += 1;
      while (j < n && normalized.charCodeAt(j) >= 0x20 && normalized.charCodeAt(j) <= 0x2f) j += 1;
      if (j < n && normalized.charCodeAt(j) >= 0x40 && normalized.charCodeAt(j) <= 0x7e) j += 1;
      i = j;
      continue;
    }

    // 8-bit C1 OSC/DCS/SOS/PM/APC
    if (code === 0x90 || code === 0x98 || code === 0x9d || code === 0x9e || code === 0x9f) {
      let j = i + 1;
      while (j < n) {
        const c = normalized.charCodeAt(j);
        if (c === 0x07 || c === 0x9c) {
          j += 1;
          break;
        }
        if (c === 0x1b && j + 1 < n && normalized.charCodeAt(j + 1) === 0x5c) {
          j += 2;
          break;
        }
        if (c === 0x0a) break;
        j += 1;
      }
      i = j;
      continue;
    }

    if (isDisallowedControlCode(code) || (code >= 0x061c && DISALLOWED_INVISIBLE_BIDI_SET.has(code))) {
      i += 1;
      continue;
    }

    let j = i + 1;
    while (j < n) {
      const c = normalized.charCodeAt(j);
      if (c >= 0x20 && c <= 0x7e) {
        j += 1;
        continue;
      }
      if (isDisallowedControlCode(c) || (c >= 0x061c && DISALLOWED_INVISIBLE_BIDI_SET.has(c))) break;
      j += 1;
    }
    out.push(normalized.slice(i, j));
    i = j;
  }

  return out.join('');
}

/**
 * Step 1 raw unstripped P11 scan (RFC-0041 REQ-ISS-007).
 * Normalizes CRLF to LF and reports every disallowed email, home-directory path,
 * secret prefix/PEM header, unmarked harness transcript envelope, disallowed C0/C1
 * control character (including NUL and bare CR), and 24-code-point invisible/bidi char
 * with strictly zero-echo messages and 12-hex SHA-256 prefixes.
 */
export function scanP11(text: string): P11Finding[] {
  const normalized = text.includes('\r') ? text.replace(/\r\n/g, '\n') : text;
  const rawLines = normalized.split('\n');
  const findings: P11Finding[] = [];
  const lineStarts: number[] = new Array(rawLines.length);
  const flaggedEnvelopeLines = new Set<number>();

  let bytePos = 0;
  let anyQuote = false;
  let anyColon = false;

  for (let idx = 0; idx < rawLines.length; idx += 1) {
    const line = rawLines[idx];
    const lineNo = idx + 1;
    const lineByteStart = bytePos;
    lineStarts[idx] = lineByteStart;

    // 1. Disallowed control characters and 24 invisible/bidi code points (char-code loop).
    let isAscii = true;
    for (let i = 0; i < line.length; i += 1) {
      const code = line.charCodeAt(i);
      if (code >= 0x20 && code <= 0x7e) continue;
      if (code > 0x7f) isAscii = false;
      if (code >= 0x061c && DISALLOWED_INVISIBLE_BIDI_SET.has(code)) {
        const ch = line[i];
        const hex = formatCodePoint(code);
        findings.push({
          kind: 'invisible-bidi',
          line: lineNo,
          offset: lineByteStart + Buffer.byteLength(line.slice(0, i), 'utf8'),
          sha: sha12(ch),
          codePoint: hex,
          message: `Disallowed invisible or directional Unicode character ${hex} (P11, REQ-HRN-108).`,
        });
      } else if (isDisallowedControlCode(code)) {
        const ch = line[i];
        const hex = formatCodePoint(code);
        findings.push({
          kind: 'control-char',
          line: lineNo,
          offset: lineByteStart + Buffer.byteLength(line.slice(0, i), 'utf8'),
          sha: sha12(ch),
          codePoint: hex,
          message: `Disallowed control character ${hex} (P11).`,
        });
      }
    }
    bytePos += (isAscii ? line.length : Buffer.byteLength(line, 'utf8')) + 1;

    // 2. Emails and home paths (raw line + URL-decoded view).
    const decoded = line.includes('%') ? urlDecoded(line) : line;
    const viewCount = decoded === line ? 1 : 2;
    let seenEmails: Set<string> | undefined;
    let seenUsers: Set<string> | undefined;

    for (let v = 0; v < viewCount; v += 1) {
      const view = v === 0 ? line : decoded;
      const isRaw = v === 0;

      if (view.includes('@') && view.includes('.')) {
        for (const m of view.matchAll(EMAIL_RE)) {
          const full = m[0];
          const domain = m[1];
          if (isAllowedEmail(full, domain)) continue;
          const lower = full.toLowerCase();
          if (seenEmails === undefined) seenEmails = new Set();
          if (seenEmails.has(lower)) continue;
          seenEmails.add(lower);
          const charIdx = isRaw ? (m.index ?? 0) : 0;
          findings.push({
            kind: 'email',
            line: lineNo,
            offset: lineByteStart + (isRaw ? Buffer.byteLength(line.slice(0, charIdx), 'utf8') : 0),
            sha: sha12(full),
            message: 'Disallowed email address outside allow-list (P11; use info@nobul.tech, jose@nobul.tech, @users.noreply.github.com, or RFC 2606 domains).',
          });
        }
      }

      const hasSlash = view.includes('/');
      const hasBackslash = view.includes('\\');
      if ((hasSlash || hasBackslash) && HOME_HINT_RE.test(view)) {
        for (const check of HOME_CHECKS) {
          if (!check.canMatch(view, hasSlash, hasBackslash)) continue;
          for (const m of view.matchAll(check.re)) {
            const rawUser = m[1];
            if (isSyntheticHomeUser(rawUser)) continue;
            const userKey = rawUser.replace(/\.+$/, '').toLowerCase();
            if (seenUsers === undefined) seenUsers = new Set();
            if (seenUsers.has(userKey)) continue;
            seenUsers.add(userKey);
            const charIdx = isRaw ? (m.index ?? 0) : 0;
            findings.push({
              kind: 'home-path',
              line: lineNo,
              offset: lineByteStart + (isRaw ? Buffer.byteLength(line.slice(0, charIdx), 'utf8') : 0),
              sha: sha12(m[0]),
              message: 'Disallowed home-directory path naming a user (P11; use /Users/<name>/ or fixture-user).',
            });
          }
        }
      }
    }

    // 3. Offline secret-prefix and PEM private key catalog.
    for (const check of SECRET_CHECKS) {
      if (!check.canMatch(line)) continue;
      for (const m of line.matchAll(check.re)) {
        const matched = m[0];
        const charIdx = m.index ?? 0;
        if (isSyntheticSecretMatch(line, charIdx, matched)) continue;
        findings.push({
          kind: 'secret',
          line: lineNo,
          offset: lineByteStart + Buffer.byteLength(line.slice(0, charIdx), 'utf8'),
          sha: sha12(matched),
          message: 'Disallowed secret token prefix or PEM private key header (P11).',
        });
      }
    }

    // 4. Single-line unmarked harness transcript envelopes.
    const lineHasQuote = line.includes('"');
    const lineHasColon = line.includes(':');
    if (lineHasQuote) anyQuote = true;
    if (lineHasColon) anyColon = true;
    if (lineHasQuote && lineHasColon) {
      const shape = unmarkedShape(line);
      if (shape !== null) {
        flaggedEnvelopeLines.add(lineNo);
        findings.push({
          kind: 'transcript-envelope',
          line: lineNo,
          offset: lineByteStart,
          sha: sha12(line),
          message: `Unmarked ${shape} transcript envelope detected (P11, REQ-HRN-031).`,
        });
      }
    }
  }

  // 5. Multi-line pretty-printed unmarked transcript envelopes.
  if (anyQuote && anyColon) {
    let i = 0;
    while (i < rawLines.length) {
      if (rawLines[i].trim() === '') {
        i += 1;
        continue;
      }
      let j = i;
      while (j < rawLines.length && rawLines[j].trim() !== '' && j - i < MAX_BLOCK_LINES) j += 1;
      if (j - i > 1) {
        let alreadyFlagged = false;
        let blockHasQuote = false;
        let blockHasColon = false;
        for (let k = i; k < j; k += 1) {
          if (flaggedEnvelopeLines.has(k + 1)) {
            alreadyFlagged = true;
            break;
          }
          if (!blockHasQuote && rawLines[k].includes('"')) blockHasQuote = true;
          if (!blockHasColon && rawLines[k].includes(':')) blockHasColon = true;
        }
        if (!alreadyFlagged && blockHasQuote && blockHasColon) {
          const blockText = rawLines.slice(i, j).join('\n');
          const shape = unmarkedShape(blockText);
          if (shape !== null) {
            findings.push({
              kind: 'transcript-envelope',
              line: i + 1,
              offset: lineStarts[i],
              sha: sha12(blockText),
              message: `Unmarked multi-line ${shape} transcript envelope detected (P11, REQ-HRN-031).`,
            });
          }
        }
      }
      i = j;
    }
  }

  return findings;
}

/**
 * Redacts ANSI/T8 control/bidi characters, disallowed secrets/PEM headers,
 * disallowed emails, and disallowed home-directory paths from `text` so
 * diagnostic output stays P11-safe.
 */
export function redactP11(text: string): string {
  let out = stripAnsiAndT8(text);

  for (const check of SECRET_CHECKS) {
    if (!check.canMatch(out)) continue;
    out = out.replace(check.re, (match: string, offset: number, whole: string) => (isSyntheticSecretMatch(whole, offset, match) ? match : '[redacted-secret]'));
  }

  if (out.includes('@') && out.includes('.')) {
    out = out.replace(EMAIL_RE, (match: string, domain: string) => (isAllowedEmail(match, domain) ? match : '[redacted-email]'));
  }

  const hasSlash = out.includes('/');
  const hasBackslash = out.includes('\\');
  if ((hasSlash || hasBackslash) && HOME_HINT_RE.test(out)) {
    for (const check of HOME_CHECKS) {
      if (!check.canMatch(out, hasSlash, hasBackslash)) continue;
      out = out.replace(check.re, (match: string, rawUser: string) => (isSyntheticHomeUser(rawUser) ? match : '[redacted-path]'));
    }
  }

  // Also redact URL-encoded email or home-path segments that survived raw regexes.
  if (out.includes('%') && /%40|%2F|%5C/i.test(out)) {
    const decoded = urlDecoded(out);
    if (decoded !== out) {
      const redactedDecoded = redactP11(decoded);
      if (redactedDecoded !== decoded) return redactedDecoded;
    }
  }

  return out;
}
