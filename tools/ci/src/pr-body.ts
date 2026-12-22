// Shared PR-body parser (RFC-0016 REQ-DLV-001, 002, 010, 011, 012; D65ce-020;
// RFC-0005 REQ-HRN-180, REQ-HRN-071; RFC-0000 REQ-GOV-020):
// the one heading grammar, HTML-comment stripper, near-match messages, section
// content checks, Test changes entries, doc review entries, compliance blocks,
// RFC review blocks/exemptions/near-matches and body-file flag helpers that
// every body-reading check imports.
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
export type RfcReviewVerdict = 'pass' | 'fail' | 'needs-author';
export type RfcReviewBlock = {
  verdict: RfcReviewVerdict;
  target: string;
  round: number;
  objections: number;
  corrections: number;
  unresolvedFeedback: number;
};
export type RfcReviewExemption = { kind: 'mechanical'; reason: string };
export type RfcReviewNearMatch = { section: 'RFC review'; line: string };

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
// A verdict can end the line or precede a note. A word boundary alone also matches inside "pass-pending".
const DOC_VERDICT_END = /(?=$|\s|[),.:;!?](?:\s|$))/.source;
const DOC_LIST_ENTRY_RE = new RegExp(
  `^(?:[-*+]|\\d+[.)])?\\s*${BT}?([A-Za-z0-9_./-]+\\.md)${BT}?\\s*(?:[:${DASHES}-]|->|\\()\\s*(?:VERDICT:\\s*)?${BT}?(pass|fixed|needs-author)${BT}?${DOC_VERDICT_END}`,
  'i',
);
const DOC_TABLE_ENTRY_RE = /^\|\s*`?([A-Za-z0-9_./-]+\.md)`?\s*\|\s*(?:VERDICT:\s*)?`?(pass|fixed|needs-author)`?\s*(?:\||$)/i;
const DOC_BLOCK_LINE_RE = /^(?:VERDICT|FILE):/i;
const DOC_VERDICT_RE = new RegExp(`^VERDICT:\\s*(pass|fixed|needs-author)${DOC_VERDICT_END}`, 'i');
const DOC_FILE_RE = /^FILE:\s*(.+)$/i;
const DOC_BLOCK_SPAN = 6;
// Compliance block grammar of RFC-0016 "Compliance block".
const COMPLIANCE_VERDICT_RE = /^VERDICT:\s*(pass|fail|needs-author)\s*$/i;
const COMPLIANCE_FOREIGN_RE = /^(?:VERDICT|FILE|CHANGE):/i;
const COMPLIANCE_TARGET_RE = /^TARGET:\s*(\S.*)$/i;
const COMPLIANCE_AUTHORITIES_RE = /^AUTHORITIES:\s*(\S.*)$/i;
// RFC review block and mechanical exemption grammar (RFC-0000 REQ-GOV-020, RFC-0005 REQ-HRN-180).
const RFC_REVIEW_NAME = 'RFC review' as const;
const RFC_REVIEW_FORM = 'rfc review';
const RFC_VERDICT_PREFIX_RE = /^VERDICT:/i;
const RFC_VERDICT_RE = /^VERDICT:\s*(pass|fail|needs-author)\s*$/i;
const RFC_TARGET_PREFIX_RE = /^TARGET:/i;
const RFC_TARGET_RE = /^TARGET:\s*(\S.*)$/i;
const RFC_ROUND_PREFIX_RE = /^ROUND:/i;
const RFC_ROUND_RE = /^ROUND:\s*([1-9]\d*)\s*$/i;
const RFC_OBJECTIONS_PREFIX_RE = /^OBJECTIONS:/i;
const RFC_OBJECTIONS_RE = /^OBJECTIONS:\s*(\d+)\s*$/i;
const RFC_CORRECTIONS_PREFIX_RE = /^CORRECTIONS:/i;
const RFC_CORRECTIONS_RE = /^CORRECTIONS:\s*(\d+)\s*$/i;
const RFC_UNRESOLVED_PREFIX_RE = /^UNRESOLVED-FEEDBACK:/i;
const RFC_UNRESOLVED_RE = /^UNRESOLVED-FEEDBACK:\s*(\d+)\s*$/i;
const RFC_FOREIGN_RE = /^(FILE|CHANGE|AUTHORITIES):/i;
const RFC_EXEMPT_PREFIX_RE = /^EXEMPT:\s*(.*)$/i;
const RFC_EXEMPT_MECHANICAL_RE = /^mechanical(?:\s*(?:--|:|[\u{2013}\u{2014}-])\s*(.*))?$/iu;

