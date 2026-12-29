// Strict inline RFC YAML frontmatter parser and disallowed code-point helpers (RFC-0040 REQ-GOV-060, REQ-GOV-061, REQ-GOV-062).

import { isUtf8 } from 'node:buffer';

export type RfcStatus = 'Proposed' | 'Accepted' | 'Implemented' | 'Rejected' | 'Superseded';
export type RfcTarget = 'v0.0' | 'v0.1' | 'v0.2';

export type FrontmatterDiagnostic = {
  file: string;
  line: number;
  column: number;
  key?: string;
  code: string;
  severity: 'error' | 'warning';
  message: string;
  owner: string;
  fix: string;
};

export type ParsedFrontmatter = {
  rfc: string;
  status: RfcStatus;
  accepted_date?: string;
  accepted_by?: string;
  created: string;
  version: string;
  target: string[];
  description: string;
  authors: string[];
  requires: string[];
  supersedes: string[];
  superseded_by: string[];
  raw: Map<string, string | string[]>;
  keyLines: Map<string, number>;
  endLine: number;
  bodyStartOffset: number;
  newline: '\n' | '\r\n';
};

export type FrontmatterParseOptions = {
  file?: string;
  filenameRfc?: string;
};

export type FrontmatterParseResult =
  | { ok: true; frontmatter: ParsedFrontmatter; warnings: FrontmatterDiagnostic[] }
  | { ok: false; diagnostics: FrontmatterDiagnostic[] };

const OWNER = 'RFC author';
const RERUN = 'and rerun npm run governance:sync -- --check.';
const MAX_HEADER_BYTES = 16_384;
const MAX_HEADER_LINES = 256;
const SCAN_BYTE_CAP = 65_536;
const SCAN_LINE_CAP = 1024;

const VALID_STATUSES: ReadonlySet<string> = new Set<RfcStatus>(['Proposed', 'Accepted', 'Implemented', 'Rejected', 'Superseded']);
const VALID_TARGETS: ReadonlySet<string> = new Set<RfcTarget>(['v0.0', 'v0.1', 'v0.2']);
const REQUIRED_KEYS = ['rfc', 'status', 'created', 'version', 'target', 'description', 'authors', 'requires', 'supersedes', 'superseded_by'] as const;
const KNOWN_KEYS: ReadonlySet<string> = new Set([...REQUIRED_KEYS, 'accepted_date', 'accepted_by']);
const QUOTED_SCALAR_KEYS: ReadonlySet<string> = new Set(['rfc', 'accepted_date', 'created', 'version', 'description']);
const PLAIN_SCALAR_KEYS: ReadonlySet<string> = new Set(['status', 'accepted_by']);
const QUOTED_LIST_KEYS: ReadonlySet<string> = new Set(['authors', 'requires', 'supersedes', 'superseded_by']);
const BLOCK_LIST_KEYS: ReadonlySet<string> = new Set(['target', 'authors', 'requires', 'supersedes', 'superseded_by']);

const FOUR_DIGIT_RE = /^\d{4}$/;
const DECISION_ID_RE = /^D[0-9a-f]{4}-\d{3}$/;
const VERSION_RE = /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/;
const CALENDAR_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const KEY_LINE_RE = /^([A-Za-z_][A-Za-z0-9_-]*):(.*)$/;
const NESTED_KEY_RE = /^ +[A-Za-z_][A-Za-z0-9_-]*\s*:/;
const FORBIDDEN_SCALAR_START: ReadonlySet<string> = new Set(["'", '&', '*', '!', '|', '>', '{', '}', '[', ']', '#']);

function isDisallowedCodePoint(cp: number): boolean {
  return (
    (cp >= 0x0000 && cp <= 0x001f) ||
    (cp >= 0x007f && cp <= 0x009f) ||
    cp === 0x061c ||
    (cp >= 0x200b && cp <= 0x200f) ||
    (cp >= 0x2028 && cp <= 0x202e) ||
    (cp >= 0x2060 && cp <= 0x2069) ||
    cp === 0xfeff
  );
}

/** Returns the first RFC-0007 REQ-HRN-108 disallowed code point in `text`, or `undefined`. */
export function findDisallowedCodePoint(text: string): { index: number; codePoint: number; hex: string } | undefined {
  for (let i = 0; i < text.length; ) {
    const cp = text.codePointAt(i);
    if (cp === undefined) break;
    if (isDisallowedCodePoint(cp)) return { index: i, codePoint: cp, hex: `U+${cp.toString(16).toUpperCase().padStart(4, '0')}` };
    i += cp > 0xffff ? 2 : 1;
  }
  return undefined;
}

