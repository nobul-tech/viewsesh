// Shared PR-body parser (RFC-0016 REQ-DLV-001, 002, 010, 011, 012; D65ce-020):
// the one heading grammar, HTML-comment stripper, near-match messages, section
// content checks, Test changes entries, doc review entries, compliance blocks
// and body-file flag helpers that every body-reading check imports.
// Specification until RFC-0016 lands: mission 65ce-12-2's shared contract
// v1.1, sections 1 to 4 as amended by section 9 (RFC-0016 v1.2 "Pull request
// contract"). String handling is linear: character loops, indexOf, split and
// anchored patterns without nested quantifiers.

import path from 'node:path';

export const REQUIRED_SECTIONS = ['Summary', 'Test changes', 'Review after', 'Evidence', 'Doc review', 'Compliance review'] as const;
export type SectionName = (typeof REQUIRED_SECTIONS)[number];
export type NearMiss = { section: SectionName; line: string };
export type ParsedPrBody = {
  sections: Map<SectionName, string[]>; // untrimmed lines after normalization; key present iff an exact heading occurs
  depends: string[]; // Depends on: values in body order
  sessions: string[]; // Agent-Session: values in body order
  nearMisses: NearMiss[]; // every near match in body order (whether or not the section exists)
};
export type SectionContentDefect = { section: SectionName; defect: string };
export type DocVerdict = 'pass' | 'fixed' | 'needs-author';
export type ComplianceVerdict = 'pass' | 'fail' | 'needs-author';
export type ComplianceBlock = { verdict: ComplianceVerdict; target: string; authorities: string };

const DEPENDS_LINE_RE = /^(?:\*\*)?Depends\s+on(?:\*\*)?\s*:(?:\*\*)?\s*(.*)$/i;
const SESSION_LINE_RE = /^(?:\*\*)?Agent-Session(?:\*\*)?\s*:(?:\*\*)?\s*(.*)$/i;
const NONE_RE = /^(?:[-*+]\s+)?(?:none|n\/a)\.?$/i;
const PLACEHOLDER_RE = /^(?:none|n\/a|na|tbd|todo|-+)$/i;
const CHECKED_SECTIONS: readonly SectionName[] = ['Summary', 'Test changes', 'Review after', 'Evidence'];
const NONE_REJECTED: ReadonlySet<SectionName> = new Set<SectionName>(['Summary', 'Evidence']);
const CANONICAL_SECTION: ReadonlyMap<string, SectionName> = new Map(REQUIRED_SECTIONS.map((name) => [name.toLowerCase(), name]));
const NEAR_MATCH_NAMES: readonly { name: SectionName; form: string }[] = REQUIRED_SECTIONS.map((name) => ({ name, form: name.toLowerCase() }));
const NEAR_MATCH_DROPPED: ReadonlySet<string> = new Set(['#', '*', ':']);
const MAX_NEAR_EDITS = 2;
const MIN_REASON_LENGTH = 5;
// U+2013 (en dash) and U+2014 (em dash), written as escapes so no hidden code point sits in the source.
const DASHES = '\u{2013}\u{2014}';
const REASON_TRIMMED: ReadonlySet<string> = new Set([' ', '\t', '`', "'", '"', '(', ')', '[', ']', ':', ';', ',', '.', '/', '-', ...DASHES]);
const PATH_QUOTES: ReadonlySet<string> = new Set(['`', "'", '"']);

// Doc review entry grammar of RFC-0016 "Doc review entries" (the code at 8a736cd, pr-review-check.ts), matched
// against trimmed lines so no two whitespace runs sit side by side (linear time).
const BT = '`';
const DOC_LIST_ENTRY_RE = new RegExp(
  `^(?:[-*+]|\\d+[.)])?\\s*${BT}?([A-Za-z0-9_./-]+\\.md)${BT}?\\s*(?:[:${DASHES}-]|->|\\()\\s*(?:VERDICT:\\s*)?${BT}?(pass|fixed|needs-author)${BT}?\\b`,
  'i',
);
const DOC_TABLE_ENTRY_RE = /^\|\s*`?([A-Za-z0-9_./-]+\.md)`?\s*\|\s*(?:VERDICT:\s*)?`?(pass|fixed|needs-author)`?\s*(?:\||$)/i;
const DOC_BLOCK_LINE_RE = /^(?:VERDICT|FILE):/i;
const DOC_VERDICT_RE = /^VERDICT:\s*(pass|fixed|needs-author)\b/i;
const DOC_FILE_RE = /^FILE:\s*(.+)$/i;
const DOC_BLOCK_SPAN = 6;
// Compliance block grammar of RFC-0016 "Compliance block".
const COMPLIANCE_VERDICT_RE = /^VERDICT:\s*(pass|fail|needs-author)\s*$/i;
const COMPLIANCE_FOREIGN_RE = /^(?:VERDICT|FILE|CHANGE):/i;
const COMPLIANCE_TARGET_RE = /^TARGET:\s*(\S.*)$/i;
const COMPLIANCE_AUTHORITIES_RE = /^AUTHORITIES:\s*(\S.*)$/i;