const isBlank = (ch: string | undefined): boolean => ch === ' ' || ch === '\t';
const isSpace = (ch: string | undefined): boolean => ch !== undefined && ch !== '' && ch.trim() === '';
const isDigit = (ch: string | undefined): boolean => ch !== undefined && ch >= '0' && ch <= '9' && ch.length === 1;

/** Retain source line numbers even when a multi-line HTML comment joins two pieces of text. */
function* visibleLines(text: string) {
  let raw = '';
  let comment = false;
  let number = 1;
  for (const [index, part] of text.split('\n').entries()) {
    if (raw === '') number = index + 1;
    let from = 0;
    for (;;) {
      const at = part.indexOf(comment ? '-->' : '<!--', from);
      if (!comment) raw += part.slice(from, at === -1 ? undefined : at);
      if (at === -1) break;
      from = at + (comment ? 3 : 4);
      comment = !comment;
    }
    if (!comment) {
      yield { raw, number };
      raw = '';
    }
  }
  if (comment) yield { raw, number };
}

/** REQ-DLV-001: removes every HTML comment, including an unclosed one at the end. */
export function stripHtmlComments(text: string): string {
  return Array.from(visibleLines(text), ({ raw }) => raw).join('\n');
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

/** One fence and section grammar for fields, doc entries, compliance blocks and RFC review blocks. */
function* bodyLines(body: string) {
  let fence: ReturnType<typeof fenceMarker>;
  let section: SectionName | undefined;
  let rfcSection = false;
  for (const { raw, number } of visibleLines(body.replaceAll('\r\n', '\n'))) {
    const line = raw.trim();
    const marker = fenceMarker(line);
    const boundary = marker !== undefined && (fence === undefined || (marker.ch === fence.ch && marker.len >= fence.len && marker.len === line.length));
    if (boundary) fence = fence === undefined ? marker : undefined;
    const plain = !boundary && fence === undefined;
    const heading = plain ? atxHeading(line) : undefined;
    if (heading !== undefined && heading.level <= 2) {
      section = exactSectionOf(heading);
      rfcSection = heading.level === 2 && heading.title.toLowerCase() === RFC_REVIEW_FORM;
    }
    yield { raw, line, number, boundary, plain, heading, section, rfcSection };
  }
}

/** REQ-DLV-001, REQ-DLV-011: parses a PR body into required sections, fields and near matches. */
export function parsePrBody(body: string): ParsedPrBody {
  const sections = new Map<SectionName, string[]>();
  const depends: string[] = [];
  const sessions: string[] = [];
  const nearMisses: NearMiss[] = [];
  for (const { raw, line: trimmed, plain, heading, section, rfcSection } of bodyLines(body)) {
    if (plain && trimmed !== '') {
      if (heading?.level === 2 && section !== undefined) {
        if (!sections.has(section)) sections.set(section, []);
        continue;
      }
      if (!(heading?.level === 2 && rfcSection)) {
        const near = nearMatchSection(trimmed);
        if (near !== undefined) nearMisses.push({ section: near, line: trimmed });
      }
      if (heading === undefined) {
        const text = stripBullet(trimmed);
        const dependsMatch = DEPENDS_LINE_RE.exec(text);
        if (dependsMatch !== null) depends.push((dependsMatch[1] ?? '').trim());
        const sessionMatch = SESSION_LINE_RE.exec(text);
        if (sessionMatch !== null) sessions.push((sessionMatch[1] ?? '').trim());
      }
    }
    if (section !== undefined) sections.get(section)?.push(raw);
  }
  return { sections, depends, sessions, nearMisses };
}

/** REQ-DLV-011: the message naming a near-match line and the exact heading it should be. */
export function nearMatchMessage(miss: NearMiss | RfcReviewNearMatch): string {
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

/** Match a complete path, ID or test name, including punctuation within the name. */
function namesItem(entry: string, name: string): boolean {
  const continuation = /[\p{L}\p{N}_.\\/-]/u;
  for (let at = entry.indexOf(name); at !== -1; at = entry.indexOf(name, at + 1)) {
    if (!continuation.test(entry[at - 1] ?? '') && !continuation.test(entry[at + name.length] ?? '')) return true;
  }
  return false;
}

/**
 * REQ-DLV-002: assign each Test changes line to a single declared name. Prefer a full
 * test title over its leading requirement ID. A reason can refer to another item
 * after the canonical "name:" prefix, but a list of items cannot share a reason.
 */
export function declarationsByName(entries: readonly string[], names: Iterable<string>): Map<string, string[]> {
  const candidates = [...new Set(names)].filter(Boolean).sort((a, b) => b.length - a.length);
  const declarations = new Map<string, string[]>();
  for (const entry of entries) {
    const matches = candidates.filter((name) => namesItem(entry, name));
    const label = entry.replace(/^[`'"]/, '');
    const explicit = matches.find((name) => label.startsWith(name) && /^[`'"]?\s*:/.test(label.slice(name.length)));
    const item = explicit ?? matches[0];
    if (item === undefined) continue;
    const others = matches.filter((name) => !item.includes(name));
    if (others.length > 0 && (explicit === undefined || !isReason(entryReason(entry, [item, ...others])))) continue;
    const lines = declarations.get(item) ?? [];
    lines.push(entry);
    declarations.set(item, lines);
  }
  return declarations;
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

/**
 * REQ-DLV-010, RFC-0016 "Doc review entries": doc-review verdicts per file. Entry lines and table rows count only
 * inside the exact Doc review section; `FILE:`/`VERDICT:` blocks count anywhere in the comment-stripped body.
 * Apply each completed entry in source order so the latest verdict for a path wins across formats.
 */
export function docReviewEntries(body: string, rejected: string[] = []): Map<string, DocVerdict> {
  const verdicts = new Map<string, DocVerdict>();
  let pending: { number: number; file?: string; verdict?: DocVerdict; inDocSection: boolean } | undefined;
  const reject = (number: number, reason: string): void => {
    rejected.push(`Doc review line ${number}: ${reason}. Use FILE: <path> and VERDICT: pass or fixed within six lines, without a blank line or fence between.`);
  };
  const finish = (): void => {
    // A lone VERDICT elsewhere can belong to the compliance or code reviewer.
    if (pending && (pending.file !== undefined || pending.inDocSection)) reject(pending.number, 'incomplete FILE/VERDICT pair');
    pending = undefined;
  };
  for (const { line, number, section, boundary, heading } of bodyLines(body)) {
    if (pending && number - pending.number > DOC_BLOCK_SPAN) finish();
    if (line === '' || boundary) {
      finish();
      continue;
    }
    const inDocSection = section === 'Doc review';
    if (!DOC_BLOCK_LINE_RE.test(line)) {
      if (inDocSection && heading === undefined) {
        const match = DOC_TABLE_ENTRY_RE.exec(line) ?? DOC_LIST_ENTRY_RE.exec(line);
        if (match !== null) verdicts.set(cleanBodyPath(match[1] ?? ''), (match[2] ?? '').toLowerCase() as DocVerdict);
        else if (line.toLowerCase().includes('.md'))
          rejected.push(`Doc review line ${number}: invalid path or verdict. Use "- <path>.md: pass" with pass or fixed.`);
      }
      continue;
    }
    const file = cleanBodyPath(DOC_FILE_RE.exec(line)?.[1] ?? '');
    const verdict = DOC_VERDICT_RE.exec(line)?.[1]?.toLowerCase() as DocVerdict | undefined;
    if (!file && !verdict) {
      if (inDocSection || pending?.file || /^FILE:/i.test(line)) reject(number, 'invalid FILE or VERDICT');
      pending = undefined;
    } else if (file && pending?.verdict) {
      verdicts.set(file, pending.verdict);
      pending = undefined;
    } else if (verdict && pending?.file) {
      verdicts.set(pending.file, verdict);
      pending = undefined;
    } else {
      finish();
      pending = { number, file, verdict, inDocSection };
    }
  }
  finish();
  return verdicts;
}

/**
 * REQ-DLV-010, RFC-0016 "Compliance block": counted verdict blocks under the exact Compliance review section. A
 * block is a run of non-blank lines ended by a blank line, a fence line or a real ATX heading; fenced lines still
 * count. It counts with a bare `VERDICT: pass|fail|needs-author` line, a `TARGET:` line and an `AUTHORITIES:` line,
 * and is ignored when it holds another `VERDICT:` form, a `FILE:` line or a `CHANGE:` line.
 */
export function complianceBlocks(body: string, rejected: string[] = []): ComplianceBlock[] {
  const results: ComplianceBlock[] = [];
  let block: Partial<ComplianceBlock> & { start?: number; foreign?: string } = {};
  const flush = (): void => {
    if (block.foreign === undefined && block.verdict !== undefined && block.target !== undefined && block.authorities !== undefined) {
      results.push({ verdict: block.verdict, target: block.target, authorities: block.authorities });
    } else if (block.start !== undefined) {
      const missing = [!block.verdict && 'VERDICT', !block.target && 'TARGET', !block.authorities && 'AUTHORITIES'].filter(Boolean);
      rejected.push(
        `Compliance review line ${block.start}: ignored block (${block.foreign ?? `missing ${missing.join(', ')}`}). Use VERDICT: pass, TARGET: and AUTHORITIES: on consecutive lines.`,
      );
    }
    block = {};
  };

  for (const { line, number, boundary, heading, section } of bodyLines(body)) {
    if (section !== 'Compliance review' || boundary || line === '' || heading !== undefined) {
      flush();
      continue;
    }
    const verdictMatch = COMPLIANCE_VERDICT_RE.exec(line);
    block.start ??= number;
    if (verdictMatch !== null) {
      // Only a block boundary ends the review. A second verdict cannot cancel a failure.
      if (block.verdict === undefined || block.verdict === 'pass') block.verdict = (verdictMatch[1] ?? '').toLowerCase() as ComplianceVerdict;
      continue;
    }
    if (COMPLIANCE_FOREIGN_RE.test(line)) {
      block.foreign = `unexpected ${line.slice(0, line.indexOf(':')).toUpperCase()} form`;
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

/**
 * REQ-HRN-180, REQ-GOV-020, REQ-HRN-071: counted RFC review verdict blocks under the exact
 * `## RFC review` section. A block is a run of non-blank lines ended by a blank line, fence
 * boundary, ATX heading, or `EXEMPT:` line; fenced lines still count. Malformed, incomplete,
 * or foreign blocks push diagnostics to `rejected` without quoting raw PR text.
 */
export function rfcReviewBlocks(body: string, rejected: string[] = []): RfcReviewBlock[] {
  const results: RfcReviewBlock[] = [];
  let block: Partial<RfcReviewBlock> & { start?: number; invalid?: string[] } = {};
  const addInvalid = (reason: string): void => {
    block.invalid ??= [];
    if (!block.invalid.includes(reason)) block.invalid.push(reason);
  };
  const flush = (): void => {
    if (
      block.invalid === undefined &&
      block.verdict !== undefined &&
      block.target !== undefined &&
      block.round !== undefined &&
      block.objections !== undefined &&
      block.corrections !== undefined &&
      block.unresolvedFeedback !== undefined
    ) {
      results.push({
        verdict: block.verdict,
        target: block.target,
        round: block.round,
        objections: block.objections,
        corrections: block.corrections,
        unresolvedFeedback: block.unresolvedFeedback,
      });
    } else if (block.start !== undefined) {
      const missing = [
        block.verdict === undefined && 'VERDICT',
        block.target === undefined && 'TARGET',
        block.round === undefined && 'ROUND',
        block.objections === undefined && 'OBJECTIONS',
        block.corrections === undefined && 'CORRECTIONS',
        block.unresolvedFeedback === undefined && 'UNRESOLVED-FEEDBACK',
      ].filter(Boolean);
      const cause = block.invalid !== undefined ? block.invalid.join('; ') : `missing ${missing.join(', ')}`;
      rejected.push(
        `RFC review line ${block.start}: ignored block (${cause}). Use VERDICT: pass, TARGET:, ROUND:, OBJECTIONS:, CORRECTIONS: and UNRESOLVED-FEEDBACK: on consecutive lines.`,
      );
    }
    block = {};
  };

  for (const { line, number, boundary, heading, rfcSection } of bodyLines(body)) {
    if (!rfcSection || boundary || line === '' || heading !== undefined) {
      flush();
      continue;
    }
    if (RFC_EXEMPT_PREFIX_RE.test(stripBullet(line))) {
      flush();
      continue;
    }
    block.start ??= number;
    const foreignMatch = RFC_FOREIGN_RE.exec(line);
    if (foreignMatch !== null) {
      addInvalid(`unexpected ${(foreignMatch[1] ?? '').toUpperCase()} field`);
      continue;
    }
    if (RFC_VERDICT_PREFIX_RE.test(line)) {
      const m = RFC_VERDICT_RE.exec(line);
      if (m === null) {
        addInvalid('invalid VERDICT value');
      } else {
        const v = (m[1] ?? '').toLowerCase() as RfcReviewVerdict;
        if (block.verdict === undefined || block.verdict === 'pass' || v === 'fail') block.verdict = v;
      }
      continue;
    }
    if (RFC_TARGET_PREFIX_RE.test(line)) {
      const m = RFC_TARGET_RE.exec(line);
      if (m === null) addInvalid('invalid TARGET value');
      else block.target = (m[1] ?? '').trim();
      continue;
    }
    if (RFC_ROUND_PREFIX_RE.test(line)) {
      const m = RFC_ROUND_RE.exec(line);
      const n = m === null ? Number.NaN : Number(m[1]);
      if (!Number.isSafeInteger(n) || n < 1) addInvalid('invalid ROUND value');
      else block.round = n;
      continue;
    }
    if (RFC_OBJECTIONS_PREFIX_RE.test(line)) {
      const m = RFC_OBJECTIONS_RE.exec(line);
      const n = m === null ? Number.NaN : Number(m[1]);
      if (!Number.isSafeInteger(n) || n < 0) addInvalid('invalid OBJECTIONS count');
      else block.objections = Math.max(block.objections ?? 0, n);
      continue;
    }
    if (RFC_CORRECTIONS_PREFIX_RE.test(line)) {
      const m = RFC_CORRECTIONS_RE.exec(line);
      const n = m === null ? Number.NaN : Number(m[1]);
      if (!Number.isSafeInteger(n) || n < 0) addInvalid('invalid CORRECTIONS count');
      else block.corrections = Math.max(block.corrections ?? 0, n);
      continue;
    }
    if (RFC_UNRESOLVED_PREFIX_RE.test(line)) {
      const m = RFC_UNRESOLVED_RE.exec(line);
      const n = m === null ? Number.NaN : Number(m[1]);
      if (!Number.isSafeInteger(n) || n < 0) addInvalid('invalid UNRESOLVED-FEEDBACK count');
      else block.unresolvedFeedback = Math.max(block.unresolvedFeedback ?? 0, n);
    }
  }
  flush();
  return results;
}

/**
 * REQ-HRN-180, REQ-GOV-020, REQ-HRN-071: mechanical exemptions under the exact `## RFC review`
 * section. Invalid exemption kinds or short/placeholder reasons push diagnostics to `rejected`
 * without quoting raw PR text.
 */
export function rfcReviewExemptions(body: string, rejected: string[] = []): RfcReviewExemption[] {
  const exemptions: RfcReviewExemption[] = [];
  for (const { line, number, boundary, heading, rfcSection } of bodyLines(body)) {
    if (!rfcSection || boundary || line === '' || heading !== undefined) continue;
    const stripped = stripBullet(line);
    const exemptMatch = RFC_EXEMPT_PREFIX_RE.exec(stripped);
    if (exemptMatch === null) continue;
    const rest = (exemptMatch[1] ?? '').trim();
    const mechMatch = RFC_EXEMPT_MECHANICAL_RE.exec(rest);
    if (mechMatch === null) {
      rejected.push(
        `RFC review line ${number}: invalid exemption kind or format. Use "EXEMPT: mechanical \u{2014} <reason>" with at least five non-placeholder characters.`,
      );
      continue;
    }
    const reason = (mechMatch[1] ?? '').trim();
    if (!isReason(reason)) {
      rejected.push(
        `RFC review line ${number}: missing or placeholder exemption reason. Use "EXEMPT: mechanical \u{2014} <reason>" with at least five non-placeholder characters.`,
      );
      continue;
    }
    exemptions.push({ kind: 'mechanical', reason });
  }
  return exemptions;
}

/**
 * REQ-HRN-180, REQ-GOV-020, REQ-DLV-011: first near-match heading for `## RFC review`
 * outside fences and HTML comments, or undefined when exact `## RFC review` is present
 * or no near match occurs.
 */
export function rfcReviewNearMatch(body: string): RfcReviewNearMatch | undefined {
  let firstNear: RfcReviewNearMatch | undefined;
  for (const { line, plain, heading, section, rfcSection } of bodyLines(body)) {
    if (!plain || line === '') continue;
    if (heading?.level === 2 && rfcSection) return undefined;
    if (firstNear !== undefined) continue;
    if (heading?.level === 2 && section !== undefined) continue;
    const form = nearMatchForm(line);
    if (CANONICAL_SECTION.has(form)) continue;
    if (form.startsWith(RFC_REVIEW_FORM) || withinNearEdits(form, RFC_REVIEW_FORM)) {
      firstNear = { section: RFC_REVIEW_NAME, line };
    }
  }
  return firstNear;
}