/** True when `text` holds any RFC-0007 REQ-HRN-108 disallowed code point. */
export function hasDisallowedCodePoint(text: string): boolean {
  return findDisallowedCodePoint(text) !== undefined;
}

/** Strips every RFC-0007 REQ-HRN-108 disallowed code point from `text`. */
export function stripDisallowedCodePoints(text: string): string {
  if (!hasDisallowedCodePoint(text)) return text;
  let out = '';
  for (let i = 0; i < text.length; ) {
    const cp = text.codePointAt(i);
    if (cp === undefined) break;
    const step = cp > 0xffff ? 2 : 1;
    if (!isDisallowedCodePoint(cp)) out += text.slice(i, i + step);
    i += step;
  }
  return out;
}

/** Validates a strict ISO calendar date `YYYY-MM-DD`, rejecting non-existent dates such as Feb 30 or non-leap Feb 29. */
export function isValidCalendarDate(value: string): boolean {
  const m = CALENDAR_DATE_RE.exec(value);
  if (!m) return false;
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const dt = new Date(Date.UTC(year, month - 1, day));
  return dt.getUTCFullYear() === year && dt.getUTCMonth() === month - 1 && dt.getUTCDate() === day;
}

/** Linear O(n) detector for inline `[label](target)` and reference `[label][ref]` Markdown links. */
function hasMarkdownLink(text: string): boolean {
  const lastCloseParen = text.lastIndexOf(')');
  const lastCloseBracket = text.lastIndexOf(']');
  let openBracket = -1;
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] === '[') {
      openBracket = i;
    } else if (text[i] === ']') {
      if (openBracket !== -1 && i > openBracket + 1) {
        const next = text[i + 1];
        if (next === '(' && lastCloseParen > i + 2 && text.indexOf(')', i + 2) > i + 2) return true;
        if (next === '[' && lastCloseBracket >= i + 2) return true;
      }
      openBracket = -1;
    }
  }
  return false;
}

type ParseFailure = { ok: false; columnOffset: number; code: string; message: string; fix: string };
type ScalarParseResult = { ok: true; value: string } | ParseFailure;
type ListParseResult = { ok: true; items: string[] } | ParseFailure;

const failParse = (columnOffset: number, code: string, message: string, fix: string): ParseFailure => ({ ok: false, columnOffset, code, message, fix });

const FORBIDDEN_STARTS: ReadonlyMap<string, readonly [string, string, string]> = new Map([
  ["'", ['single-quote-disallowed', 'Single-quoted YAML strings are forbidden in RFC frontmatter.', `Replace single quotes with double quotes ${RERUN}`]],
  ['&', ['yaml-anchor-disallowed', 'YAML anchors (&) are forbidden in RFC frontmatter.', `Remove YAML anchors ${RERUN}`]],
  ['*', ['yaml-alias-disallowed', 'YAML aliases (*) are forbidden in RFC frontmatter.', `Remove YAML aliases and write explicit values ${RERUN}`]],
  ['!', ['yaml-tag-disallowed', 'YAML tags (!) are forbidden in RFC frontmatter.', `Remove explicit YAML tags ${RERUN}`]],
  ['|', ['yaml-block-scalar-disallowed', 'YAML block scalars (|) are forbidden in RFC frontmatter.', `Write a single-line double-quoted string ${RERUN}`]],
  ['>', ['yaml-block-scalar-disallowed', 'YAML block scalars (>) are forbidden in RFC frontmatter.', `Write a single-line double-quoted string ${RERUN}`]],
  ['{', ['yaml-flow-mapping-disallowed', 'YAML flow mappings ({}) are forbidden in RFC frontmatter.', `Use the flat 12-key RFC schema ${RERUN}`]],
  ['}', ['yaml-flow-mapping-disallowed', 'YAML flow mappings ({}) are forbidden in RFC frontmatter.', `Use the flat 12-key RFC schema ${RERUN}`]],
  ['#', ['comment-disallowed', 'YAML # comments are forbidden in RFC frontmatter.', `Remove # comments from frontmatter ${RERUN}`]],
]);

function checkForbiddenStart(ch: string, columnOffset: number): ParseFailure | undefined {
  const entry = FORBIDDEN_STARTS.get(ch);
  return entry === undefined ? undefined : failParse(columnOffset, entry[0], entry[1], entry[2]);
}

function checkTrailing(rest: string, col: number): ParseFailure | undefined {
  if (rest.length === 0) return undefined;
  if (rest.trimStart().startsWith('#')) {
    return failParse(col, 'comment-disallowed', 'Trailing YAML # comments are forbidden in RFC frontmatter.', `Remove trailing comments ${RERUN}`);
  }
  return failParse(col, 'trailing-characters', 'Unexpected trailing characters on frontmatter line.', `Remove trailing characters ${RERUN}`);
}