const isBlank = (ch: string | undefined): boolean => ch === ' ' || ch === '\t';
const isSpace = (ch: string | undefined): boolean => ch !== undefined && ch !== '' && ch.trim() === '';
const isDigit = (ch: string | undefined): boolean => ch !== undefined && ch >= '0' && ch <= '9' && ch.length === 1;

/** REQ-DLV-001: removes every `<!--` ... `-->` span; an unclosed `<!--` removes the rest of the text. */
export function stripHtmlComments(text: string): string {
  let out = '';
  let from = 0;
  for (;;) {
    const open = text.indexOf('<!--', from);
    if (open === -1) return out + text.slice(from);
    out += text.slice(from, open);
    const close = text.indexOf('-->', open + 4);
    if (close === -1) return out;
    from = close + 3;
  }
}

/** The body after comment removal and CRLF normalization, split into lines. */
function bodyLines(body: string): string[] {
  return stripHtmlComments(body).split('\r\n').join('\n').split('\n');
}

/** REQ-DLV-010: the level and title of one ATX heading line (trimmed first), or undefined. */
export function atxHeading(line: string): { level: number; title: string } | undefined {
  const trimmed = line.trim();
  let level = 0;
  while (level < trimmed.length && trimmed[level] === '#') level += 1;
  if (level < 1 || level > 6) return undefined;
  if (level < trimmed.length && !isBlank(trimmed[level])) return undefined;
  let title = trimmed.slice(level).trim();
  let end = title.length;
  while (end > 0 && title[end - 1] === '#') end -= 1;
  if (end === 0) title = '';
  else if (end < title.length && isBlank(title[end - 1])) title = title.slice(0, end).trim();
  return { level, title };
}

/** The fence character and run length when a trimmed line starts with three or more backticks or tildes. */
function fenceMarker(trimmed: string): { ch: string; len: number } | undefined {
  const ch = trimmed[0];
  if (ch !== '`' && ch !== '~') return undefined;
  let len = 0;
  while (len < trimmed.length && trimmed[len] === ch) len += 1;
  return len >= 3 ? { ch, len } : undefined;
}

/** Removes one leading bullet (`-`, `*` or `+` followed by spaces) from a trimmed line. */
function stripBullet(trimmed: string): string {
  const ch = trimmed[0];
  if ((ch === '-' || ch === '*' || ch === '+') && isBlank(trimmed[1])) return trimmed.slice(1).trim();
  return trimmed;
}

/** Removes one leading list marker (`-`, `*`, `+`, or digits then `.` or `)`, followed by whitespace) from a trimmed line. */
function stripListMarker(trimmed: string): string {
  const ch = trimmed[0];
  if ((ch === '-' || ch === '*' || ch === '+') && isSpace(trimmed[1])) return trimmed.slice(1).trim();
  let digits = 0;
  while (isDigit(trimmed[digits])) digits += 1;
  if (digits > 0 && (trimmed[digits] === '.' || trimmed[digits] === ')') && isSpace(trimmed[digits + 1])) return trimmed.slice(digits + 1).trim();
  return trimmed;
}

/**
 * Contract v1.1 section 9.2: the near-match normal form of a trimmed line. One leading `-` or `+` list marker is
 * removed, then every `#`, `*` and `:` and each parenthetical (an unclosed `(` removes the rest); the result is
 * lowercased with whitespace runs collapsed to one space and trimmed.
 */