function parseDoubleQuoted(raw: string): ScalarParseResult {
  if (raw.length === 0) return failParse(0, 'empty-key-value', 'Expected a double-quoted string value.', `Supply a double-quoted string ${RERUN}`);
  const forbidden = checkForbiddenStart(raw[0], 0);
  if (forbidden !== undefined) return forbidden;
  if (raw[0] !== '"') {
    return failParse(0, 'unquoted-string', 'String field must be double-quoted to prevent YAML coercion.', `Wrap the value in double quotes ${RERUN}`);
  }
  let out = '';
  for (let i = 1; i < raw.length; i += 1) {
    const ch = raw[i];
    if (ch === '\\') {
      const next = raw[i + 1];
      if (next !== '"' && next !== '\\') {
        return failParse(i, 'invalid-escape', 'Unsupported escape sequence; only \\" and \\\\ are permitted.', `Keep only \\" and \\\\ escapes ${RERUN}`);
      }
      out += next;
      i += 1;
    } else if (ch === '"') {
      const trailing = checkTrailing(raw.slice(i + 1), i + 1);
      return trailing ?? { ok: true, value: out };
    } else {
      out += ch;
    }
  }
  return failParse(0, 'unclosed-quote', 'Unclosed double-quoted string in RFC frontmatter.', `Close the double-quoted string on the same line ${RERUN}`);
}

function parsePlainScalar(raw: string): ScalarParseResult {
  if (raw.length === 0) return failParse(0, 'empty-key-value', 'Expected a plain scalar value.', `Supply a valid plain scalar ${RERUN}`);
  const forbidden = checkForbiddenStart(raw[0], 0);
  if (forbidden !== undefined) return forbidden;
  if (raw[0] === '"') return failParse(0, 'unexpected-quote', 'Expected an unquoted plain scalar value.', `Remove quotes around this scalar ${RERUN}`);
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (ch === '#') return failParse(i, 'comment-disallowed', 'YAML # comments are forbidden in RFC frontmatter.', `Remove # comments ${RERUN}`);
    if (ch === ' ') {
      if (raw.slice(i).trimStart().startsWith('#')) {
        return failParse(i, 'comment-disallowed', 'Trailing YAML # comments are forbidden in RFC frontmatter.', `Remove trailing comments ${RERUN}`);
      }
      return failParse(i, 'invalid-plain-scalar', 'Unexpected whitespace in plain scalar value.', `Write a single plain scalar token ${RERUN}`);
    }
    if (FORBIDDEN_SCALAR_START.has(ch) || ch === '"') {
      return failParse(i, 'syntax-error', 'Disallowed YAML syntax character in plain scalar value.', `Write a valid plain scalar ${RERUN}`);
    }
  }
  return { ok: true, value: raw };
}