function nearMatchForm(trimmed: string): string {
  const text = (trimmed[0] === '-' || trimmed[0] === '+') && isSpace(trimmed[1]) ? trimmed.slice(1) : trimmed;
  let out = '';
  let inParenthetical = false;
  let pendingSpace = false;
  for (const ch of text.toLowerCase()) {
    if (inParenthetical) {
      if (ch === ')') inParenthetical = false;
      continue;
    }
    if (ch === '(') {
      inParenthetical = true;
      continue;
    }
    if (NEAR_MATCH_DROPPED.has(ch)) continue;
    if (isSpace(ch)) {
      pendingSpace = out !== '';
      continue;
    }
    if (pendingSpace) out += ' ';
    pendingSpace = false;
    out += ch;
  }
  return out;
}

/** True when the edit distance of `a` and `b` is at most MAX_NEAR_EDITS; only computed when their lengths differ by at most that. */
function withinNearEdits(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > MAX_NEAR_EDITS) return false;
  let previous = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const substitution = (previous[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1);
      current.push(Math.min((previous[j] ?? 0) + 1, (current[j - 1] ?? 0) + 1, substitution));
    }
    previous = current;
  }
  return (previous[b.length] ?? MAX_NEAR_EDITS + 1) <= MAX_NEAR_EDITS;
}

/** The required section a candidate line near-matches: the longest matching name, then the earlier one. */
function nearMatchSection(trimmed: string): SectionName | undefined {
  const form = nearMatchForm(trimmed);
  let best: SectionName | undefined;
  for (const { name, form: nameForm } of NEAR_MATCH_NAMES) {
    if (!form.startsWith(nameForm) && !withinNearEdits(form, nameForm)) continue;
    if (best === undefined || name.length > best.length) best = name;
  }
  return best;
}

/** The required section an ATX heading names exactly: level 2 and its title equal to a required name, letter case ignored. */
function exactSectionOf(heading: { level: number; title: string } | undefined): SectionName | undefined {
  if (heading === undefined || heading.level !== 2) return undefined;
  return CANONICAL_SECTION.get(heading.title.toLowerCase());
}

/** REQ-DLV-001: the required section an exact level-2 heading line names (letter case ignored), or undefined. */
export function exactSectionHeading(line: string): SectionName | undefined {
  return exactSectionOf(atxHeading(line));
}

/** REQ-DLV-001, REQ-DLV-011: parses a PR body into required sections, fields and near matches. */
export function parsePrBody(body: string): ParsedPrBody {
  const sections = new Map<SectionName, string[]>();
  const depends: string[] = [];
  const sessions: string[] = [];
  const nearMisses: NearMiss[] = [];
  let fence: { ch: string; len: number } | undefined;
  let current: SectionName | undefined;

  for (const raw of bodyLines(body)) {
    const trimmed = raw.trim();
    const marker = fenceMarker(trimmed);
    if (fence !== undefined) {
      if (marker !== undefined && marker.ch === fence.ch && marker.len >= fence.len) fence = undefined;
    } else if (marker !== undefined) {
      fence = marker;
    } else if (trimmed !== '') {
      const heading = atxHeading(trimmed);
      const exact = exactSectionOf(heading);
      if (exact !== undefined) {
        current = exact;
        if (!sections.has(exact)) sections.set(exact, []);
        continue;
      }
      const near = nearMatchSection(trimmed);
      if (near !== undefined) nearMisses.push({ section: near, line: trimmed });
      if (heading !== undefined) {
        if (heading.level <= 2) {
          current = undefined;
          continue;
        }
      } else {
        const text = stripBullet(trimmed);
        const dependsMatch = DEPENDS_LINE_RE.exec(text);
        if (dependsMatch !== null) depends.push((dependsMatch[1] ?? '').trim());
        const sessionMatch = SESSION_LINE_RE.exec(text);
        if (sessionMatch !== null) sessions.push((sessionMatch[1] ?? '').trim());
      }
    }
    if (current !== undefined) sections.get(current)?.push(raw);
  }
  return { sections, depends, sessions, nearMisses };
}

/** REQ-DLV-011: the message naming a near-match line and the exact heading it should be. */
export function nearMatchMessage(miss: NearMiss): string {
  return `found "${miss.line}"; the heading is "## ${miss.section}"`;
}

/** REQ-DLV-011: the missing-section message, with the first near match of that section when there is one. */
export function missingSectionMessage(parsed: ParsedPrBody, name: SectionName): string {
  const message = `missing required section "## ${name}"`;
  const near = parsed.nearMisses.find((miss) => miss.section === name);
  return near === undefined ? message : `${message}: ${nearMatchMessage(near)}`;
}

/** REQ-DLV-002: defects in the Summary, Test changes, Review after and Evidence sections, in that order. */
export function sectionContentDefects(parsed: ParsedPrBody): SectionContentDefect[] {
  const defects: SectionContentDefect[] = [];
  for (const section of CHECKED_SECTIONS) {
    const lines = parsed.sections.get(section);
    if (lines === undefined) {
      defects.push({ section, defect: missingSectionMessage(parsed, section) });
      continue;
    }
    const content = lines
      .map((line) => line.trim())
      .filter((line) => line !== '' && (section !== 'Summary' || (!DEPENDS_LINE_RE.test(stripBullet(line)) && !SESSION_LINE_RE.test(stripBullet(line)))));
    if (content.length === 0) defects.push({ section, defect: `section "## ${section}" is empty` });
    else if (NONE_REJECTED.has(section) && content.every((line) => NONE_RE.test(line))) {
      defects.push({ section, defect: `section "## ${section}" cannot be "None"` });
    }
  }
  return defects;
}

/** REQ-DLV-012: the `node:util` `parseArgs` options for the two body-file flag spellings. */
export const BODY_FILE_OPTIONS: { readonly 'body-file': { readonly type: 'string' }; readonly 'pr-body-file': { readonly type: 'string' } } = {
  'body-file': { type: 'string' },
  'pr-body-file': { type: 'string' },
};

/** REQ-DLV-012: the body file from `--body-file` or `--pr-body-file`; throws when both name different paths. */
export function bodyFileFromArgs(values: Record<string, unknown>): string | undefined {
  const bodyFile = values['body-file'];
  const prBodyFile = values['pr-body-file'];
  if (typeof bodyFile === 'string' && typeof prBodyFile === 'string') {
    if (path.resolve(bodyFile) !== path.resolve(prBodyFile)) throw new Error('pass only one of --body-file or --pr-body-file');
    return bodyFile;
  }
  if (typeof bodyFile === 'string') return bodyFile;
  return typeof prBodyFile === 'string' ? prBodyFile : undefined;
}

/** REQ-DLV-002: the non-blank lines of the exact Test changes section, each with one list marker removed and trimmed. */
export function testChangesEntries(parsed: ParsedPrBody): string[] {
  const entries: string[] = [];
  for (const line of parsed.sections.get('Test changes') ?? []) {
    const trimmed = line.trim();
    if (trimmed !== '') entries.push(stripListMarker(trimmed));
  }
  return entries;
}

/** REQ-DLV-002: the entry with every occurrence of each non-empty name removed, then separator characters trimmed at both ends. */
export function entryReason(entry: string, names: readonly string[]): string {
  let text = entry;
  for (const name of names) {
    if (name !== '') text = text.split(name).join('');
  }
  const chars = [...text];
  let start = 0;
  let end = chars.length;
  while (start < end && REASON_TRIMMED.has(chars[start] ?? '')) start += 1;
  while (end > start && REASON_TRIMMED.has(chars[end - 1] ?? '')) end -= 1;
  return chars.slice(start, end).join('');
}

/** REQ-DLV-002: true for text of at least five characters that is no placeholder (`none`, `n/a`, `na`, `tbd`, `todo` or dashes). */
export function isReason(text: string): boolean {
  const trimmed = text.trim();
  return [...trimmed].length >= MIN_REASON_LENGTH && !PLACEHOLDER_RE.test(trimmed);
}

/** A path taken from a PR body: surrounding quotes and backticks removed, POSIX separators, no leading `./` or `/`. */
function cleanBodyPath(raw: string): string {
  const text = raw.trim();
  let start = 0;
  let end = text.length;
  while (start < end && PATH_QUOTES.has(text[start] ?? '')) start += 1;
  while (end > start && PATH_QUOTES.has(text[end - 1] ?? '')) end -= 1;
  const normalized = text.slice(start, end).replaceAll('\\', '/');
  const relative = normalized.startsWith('./') ? normalized.slice(2) : normalized;
  return relative.startsWith('/') ? relative.slice(1) : relative;
}

/** True when a trimmed line delimits a doc-reviewer block (blank or a fence marker), as the code at 8a736cd reads it. */
const endsDocBlock = (trimmed: string): boolean => trimmed === '' || trimmed.startsWith('```') || trimmed.startsWith('~~~');