function parseInlineList(raw: string, itemKind: 'quoted' | 'plain'): ListParseResult {
  if (raw.length === 0) return failParse(0, 'empty-key-value', 'Expected an inline YAML list value.', `Write [] or a 2-space block list ${RERUN}`);
  const forbidden = checkForbiddenStart(raw[0], 0);
  if (forbidden !== undefined) return forbidden;
  if (raw[0] !== '[') return failParse(0, 'expected-list', 'Expected a YAML list (inline [...] or 2-space block list).', `Format as a YAML list ${RERUN}`);

  const items: string[] = [];
  let i = 1;
  while (i < raw.length && raw[i] === ' ') i += 1;
  if (i < raw.length && raw[i] === ']') return checkTrailing(raw.slice(i + 1), i + 1) ?? { ok: true, items };

  while (i < raw.length) {
    while (i < raw.length && raw[i] === ' ') i += 1;
    if (i >= raw.length) return failParse(0, 'unclosed-list', 'Unclosed inline YAML list.', `Close the inline list with ] ${RERUN}`);
    const itemForbidden = checkForbiddenStart(raw[i], i);
    if (itemForbidden !== undefined) return itemForbidden;
    if (raw[i] === ']' || raw[i] === ',') {
      return failParse(i, 'invalid-list-syntax', 'Unexpected comma or empty entry in inline YAML list.', `Remove empty entries or trailing commas ${RERUN}`);
    }
    if (itemKind === 'quoted') {
      if (raw[i] !== '"') return failParse(i, 'unquoted-string', 'Inline list item must be double-quoted.', `Double-quote each list item ${RERUN}`);
      let val = '';
      let closed = false;
      const startIdx = i;
      for (i += 1; i < raw.length; i += 1) {
        const ch = raw[i];
        if (ch === '\\') {
          const next = raw[i + 1];
          if (next !== '"' && next !== '\\') {
            return failParse(i, 'invalid-escape', 'Unsupported escape sequence; only \\" and \\\\ are permitted.', `Keep only \\" and \\\\ escapes ${RERUN}`);
          }
          val += next;
          i += 1;
        } else if (ch === '"') {
          closed = true;
          i += 1;
          break;
        } else {
          val += ch;
        }
      }
      if (!closed) return failParse(startIdx, 'unclosed-quote', 'Unclosed double-quoted item in inline list.', `Close the double quote ${RERUN}`);
      items.push(val);
    } else {
      if (raw[i] === '"') return failParse(i, 'unexpected-quote', 'Expected plain scalar tokens in inline target list.', `Write unquoted targets ${RERUN}`);
      const startIdx = i;
      while (i < raw.length && raw[i] !== ',' && raw[i] !== ']' && raw[i] !== ' ') {
        const ch = raw[i];
        if (FORBIDDEN_SCALAR_START.has(ch) || ch === '"') {
          const isHash = ch === '#';
          return failParse(
            i,
            isHash ? 'comment-disallowed' : 'syntax-error',
            isHash ? 'YAML # comments are forbidden in RFC frontmatter.' : 'Disallowed YAML syntax character inside inline list item.',
            `Write clean plain scalar items ${RERUN}`,
          );
        }
        i += 1;
      }
      items.push(raw.slice(startIdx, i));
    }

    while (i < raw.length && raw[i] === ' ') i += 1;
    if (i < raw.length && raw[i] === ',') {
      i += 1;
      continue;
    }
    if (i < raw.length && raw[i] === ']') return checkTrailing(raw.slice(i + 1), i + 1) ?? { ok: true, items };
    const isHash = raw[i] === '#';
    return failParse(
      i,
      isHash ? 'comment-disallowed' : 'invalid-list-syntax',
      isHash ? 'YAML # comments are forbidden in RFC frontmatter.' : 'Expected comma or ] in inline YAML list.',
      `Separate inline list items with commas and close with ] ${RERUN}`,
    );
  }
  return failParse(0, 'unclosed-list', 'Unclosed inline YAML list.', `Close the inline list with ] ${RERUN}`);
}

/** Parses and validates a strict inline RFC YAML frontmatter block (RFC-0040 REQ-GOV-060, REQ-GOV-061, REQ-GOV-062). */
export function parseFrontmatter(input: string | Buffer, options?: FrontmatterParseOptions): FrontmatterParseResult {
  const file = options?.file && options.file.length > 0 ? options.file : 'rfcs/unknown.md';
  const errors: FrontmatterDiagnostic[] = [];
  const warnings: FrontmatterDiagnostic[] = [];

  const push = (severity: 'error' | 'warning', line: number, column: number, code: string, message: string, fix: string, key?: string): void => {
    const diag: FrontmatterDiagnostic = { file, line, column, code, severity, message, owner: OWNER, fix };
    if (key !== undefined) diag.key = key;
    (severity === 'error' ? errors : warnings).push(diag);
  };
  const err = (line: number, column: number, code: string, message: string, fix: string, key?: string): void =>
    push('error', line, column, code, message, fix, key);

  let text: string;
  if (Buffer.isBuffer(input)) {
    if (input.length >= 3 && input[0] === 0xef && input[1] === 0xbb && input[2] === 0xbf) {
      err(1, 1, 'utf8-bom', 'UTF-8 BOM is forbidden before RFC YAML frontmatter.', `Save ${file} as UTF-8 without BOM ${RERUN}`);
      return { ok: false, diagnostics: errors };
    }
    if (!isUtf8(input)) {
      err(1, 1, 'utf8-invalid', 'RFC file contains invalid UTF-8 byte sequences.', `Re-encode ${file} as valid UTF-8 ${RERUN}`);
      return { ok: false, diagnostics: errors };
    }
    text = input.toString('utf8');
  } else {
    if (input.startsWith('\uFEFF')) {
      err(1, 1, 'utf8-bom', 'UTF-8 BOM is forbidden before RFC YAML frontmatter.', `Remove leading BOM from ${file} ${RERUN}`);
      return { ok: false, diagnostics: errors };
    }
    text = input;
  }

  let newline: '\n' | '\r\n';
  let offset: number;
  if (text.startsWith('---\r\n')) {
    newline = '\r\n';
    offset = 5;
  } else if (text.startsWith('---\n')) {
    newline = '\n';
    offset = 4;
  } else {
    err(1, 1, 'missing-delimiter', 'RFC frontmatter must begin at byte 0 with --- followed by LF or CRLF.', `Start ${file} at line 1 with --- ${RERUN}`);
    return { ok: false, diagnostics: errors };
  }

  const headerLines: Array<{ line: number; text: string }> = [];
  let lineNum = 1;
  let endLine = -1;
  let bodyStartOffset = -1;
  let totalBytes = Buffer.byteLength(text.slice(0, offset), 'utf8');

  while (offset < text.length) {
    lineNum += 1;
    const nlIdx = text.indexOf('\n', offset);
    const nextOffset = nlIdx === -1 ? text.length : nlIdx + 1;
    const rawLine = nlIdx === -1 ? text.slice(offset) : nlIdx > offset && text[nlIdx - 1] === '\r' ? text.slice(offset, nlIdx - 1) : text.slice(offset, nlIdx);
    totalBytes += Buffer.byteLength(text.slice(offset, nextOffset), 'utf8');

    if (rawLine === '---') {
      endLine = lineNum;
      bodyStartOffset = nextOffset;
      break;
    }
    headerLines.push({ line: lineNum, text: rawLine });
    offset = nextOffset;
    if (lineNum > SCAN_LINE_CAP || totalBytes > SCAN_BYTE_CAP) break;
  }

  if (endLine === -1) {
    if (lineNum > MAX_HEADER_LINES) {
      err(
        MAX_HEADER_LINES + 1,
        1,
        'header-too-many-lines',
        `RFC frontmatter exceeds ${MAX_HEADER_LINES} lines.`,
        `Keep frontmatter <= ${MAX_HEADER_LINES} lines in ${file} ${RERUN}`,
      );
    } else if (totalBytes > MAX_HEADER_BYTES) {
      err(
        Math.max(1, lineNum),
        1,
        'header-too-large',
        `RFC frontmatter exceeds ${MAX_HEADER_BYTES} UTF-8 bytes.`,
        `Keep frontmatter <= ${MAX_HEADER_BYTES} bytes in ${file} ${RERUN}`,
      );
    } else {
      err(1, 1, 'unclosed-delimiter', 'RFC frontmatter is missing its closing --- delimiter line.', `Close frontmatter in ${file} with --- ${RERUN}`);
    }
    return { ok: false, diagnostics: errors };
  }
  if (endLine > MAX_HEADER_LINES) {
    err(endLine, 1, 'header-too-many-lines', `RFC frontmatter spans ${endLine} lines (limit ${MAX_HEADER_LINES}).`, `Shorten frontmatter in ${file} ${RERUN}`);
    return { ok: false, diagnostics: errors };
  }
  if (totalBytes > MAX_HEADER_BYTES) {
    err(
      endLine,
      1,
      'header-too-large',
      `RFC frontmatter spans ${totalBytes} UTF-8 bytes (limit ${MAX_HEADER_BYTES}).`,
      `Shorten frontmatter in ${file} ${RERUN}`,
    );
    return { ok: false, diagnostics: errors };
  }

  const raw = new Map<string, string | string[]>();
  const keyLines = new Map<string, number>();
  let currentListKey: string | null = null;
  let currentListKeyLine = 0;
  let currentListItems: string[] = [];

  const flushBlockList = (): void => {
    if (currentListKey === null) return;
    if (currentListItems.length === 0) {
      err(
        currentListKeyLine,
        1,
        'empty-key-value',
        `Block list key "${currentListKey}" has zero items; write [].`,
        `Use "${currentListKey}: []" or add items in ${file} ${RERUN}`,
        currentListKey,
      );
    } else {
      raw.set(currentListKey, currentListItems);
    }
    currentListKey = null;
    currentListKeyLine = 0;
    currentListItems = [];
  };

  for (const { line, text: lineText } of headerLines) {
    const badCp = findDisallowedCodePoint(lineText);
    if (badCp !== undefined) {
      err(
        line,
        badCp.index + 1,
        'disallowed-code-point',
        `Disallowed RFC-0007 REQ-HRN-108 code point ${badCp.hex} in frontmatter.`,
        `Remove ${badCp.hex} on line ${line} of ${file} ${RERUN}`,
      );
      continue;
    }
    if (lineText.trim() === '') {
      err(line, 1, 'blank-line', 'Blank lines are forbidden inside RFC YAML frontmatter.', `Remove blank line ${line} in ${file} ${RERUN}`);
      continue;
    }
    if (lineText.trimStart().startsWith('#')) {
      err(
        line,
        lineText.indexOf('#') + 1,
        'comment-disallowed',
        'YAML # comments are forbidden inside RFC frontmatter.',
        `Remove comment on line ${line} of ${file} ${RERUN}`,
      );
      continue;
    }

    if (lineText.startsWith(' ')) {
      if (NESTED_KEY_RE.test(lineText)) {
        err(
          line,
          1,
          'nested-mapping',
          'Nested YAML mappings are forbidden in RFC frontmatter.',
          `Flatten frontmatter in ${file} to the 12-key schema ${RERUN}`,
        );
        continue;
      }
      if (!lineText.startsWith('  - ')) {
        err(
          line,
          1,
          'invalid-list-indent',
          'Block list items must use exactly 2-space indentation followed by "- ".',
          `Indent line ${line} in ${file} with "  - " ${RERUN}`,
        );
        continue;
      }
      if (currentListKey === null) {
        err(line, 1, 'unexpected-list-item', 'Block list item has no preceding list key.', `Place list item under a valid list key in ${file} ${RERUN}`);
        continue;
      }
      const parsedItem = currentListKey === 'target' ? parsePlainScalar(lineText.slice(4)) : parseDoubleQuoted(lineText.slice(4));
      if (!parsedItem.ok) {
        err(line, 5 + parsedItem.columnOffset, parsedItem.code, parsedItem.message, parsedItem.fix, currentListKey);
        continue;
      }
      currentListItems.push(parsedItem.value);
      continue;
    }

    flushBlockList();
    const m = KEY_LINE_RE.exec(lineText);
    if (!m) {
      err(line, 1, 'syntax-error', 'Invalid frontmatter line; expected "key: value".', `Repair line ${line} of ${file} ${RERUN}`);
      continue;
    }
    const [, key, afterColon] = m;
    if (!KNOWN_KEYS.has(key)) {
      err(
        line,
        1,
        'unknown-key',
        'Unrecognized frontmatter key outside the closed 12-key RFC schema.',
        `Remove unrecognized key on line ${line} of ${file} (omit title, decisions, not_for) ${RERUN}`,
      );
      continue;
    }
    if (keyLines.has(key)) {
      err(line, 1, 'duplicate-key', `Duplicate frontmatter key "${key}".`, `Remove duplicate "${key}" on line ${line} of ${file} ${RERUN}`, key);
      continue;
    }
    keyLines.set(key, line);

    if (afterColon === '') {
      if (BLOCK_LIST_KEYS.has(key)) {
        currentListKey = key;
        currentListKeyLine = line;
        currentListItems = [];
      } else {
        err(
          line,
          key.length + 2,
          'empty-key-value',
          `Scalar frontmatter key "${key}" cannot be empty.`,
          `Provide a value for "${key}" in ${file} ${RERUN}`,
          key,
        );
      }
      continue;
    }
    if (!afterColon.startsWith(' ')) {
      err(
        line,
        key.length + 2,
        'syntax-error',
        `Missing space after colon for key "${key}".`,
        `Add one space after "${key}:" on line ${line} of ${file} ${RERUN}`,
        key,
      );
      continue;
    }

    const valRaw = afterColon.slice(1);
    const valCol = key.length + 3;
    if (valRaw.trim() === '') {
      err(line, valCol, 'empty-key-value', `Frontmatter key "${key}" cannot have an empty value.`, `Provide a value for "${key}" in ${file} ${RERUN}`, key);
      continue;
    }
    if (QUOTED_SCALAR_KEYS.has(key)) {
      const res = parseDoubleQuoted(valRaw);
      if (!res.ok) err(line, valCol + res.columnOffset, res.code, res.message, res.fix, key);
      else raw.set(key, res.value);
    } else if (PLAIN_SCALAR_KEYS.has(key)) {
      const res = parsePlainScalar(valRaw);
      if (!res.ok) err(line, valCol + res.columnOffset, res.code, res.message, res.fix, key);
      else raw.set(key, res.value);
    } else if (key === 'target') {
      const res = valRaw.startsWith('[') ? parseInlineList(valRaw, 'plain') : parsePlainScalar(valRaw);
      if (!res.ok) err(line, valCol + res.columnOffset, res.code, res.message, res.fix, key);
      else raw.set(key, 'items' in res ? res.items : res.value);
    } else if (QUOTED_LIST_KEYS.has(key)) {
      const res = parseInlineList(valRaw, 'quoted');
      if (!res.ok) err(line, valCol + res.columnOffset, res.code, res.message, res.fix, key);
      else raw.set(key, res.items);
    }
  }

  flushBlockList();
  if (errors.length > 0) return { ok: false, diagnostics: errors };

  // Semantic schema validation (REQ-GOV-060, REQ-GOV-062)
  const keyLine = (k: string): number => keyLines.get(k) ?? 1;
  for (const reqKey of REQUIRED_KEYS) {
    if (!raw.has(reqKey)) err(1, 1, 'missing-key', `Required frontmatter key "${reqKey}" is missing.`, `Add "${reqKey}" to ${file} ${RERUN}`, reqKey);
  }

  const rfcVal = raw.get('rfc');
  const statusVal = raw.get('status');
  const createdVal = raw.get('created');
  const versionVal = raw.get('version');
  const targetVal = raw.get('target');
  const descVal = raw.get('description');
  const authorsVal = raw.get('authors');
  const acceptedDateVal = raw.get('accepted_date');
  const acceptedByVal = raw.get('accepted_by');

  const statusValid = typeof statusVal === 'string' && VALID_STATUSES.has(statusVal);
  if (statusVal !== undefined && !statusValid) {
    err(
      keyLine('status'),
      1,
      'invalid-status',
      'Frontmatter "status" must be Proposed, Accepted, Implemented, Rejected, or Superseded.',
      `Fix "status" in ${file} ${RERUN}`,
      'status',
    );
  }
  const status = (statusValid ? statusVal : 'Proposed') as RfcStatus;
  const isArchived = statusValid && (status === 'Rejected' || status === 'Superseded');

  if (typeof rfcVal === 'string') {
    if (!FOUR_DIGIT_RE.test(rfcVal)) {
      err(keyLine('rfc'), 1, 'invalid-rfc', 'Frontmatter "rfc" must be a double-quoted 4-digit RFC number.', `Fix "rfc" in ${file} ${RERUN}`, 'rfc');
    } else if (options?.filenameRfc !== undefined && rfcVal !== options.filenameRfc) {
      err(
        keyLine('rfc'),
        1,
        'filename-mismatch',
        `Frontmatter "rfc" does not match filename prefix ${options.filenameRfc}.`,
        `Align "rfc" in ${file} ${RERUN}`,
        'rfc',
      );
    }
  }

  const hasAccDate = acceptedDateVal !== undefined;
  const hasAccBy = acceptedByVal !== undefined;
  if (statusValid) {
    if (status === 'Proposed' || status === 'Rejected') {
      if (hasAccDate)
        err(
          keyLine('accepted_date'),
          1,
          'forbidden-accepted-field',
          `"accepted_date" is forbidden when status is ${status}.`,
          `Remove "accepted_date" in ${file} ${RERUN}`,
          'accepted_date',
        );
      if (hasAccBy)
        err(
          keyLine('accepted_by'),
          1,
          'forbidden-accepted-field',
          `"accepted_by" is forbidden when status is ${status}.`,
          `Remove "accepted_by" in ${file} ${RERUN}`,
          'accepted_by',
        );
    } else if (status === 'Accepted' || status === 'Implemented') {
      if (!hasAccDate)
        err(
          keyLine('status'),
          1,
          'missing-accepted-field',
          `"accepted_date" is required when status is ${status}.`,
          `Add "accepted_date" in ${file} ${RERUN}`,
          'accepted_date',
        );
      if (!hasAccBy)
        err(
          keyLine('status'),
          1,
          'missing-accepted-field',
          `"accepted_by" is required when status is ${status}.`,
          `Add "accepted_by" in ${file} ${RERUN}`,
          'accepted_by',
        );
    } else if (status === 'Superseded' && hasAccDate !== hasAccBy) {
      const missing = hasAccDate ? 'accepted_by' : 'accepted_date';
      err(
        keyLine(hasAccDate ? 'accepted_date' : 'accepted_by'),
        1,
        'unpaired-accepted-field',
        `On Superseded RFCs, "accepted_date" and "accepted_by" must be paired (missing "${missing}").`,
        `Provide both or omit both in ${file} ${RERUN}`,
        missing,
      );
    }
  }

  if (typeof acceptedDateVal === 'string' && !isValidCalendarDate(acceptedDateVal)) {
    err(
      keyLine('accepted_date'),
      1,
      'invalid-date',
      '"accepted_date" must be a valid YYYY-MM-DD calendar date.',
      `Fix "accepted_date" in ${file} ${RERUN}`,
      'accepted_date',
    );
  }
  if (typeof acceptedByVal === 'string' && !DECISION_ID_RE.test(acceptedByVal)) {
    err(keyLine('accepted_by'), 1, 'invalid-decision-id', '"accepted_by" must match D<sid4>-<nnn>.', `Fix "accepted_by" in ${file} ${RERUN}`, 'accepted_by');
  }
  if (typeof createdVal === 'string' && !isValidCalendarDate(createdVal)) {
    err(keyLine('created'), 1, 'invalid-date', '"created" must be a valid YYYY-MM-DD calendar date.', `Fix "created" in ${file} ${RERUN}`, 'created');
  }
  if (typeof versionVal === 'string' && !VERSION_RE.test(versionVal)) {
    err(
      keyLine('version'),
      1,
      'invalid-version',
      '"version" must match "<major>.<minor>" with no leading zeros.',
      `Fix "version" in ${file} ${RERUN}`,
      'version',
    );
  }

  const targetArr: string[] = typeof targetVal === 'string' ? [targetVal] : Array.isArray(targetVal) ? targetVal : [];
  if (targetVal !== undefined) {
    if (targetArr.length === 0) {
      err(keyLine('target'), 1, 'empty-target', '"target" must list at least one target version.', `Specify v0.0, v0.1, or v0.2 in ${file} ${RERUN}`, 'target');
    } else {
      const seen = new Set<string>();
      for (const tok of targetArr) {
        if (seen.has(tok)) {
          err(keyLine('target'), 1, 'duplicate-target', '"target" must not contain duplicate entries.', `Deduplicate "target" in ${file} ${RERUN}`, 'target');
          break;
        }
        seen.add(tok);
        if (!VALID_TARGETS.has(tok)) {
          push(
            isArchived ? 'warning' : 'error',
            keyLine('target'),
            1,
            'invalid-target',
            '"target" contains a token outside (v0.0, v0.1, v0.2).',
            `Use v0.0, v0.1, or v0.2 in ${file} ${RERUN}`,
            'target',
          );
        }
      }
    }
  }

  if (typeof descVal === 'string') {
    if (descVal.length < 10 || descVal.length > 250) {
      push(
        isArchived ? 'warning' : 'error',
        keyLine('description'),
        1,
        'description-length',
        `"description" length (${descVal.length}) must be 10–250 UTF-16 code units.`,
        `Adjust "description" in ${file} ${RERUN}`,
        'description',
      );
    }
    if (descVal.includes('<') || descVal.includes('>')) {
      err(
        keyLine('description'),
        1,
        'description-html',
        '"description" must not contain < or >.',
        `Remove angle brackets from "description" in ${file} ${RERUN}`,
        'description',
      );
    }
    if (hasMarkdownLink(descVal)) {
      err(
        keyLine('description'),
        1,
        'description-markdown-link',
        '"description" must be plain text without Markdown links.',
        `Remove Markdown links from "description" in ${file} ${RERUN}`,
        'description',
      );
    }
    const badDesc = findDisallowedCodePoint(descVal);
    if (badDesc !== undefined) {
      err(
        keyLine('description'),
        1,
        'disallowed-code-point',
        `"description" contains disallowed code point ${badDesc.hex}.`,
        `Remove ${badDesc.hex} from "description" in ${file} ${RERUN}`,
        'description',
      );
    }
  }

  if (Array.isArray(authorsVal)) {
    if (authorsVal.length === 0)
      err(keyLine('authors'), 1, 'empty-authors', '"authors" must contain at least one entry.', `Add an author to ${file} ${RERUN}`, 'authors');
    for (const item of authorsVal) {
      if (item.length < 1 || item.length > 200) {
        err(
          keyLine('authors'),
          1,
          'author-length',
          `Author entry length (${item.length}) must be 1–200 UTF-16 code units.`,
          `Keep each author 1–200 chars in ${file} ${RERUN}`,
          'authors',
        );
      }
      const badAuthor = findDisallowedCodePoint(item);
      if (badAuthor !== undefined) {
        err(
          keyLine('authors'),
          1,
          'disallowed-code-point',
          `"authors" contains disallowed code point ${badAuthor.hex}.`,
          `Remove ${badAuthor.hex} from "authors" in ${file} ${RERUN}`,
          'authors',
        );
      }
    }
  }

  const checkRfcRefs = (key: 'requires' | 'supersedes' | 'superseded_by'): string[] => {
    const value = raw.get(key);
    if (!Array.isArray(value)) return [];
    for (const item of value) {
      if (!FOUR_DIGIT_RE.test(item)) {
        err(
          keyLine(key),
          1,
          'invalid-rfc-ref',
          `"${key}" items must be double-quoted 4-digit RFC numbers.`,
          `Format "${key}" entries as 4-digit strings in ${file} ${RERUN}`,
          key,
        );
      }
    }
    return value;
  };
  const requires = checkRfcRefs('requires');
  const supersedes = checkRfcRefs('supersedes');
  const supersededBy = checkRfcRefs('superseded_by');

  if (errors.length > 0) return { ok: false, diagnostics: errors };

  const frontmatter: ParsedFrontmatter = {
    rfc: rfcVal as string,
    status,
    created: createdVal as string,
    version: versionVal as string,
    target: targetArr,
    description: descVal as string,
    authors: authorsVal as string[],
    requires,
    supersedes,
    superseded_by: supersededBy,
    raw,
    keyLines,
    endLine,
    bodyStartOffset,
    newline,
  };
  if (typeof acceptedDateVal === 'string') frontmatter.accepted_date = acceptedDateVal;
  if (typeof acceptedByVal === 'string') frontmatter.accepted_by = acceptedByVal;

  return { ok: true, frontmatter, warnings };
}