/**
 * REQ-DLV-010, RFC-0016 "Doc review entries": doc-review verdicts per file. Entry lines and table rows count only
 * inside the exact Doc review section; `FILE:`/`VERDICT:` blocks count anywhere in the comment-stripped body and
 * override an entry line for the same path. A later entry for a path replaces an earlier one.
 */
export function docReviewEntries(body: string): Map<string, DocVerdict> {
  const verdicts = new Map<string, DocVerdict>();

  for (const raw of parsePrBody(body).sections.get('Doc review') ?? []) {
    const line = raw.trim();
    if (DOC_BLOCK_LINE_RE.test(line)) continue;
    const match = DOC_TABLE_ENTRY_RE.exec(line) ?? DOC_LIST_ENTRY_RE.exec(line);
    if (match !== null) verdicts.set(cleanBodyPath(match[1] ?? ''), (match[2] ?? '').toLowerCase() as DocVerdict);
  }

  const lines = bodyLines(body);
  let pendingVerdict: { verdict: DocVerdict; line: number } | undefined;
  let pendingFile: { file: string; line: number } | undefined;
  for (let i = 0; i < lines.length; i += 1) {
    const line = (lines[i] ?? '').trim();
    if (endsDocBlock(line)) {
      pendingVerdict = undefined;
      pendingFile = undefined;
      continue;
    }
    const verdictMatch = DOC_VERDICT_RE.exec(line);
    if (verdictMatch !== null) {
      const verdict = (verdictMatch[1] ?? '').toLowerCase() as DocVerdict;
      if (pendingFile !== undefined && i - pendingFile.line <= DOC_BLOCK_SPAN) {
        verdicts.set(pendingFile.file, verdict);
        pendingFile = undefined;
        pendingVerdict = undefined;
      } else {
        pendingVerdict = { verdict, line: i };
      }
      continue;
    }
    const fileMatch = DOC_FILE_RE.exec(line);
    if (fileMatch !== null) {
      const file = cleanBodyPath(fileMatch[1] ?? '');
      if (pendingVerdict !== undefined && i - pendingVerdict.line <= DOC_BLOCK_SPAN) {
        verdicts.set(file, pendingVerdict.verdict);
        pendingVerdict = undefined;
        pendingFile = undefined;
      } else {
        pendingFile = { file, line: i };
      }
    }
  }
  return verdicts;
}

/**
 * REQ-DLV-010, RFC-0016 "Compliance block": counted verdict blocks under the exact Compliance review section. A
 * block is a run of non-blank lines ended by a blank line, a fence line or a real ATX heading; fenced lines still
 * count. It counts with a bare `VERDICT: pass|fail|needs-author` line, a `TARGET:` line and an `AUTHORITIES:` line,
 * and is ignored when it holds another `VERDICT:` form, a `FILE:` line or a `CHANGE:` line.
 */
export function complianceBlocks(body: string): ComplianceBlock[] {
  const results: ComplianceBlock[] = [];
  let inFence = false;
  let block: { verdict?: ComplianceVerdict; target?: string; authorities?: string; foreign: boolean } = { foreign: false };
  const flush = (): void => {
    if (!block.foreign && block.verdict !== undefined && block.target !== undefined && block.authorities !== undefined) {
      results.push({ verdict: block.verdict, target: block.target, authorities: block.authorities });
    }
    block = { foreign: false };
  };

  for (const raw of parsePrBody(body).sections.get('Compliance review') ?? []) {
    const line = raw.trim();
    if (line.startsWith('```') || line.startsWith('~~~')) {
      flush();
      inFence = !inFence;
      continue;
    }
    if (line === '' || (!inFence && atxHeading(line) !== undefined)) {
      flush();
      continue;
    }
    const verdictMatch = COMPLIANCE_VERDICT_RE.exec(line);
    if (verdictMatch !== null) {
      if (block.verdict !== undefined) flush();
      block.verdict = (verdictMatch[1] ?? '').toLowerCase() as ComplianceVerdict;
      continue;
    }
    if (COMPLIANCE_FOREIGN_RE.test(line)) {
      block.foreign = true;
      continue;
    }
    const targetMatch = COMPLIANCE_TARGET_RE.exec(line);
    if (targetMatch !== null) block.target = (targetMatch[1] ?? '').trim();
    const authoritiesMatch = COMPLIANCE_AUTHORITIES_RE.exec(line);
    if (authoritiesMatch !== null) block.authorities = (authoritiesMatch[1] ?? '').trim();
  }
  flush();
  return results;
}
