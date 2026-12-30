// Shared PR-body parser (RFC-0016 REQ-DLV-001, 002, 010, 011, 012; D65ce-020):
// the one heading grammar, HTML-comment stripper, near-match messages, section
// content checks, Test changes entries, doc review entries, compliance blocks
// and body-file flag helpers that every body-reading check imports.
// Specification until RFC-0016 lands: mission 65ce-12-2's shared contract
// v1.1, sections 1 to 4 as amended by section 9 (RFC-0016 v1.2 "Pull request
// contract"). String handling is linear: character loops, indexOf, split and
// anchored patterns without nested quantifiers.

import path from 'node:path';
import { isPlaceholderText } from '../../governance/src/decisions.ts';
import { stripDisallowedCodePoints } from '../../governance/src/frontmatter.ts';
import { parseRfcReviewFilename } from '../../repo-check/src/review-reports.ts';

export const REQUIRED_SECTIONS = [
  'Summary',
  'Requirements',
  'Tests',
  'Test changes',
  'Review after',
  'Evidence',
  'Doc review',
  'Compliance review',
  'AI assistance',
] as const;
export const KNOWN_SECTIONS = [...REQUIRED_SECTIONS, 'RFC review', 'Decision rollout'] as const;
export type SectionName = (typeof KNOWN_SECTIONS)[number];
export type NearMiss = { section: SectionName; line: string };
export type ParsedPrBody = {
  sections: Map<SectionName, string[]>; // untrimmed lines after normalization; key present iff an exact heading occurs
  depends: string[]; // Depends on: values in body order
  sessions: string[]; // Agent-Session: values in body order
  nearMisses: NearMiss[]; // every near match in body order (whether or not the section exists)
};
export type SectionContentDefect = { section: SectionName; defect: string };
export type AiAssistanceResult =
  | { kind: 'missing'; defects: string[] }
  | { kind: 'none'; defects: string[] }
  | { kind: 'structured'; harnesses: string[]; models: string[]; scope: string; defects: string[] };
export type DocVerdict = 'pass' | 'fixed' | 'needs-author';
export type ComplianceVerdict = 'pass' | 'fail' | 'needs-author';
export type ComplianceBlock = { verdict: ComplianceVerdict; target: string; authorities: string };
export type RfcReviewVerdict = 'pass' | 'fail' | 'needs-author';
export type RfcReviewBlock = {
  verdict: RfcReviewVerdict;
  target: string;
  round: string;
  passes: string;
  subagents: string;
  objections: string;
  corrections: string;
  risks: string;
  recommendations: string;
  unresolvedFeedback: string;
  dispositionLedger: string;
  blocking: string;
  evidence: string;
  report: string;
};
export type RfcReviewExempt = { reason: string; line: number };
export type DecisionRolloutResult =
  | { kind: 'missing'; nearMatchLine?: number; defect: string }
  | { kind: 'empty'; defect: string }
  | { kind: 'none-with-reason'; reason: string }
  | { kind: 'substantive'; lines: string[] }
  | { kind: 'invalid'; defect: string };

const DEPENDS_LINE_RE = /^(?:\*\*)?Depends\s+on(?:\*\*)?\s*:(?:\*\*)?\s*(.*)$/i;
const SESSION_LINE_RE = /^(?:\*\*)?Agent-Session(?:\*\*)?\s*:(?:\*\*)?\s*(.*)$/i;
const NONE_RE = /^(?:[-*+]\s+)?(?:none|n\/a)\.?$/i;
const PLACEHOLDER_RE = /^(?:none|n\/a|na|tbd|todo|-+)$/i;
const CHECKED_SECTIONS: readonly SectionName[] = ['Summary', 'Requirements', 'Tests', 'Test changes', 'Review after', 'Evidence', 'AI assistance'];
const NONE_REJECTED: ReadonlySet<SectionName> = new Set<SectionName>(['Summary', 'Evidence']);
const SUBSTANTIVE_NON_PLACEHOLDER: ReadonlySet<SectionName> = new Set<SectionName>(['Requirements', 'Tests']);
const FIELD_LINES_EXCLUDED: ReadonlySet<SectionName> = new Set<SectionName>(['Summary', 'Requirements', 'Tests']);
const AI_NONE_LINE_RE = /^(?:[-*+]\s+)?none\.?$/i;
const AI_FIELD_RE = /^(?:\*\*)?(Harness|Model|Scope)(?::\*\*|\*\*:|:)\s*(.*)$/i;
const CANONICAL_SECTION: ReadonlyMap<string, SectionName> = new Map(KNOWN_SECTIONS.map((name) => [name.toLowerCase(), name]));
const NEAR_MATCH_NAMES: readonly { name: SectionName; form: string }[] = KNOWN_SECTIONS.map((name) => ({ name, form: name.toLowerCase() }));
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
// RFC review block and mechanical exemption grammar (RFC-0000 REQ-GOV-025, RFC-0005 REQ-HRN-180).
const RFC_VERDICT_RE = /^VERDICT:\s*(pass|fail|needs-author)\s*$/i;
const RFC_FOREIGN_RE = /^(?:VERDICT|FILE|CHANGE):/i;
const RFC_EXEMPT_PREFIX_RE = /^EXEMPT:/i;
const RFC_EXEMPT_MECHANICAL_RE = /^EXEMPT:\s*mechanical\s*(?:[\u2013\u2014:]|--|-)\s*(.+)$/i;
const RFC_POSITIVE_INT_RE = /^[1-9]\d*$/;
const RFC_NONNEG_INT_RE = /^\d+$/;
const RFC_PASS_NUM_RE = /^[0-4]$/;
const RFC_SUBAGENTS_COUNT_RE = /^([1-9]\d*)\s+dispatched,\s*(\d+)\s+completed$/i;
const RFC_SUBAGENTS_FALLBACK_RE = /^sequential-fallback$/i;
const RFC_FEEDBACK_TALLY_RE = /^(\d+)\s*\(\s*(\d+)\s+resolved,\s*(\d+)\s+unresolved\s*\)$/i;
const RFC_LEDGER_RE = /^(none|complete|incomplete)$/i;
const RFC_PLACEHOLDER_TOKEN_RE = /^(?:tbd|todo|n\/a|na|\.{3,}|-+)$/i;
const RFC_ANGLE_PLACEHOLDER_RE = /<[^<>\s][^<>]*>/;
const RFC_ELLIPSIS_PLACEHOLDER_RE = /(?:^|\s)\.{3,}(?:\s|$)/;
const RFC_FIELD_PATTERNS: readonly (readonly [keyof Omit<RfcReviewBlock, 'verdict'>, string, RegExp])[] = [
  ['target', 'TARGET', /^TARGET:\s*(\S.*)$/i],
  ['round', 'ROUND', /^ROUND:\s*(\S.*)$/i],
  ['passes', 'PASSES', /^PASSES:\s*(\S.*)$/i],
  ['subagents', 'SUBAGENTS', /^SUBAGENTS:\s*(\S.*)$/i],
  ['objections', 'OBJECTIONS', /^OBJECTIONS:\s*(\S.*)$/i],
  ['corrections', 'CORRECTIONS', /^CORRECTIONS:\s*(\S.*)$/i],
  ['risks', 'RISKS', /^RISKS:\s*(\S.*)$/i],
  ['recommendations', 'RECOMMENDATIONS', /^RECOMMENDATIONS:\s*(\S.*)$/i],
  ['unresolvedFeedback', 'UNRESOLVED-FEEDBACK', /^UNRESOLVED-FEEDBACK:\s*(\S.*)$/i],
  ['dispositionLedger', 'DISPOSITION-LEDGER', /^DISPOSITION-LEDGER:\s*(\S.*)$/i],
  ['blocking', 'BLOCKING', /^BLOCKING:\s*(\S.*)$/i],
  ['evidence', 'EVIDENCE', /^EVIDENCE:\s*(\S.*)$/i],
  ['report', 'REPORT', /^REPORT:\s*(\S.*)$/i],
];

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

/** True when the edit distance of `a` and `b` is at most the allowed threshold (1 for <=5-char names like "tests", 2 otherwise). */
function withinNearEdits(a: string, b: string): boolean {
  const maxEdits = b.length <= 5 ? 1 : MAX_NEAR_EDITS;
  if (Math.abs(a.length - b.length) > maxEdits) return false;
  let previous = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const substitution = (previous[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1);
      current.push(Math.min((previous[j] ?? 0) + 1, (current[j - 1] ?? 0) + 1, substitution));
    }
    previous = current;
  }
  return (previous[b.length] ?? maxEdits + 1) <= maxEdits;
}

/** The required section a candidate line near-matches: exact/prefix match first, then longest matching name. */
function nearMatchSection(trimmed: string): SectionName | undefined {
  const form = nearMatchForm(trimmed);
  let best: SectionName | undefined;
  let bestPrefix = false;
  for (const { name, form: nameForm } of NEAR_MATCH_NAMES) {
    const isPrefix = form.startsWith(nameForm);
    if (!isPrefix && !withinNearEdits(form, nameForm)) continue;
    if (best === undefined || (isPrefix && !bestPrefix) || (isPrefix === bestPrefix && name.length > best.length)) {
      best = name;
      bestPrefix = isPrefix;
    }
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

/** One fence and section grammar for fields, doc entries and compliance blocks. */
function* bodyLines(body: string) {
  let fence: ReturnType<typeof fenceMarker>;
  let section: SectionName | undefined;
  for (const { raw, number } of visibleLines(body.replaceAll('\r\n', '\n'))) {
    const line = raw.trim();
    const marker = fenceMarker(line);
    const boundary = marker !== undefined && (fence === undefined || (marker.ch === fence.ch && marker.len >= fence.len && marker.len === line.length));
    if (boundary) fence = fence === undefined ? marker : undefined;
    const plain = !boundary && fence === undefined;
    const heading = plain ? atxHeading(line) : undefined;
    if (heading !== undefined && heading.level <= 2) section = exactSectionOf(heading);
    yield { raw, line, number, boundary, plain, heading, section };
  }
}

/** REQ-DLV-001, REQ-DLV-011: parses a PR body into required sections, fields and near matches. */
export function parsePrBody(body: string): ParsedPrBody {
  const sections = new Map<SectionName, string[]>();
  const depends: string[] = [];
  const sessions: string[] = [];
  const nearMisses: NearMiss[] = [];
  for (const { raw, line: trimmed, plain, heading, section } of bodyLines(body)) {
    if (plain && trimmed !== '') {
      if (heading?.level === 2 && section !== undefined) {
        if (!sections.has(section)) sections.set(section, []);
        continue;
      }
      const near = nearMatchSection(trimmed);
      if (near !== undefined) nearMisses.push({ section: near, line: trimmed });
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

/** REQ-DLV-011, REQ-HRN-180, REQ-DLV-065: the message naming a near-match line and the exact heading it should be (omitting raw PR text for RFC review and Decision rollout). */
export function nearMatchMessage(miss: NearMiss): string {
  if (miss.section === 'RFC review' || miss.section === 'Decision rollout') {
    return `found near-match heading; the heading is "## ${miss.section}"`;
  }
  return `found "${miss.line}"; the heading is "## ${miss.section}"`;
}

/** REQ-HRN-180: 1-based line number of the first near-match heading for `targetSection`, or undefined. */
export function nearMatchLineNumber(body: string, targetSection: SectionName): number | undefined {
  for (const { line: trimmed, number, plain, heading, section } of bodyLines(body)) {
    if (!plain || trimmed === '') continue;
    if (heading?.level === 2 && section !== undefined) continue;
    if (nearMatchSection(trimmed) === targetSection) return number;
  }
  return undefined;
}

/** REQ-DLV-011: the missing-section message, with the first near match of that section when there is one. */
export function missingSectionMessage(parsed: ParsedPrBody, name: SectionName): string {
  const message = `missing required section "## ${name}"`;
  const near = parsed.nearMisses.find((miss) => miss.section === name);
  return near === undefined ? message : `${message}: ${nearMatchMessage(near)}`;
}

/** Extracts non-blank lines outside fenced code blocks from a section's lines. */
function nonFencedLines(lines: readonly string[]): string[] {
  const out: string[] = [];
  let fence: ReturnType<typeof fenceMarker>;
  for (const raw of lines) {
    const line = raw.trim();
    const marker = fenceMarker(line);
    const boundary = marker !== undefined && (fence === undefined || (marker.ch === fence.ch && marker.len >= fence.len && marker.len === line.length));
    if (boundary) {
      fence = fence === undefined ? marker : undefined;
      continue;
    }
    if (fence === undefined && line !== '') out.push(line);
  }
  return out;
}

function parseAiTokenList(raw: string, label: string, defects: string[]): string[] {
  const parts = raw.split(',');
  const tokens: string[] = [];
  for (const part of parts) {
    const t0 = part.trim();
    const t = t0.length >= 2 && t0.startsWith('`') && t0.endsWith('`') ? t0.slice(1, -1).trim() : t0;
    if (t === '' || PLACEHOLDER_RE.test(t)) {
      defects.push(`invalid or placeholder ${label}: value in "## AI assistance"`);
      return [];
    }
    tokens.push(t);
  }
  return tokens;
}

/** REQ-DLV-008: parses fence-aware `## AI assistance` fields (`Harness:`, `Model:`, `Scope:`, or `"None"`). */
export function aiAssistanceFields(bodyOrParsed: string | ParsedPrBody): AiAssistanceResult {
  const parsed = typeof bodyOrParsed === 'string' ? parsePrBody(bodyOrParsed) : bodyOrParsed;
  const lines = parsed.sections.get('AI assistance');
  if (lines === undefined) {
    return { kind: 'missing', defects: [missingSectionMessage(parsed, 'AI assistance')] };
  }
  const visible = nonFencedLines(lines);
  if (visible.length === 0) {
    return { kind: 'structured', harnesses: [], models: [], scope: '', defects: ['section "## AI assistance" is empty'] };
  }
  if (visible.length === 1 && AI_NONE_LINE_RE.test(visible[0] ?? '')) {
    return { kind: 'none', defects: [] };
  }
  const defects: string[] = [];
  const rawFields = new Map<'harness' | 'model' | 'scope', string>();
  for (const line of visible) {
    const m = AI_FIELD_RE.exec(stripBullet(line));
    if (m === null) continue;
    const key = (m[1] ?? '').toLowerCase() as 'harness' | 'model' | 'scope';
    const val = (m[2] ?? '').trim();
    if (rawFields.has(key)) {
      const label = key[0].toUpperCase() + key.slice(1);
      defects.push(`duplicate "${label}:" field in "## AI assistance"`);
      continue;
    }
    rawFields.set(key, val);
  }
  const rawHarness = rawFields.get('harness');
  const rawModel = rawFields.get('model');
  const rawScope = rawFields.get('scope');
  if (rawHarness === undefined) defects.push('missing "Harness:" field in "## AI assistance"');
  if (rawModel === undefined) defects.push('missing "Model:" field in "## AI assistance"');
  if (rawScope === undefined) defects.push('missing "Scope:" field in "## AI assistance"');
  const harnesses = rawHarness !== undefined ? parseAiTokenList(rawHarness, 'Harness', defects) : [];
  const models = rawModel !== undefined ? parseAiTokenList(rawModel, 'Model', defects) : [];
  const scope = rawScope ?? '';
  if (rawScope !== undefined && !isReason(entryReason(rawScope, []))) {
    defects.push('Scope: in "## AI assistance" must be substantive text of at least 5 non-placeholder characters');
  }
  return { kind: 'structured', harnesses, models, scope, defects };
}

/** Alias matching RFC-0016's `parseAiAssistance` parser name. */
export const parseAiAssistance = aiAssistanceFields;

/** REQ-DLV-002, REQ-DLV-008: defects in the checked PR body sections, in order. */
export function sectionContentDefects(parsed: ParsedPrBody): SectionContentDefect[] {
  const defects: SectionContentDefect[] = [];
  for (const section of CHECKED_SECTIONS) {
    const lines = parsed.sections.get(section);
    if (lines === undefined) {
      defects.push({ section, defect: missingSectionMessage(parsed, section) });
      continue;
    }
    if (section === 'AI assistance') {
      const ai = aiAssistanceFields(parsed);
      for (const defect of ai.defects) defects.push({ section, defect });
      continue;
    }
    const excludeFields = FIELD_LINES_EXCLUDED.has(section);
    const content = lines
      .map((line) => line.trim())
      .filter((line) => line !== '' && (!excludeFields || (!DEPENDS_LINE_RE.test(stripBullet(line)) && !SESSION_LINE_RE.test(stripBullet(line)))));
    if (content.length === 0) defects.push({ section, defect: `section "## ${section}" is empty` });
    else if (NONE_REJECTED.has(section) && content.every((line) => NONE_RE.test(line))) {
      defects.push({ section, defect: `section "## ${section}" cannot be "None"` });
    } else if (SUBSTANTIVE_NON_PLACEHOLDER.has(section) && content.every((line) => PLACEHOLDER_RE.test(stripBullet(line).replace(/\.$/, '').trim()))) {
      defects.push({ section, defect: `section "## ${section}" cannot be a placeholder` });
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
 * REQ-GOV-025, REQ-HRN-180: counted RFC review verdict blocks under the exact `## RFC review` section.
 * A block is a run of non-blank lines ended by a blank line, fence boundary or ATX heading; fenced lines
 * count. Diagnostics omit raw PR text (REQ-HRN-071).
 */
export function rfcReviewBlocks(body: string, rejected: string[] = []): RfcReviewBlock[] {
  const results: RfcReviewBlock[] = [];
  let block: Partial<RfcReviewBlock> & { start?: number; foreign?: string } = {};
  const flush = (): void => {
    const missing: string[] = [];
    if (block.verdict === undefined) missing.push('VERDICT');
    for (const [key, label] of RFC_FIELD_PATTERNS) {
      if (block[key] === undefined) missing.push(label);
    }
    if (
      block.foreign === undefined &&
      block.verdict !== undefined &&
      block.target !== undefined &&
      block.round !== undefined &&
      block.passes !== undefined &&
      block.subagents !== undefined &&
      block.objections !== undefined &&
      block.corrections !== undefined &&
      block.risks !== undefined &&
      block.recommendations !== undefined &&
      block.unresolvedFeedback !== undefined &&
      block.dispositionLedger !== undefined &&
      block.blocking !== undefined &&
      block.evidence !== undefined &&
      block.report !== undefined
    ) {
      results.push({
        verdict: block.verdict,
        target: block.target,
        round: block.round,
        passes: block.passes,
        subagents: block.subagents,
        objections: block.objections,
        corrections: block.corrections,
        risks: block.risks,
        recommendations: block.recommendations,
        unresolvedFeedback: block.unresolvedFeedback,
        dispositionLedger: block.dispositionLedger,
        blocking: block.blocking,
        evidence: block.evidence,
        report: block.report,
      });
    } else if (block.start !== undefined) {
      const reportGuidance = missing.includes('REPORT')
        ? ' Commit a validated review record under docs/engineering/reviews/rfcs/, record its path in REPORT:, and rerun npm run check:review and npm run ci:doc-review.'
        : '';
      rejected.push(
        `RFC review line ${block.start}: ignored block (${block.foreign ?? `missing ${missing.join(', ')}`}). Run agents/prompts/rfc-reviewer.md and record the full VERDICT: pass block under ## RFC review.${reportGuidance}`,
      );
    }
    block = {};
  };

  for (const { line, number, boundary, heading, section } of bodyLines(body)) {
    if (section !== 'RFC review' || boundary || line === '' || heading !== undefined) {
      flush();
      continue;
    }
    if (block.start === undefined && RFC_EXEMPT_PREFIX_RE.test(stripListMarker(line))) {
      continue;
    }
    block.start ??= number;
    const verdictMatch = RFC_VERDICT_RE.exec(line);
    if (verdictMatch !== null) {
      if (block.verdict === undefined || block.verdict === 'pass') block.verdict = (verdictMatch[1] ?? '').toLowerCase() as RfcReviewVerdict;
      continue;
    }
    if (RFC_FOREIGN_RE.test(line)) {
      block.foreign = `unexpected ${line.slice(0, line.indexOf(':')).toUpperCase()} form`;
      continue;
    }
    for (const [key, , re] of RFC_FIELD_PATTERNS) {
      const match = re.exec(line);
      if (match !== null) {
        block[key] = (match[1] ?? '').trim();
        break;
      }
    }
  }
  flush();
  return results;
}

function isRfcPlaceholder(value: string): boolean {
  const trimmed = value.trim();
  return trimmed === '' || RFC_PLACEHOLDER_TOKEN_RE.test(trimmed) || RFC_ANGLE_PLACEHOLDER_RE.test(trimmed) || RFC_ELLIPSIS_PLACEHOLDER_RE.test(trimmed);
}

function parseRfcFeedbackTally(value: string): { total: number; resolved: number; unresolved: number } | undefined {
  const match = RFC_FEEDBACK_TALLY_RE.exec(value.trim());
  if (match === null) return undefined;
  const total = Number.parseInt(match[1] ?? '', 10);
  const resolved = Number.parseInt(match[2] ?? '', 10);
  const unresolved = Number.parseInt(match[3] ?? '', 10);
  return resolved + unresolved === total ? { total, resolved, unresolved } : undefined;
}

/**
 * REQ-GOV-025, REQ-HRN-180: validates all field value grammars and cross-field invariants of an `RfcReviewBlock`
 * per RFC-0000 "RFC review contract". Returns offending field names without echoing raw PR text (REQ-HRN-071).
 */
export function rfcReviewBlockDefects(block: RfcReviewBlock): string[] {
  const bad: string[] = [];
  const isPass = block.verdict === 'pass';

  if (isRfcPlaceholder(block.target)) bad.push('TARGET');

  let roundNum: number | undefined;
  if (!RFC_POSITIVE_INT_RE.test(block.round.trim())) {
    bad.push('ROUND');
  } else {
    roundNum = Number.parseInt(block.round.trim(), 10);
  }

  const passTokens = block.passes.split(',').map((s) => s.trim());
  const passNums: number[] = [];
  let passesValid = passTokens.length > 0;
  for (const tok of passTokens) {
    if (!RFC_PASS_NUM_RE.test(tok)) {
      passesValid = false;
      break;
    }
    const n = Number.parseInt(tok, 10);
    if (passNums.length > 0 && n <= (passNums[passNums.length - 1] ?? -1)) {
      passesValid = false;
      break;
    }
    passNums.push(n);
  }
  if (!passesValid || (isPass && (passNums.length !== 5 || passNums.some((n, i) => n !== i)))) {
    bad.push('PASSES');
  }

  const subTrim = block.subagents.trim();
  const subCountMatch = RFC_SUBAGENTS_COUNT_RE.exec(subTrim);
  if (RFC_SUBAGENTS_FALLBACK_RE.test(subTrim)) {
    // valid on pass and non-pass
  } else if (subCountMatch !== null) {
    const dispatched = Number.parseInt(subCountMatch[1] ?? '', 10);
    const completed = Number.parseInt(subCountMatch[2] ?? '', 10);
    if (isPass && completed !== dispatched) bad.push('SUBAGENTS');
  } else {
    bad.push('SUBAGENTS');
  }

  if (!RFC_NONNEG_INT_RE.test(block.objections.trim()) || (isPass && block.objections.trim() !== '0')) {
    bad.push('OBJECTIONS');
  }
  if (!RFC_NONNEG_INT_RE.test(block.corrections.trim()) || (isPass && block.corrections.trim() !== '0')) {
    bad.push('CORRECTIONS');
  }

  const risks = parseRfcFeedbackTally(block.risks);
  if (risks === undefined) bad.push('RISKS');
  const recs = parseRfcFeedbackTally(block.recommendations);
  if (recs === undefined) bad.push('RECOMMENDATIONS');

  const unresolvedTrim = block.unresolvedFeedback.trim();
  if (!RFC_NONNEG_INT_RE.test(unresolvedTrim)) {
    bad.push('UNRESOLVED-FEEDBACK');
  } else {
    const unresolvedNum = Number.parseInt(unresolvedTrim, 10);
    if ((isPass && unresolvedNum !== 0) || (risks !== undefined && recs !== undefined && unresolvedNum !== risks.unresolved + recs.unresolved)) {
      bad.push('UNRESOLVED-FEEDBACK');
    }
  }

  const ledgerMatch = RFC_LEDGER_RE.exec(block.dispositionLedger.trim());
  if (ledgerMatch === null) {
    bad.push('DISPOSITION-LEDGER');
  } else if (isPass) {
    const ledger = (ledgerMatch[1] ?? '').toLowerCase();
    if (ledger === 'incomplete' || (roundNum === 1 && ledger !== 'none') || (roundNum !== undefined && roundNum >= 2 && ledger !== 'complete')) {
      bad.push('DISPOSITION-LEDGER');
    }
  }

  if (isPass ? !/^none$/i.test(block.blocking.trim()) : isRfcPlaceholder(block.blocking)) {
    bad.push('BLOCKING');
  }

  if (isRfcPlaceholder(block.evidence)) bad.push('EVIDENCE');

  const reportTokens = block.report.split(',').map((s) => s.trim());
  if (
    isRfcPlaceholder(block.report) ||
    block.report.includes('...') ||
    reportTokens.length === 0 ||
    reportTokens.some((tok) => tok === '' || !parseRfcReviewFilename(tok).ok)
  ) {
    bad.push('REPORT');
  }

  return bad;
}

/**
 * REQ-GOV-025, REQ-HRN-180: valid `EXEMPT: mechanical — <reason>` lines under the exact `## RFC review`
 * section (at least 5 non-placeholder characters). Diagnostics omit raw PR text (REQ-HRN-071).
 */
export function rfcReviewExempt(body: string, rejected: string[] = []): RfcReviewExempt[] {
  const results: RfcReviewExempt[] = [];
  for (const { line, number, boundary, heading, section } of bodyLines(body)) {
    if (section !== 'RFC review' || boundary || line === '' || heading !== undefined) continue;
    const text = stripListMarker(line);
    if (!RFC_EXEMPT_PREFIX_RE.test(text)) continue;
    const match = RFC_EXEMPT_MECHANICAL_RE.exec(text);
    const reason = (match?.[1] ?? '').trim();
    if (match !== null && isReason(reason)) {
      results.push({ reason, line: number });
    } else {
      rejected.push(
        `RFC review line ${number}: invalid EXEMPT: mechanical reason (require at least 5 non-placeholder characters). Use "EXEMPT: mechanical \u2014 <reason>" for purely mechanical edits or run agents/prompts/rfc-reviewer.md.`,
      );
    }
  }
  return results;
}

const DECISION_ROLLOUT_NONE_REASON_RE = /^none\s*(?:\u2014|--)\s*(.*)$/i;
const DECISION_ROLLOUT_BARE_NONE_RE = /^none\.?$/i;
const MIN_DECISION_ROLLOUT_NON_WS = 10;

/**
 * REQ-DLV-065: parses the conditional `## Decision rollout` section without echoing raw PR text (P11).
 * Accepts substantive rollout entries (>= 10 non-whitespace non-placeholder characters) or
 * `None — <reason>` / `None -- <reason>` (single- or multi-line reason >= 10 non-whitespace non-placeholder chars).
 */
export function parseDecisionRollout(body: string): DecisionRolloutResult {
  const parsed = parsePrBody(body);
  const lines = parsed.sections.get('Decision rollout');
  if (lines === undefined) {
    const nearMatchLine = nearMatchLineNumber(body, 'Decision rollout');
    if (nearMatchLine !== undefined) {
      return {
        kind: 'missing',
        nearMatchLine,
        defect: `missing required section "## Decision rollout": found near-match heading at line ${nearMatchLine}; the heading is "## Decision rollout"`,
      };
    }
    return { kind: 'missing', defect: 'missing required section "## Decision rollout"' };
  }

  const visible = nonFencedLines(lines);
  if (visible.length === 0) {
    return { kind: 'empty', defect: 'section "## Decision rollout" is empty' };
  }

  const sanitizedVisible = visible.map((line) => stripDisallowedCodePoints(line).trim()).filter((line) => line !== '');
  if (sanitizedVisible.length === 0) {
    return {
      kind: 'invalid',
      defect: 'section "## Decision rollout" requires at least 10 non-whitespace non-placeholder characters',
    };
  }

  const firstStripped = stripBullet(sanitizedVisible[0] ?? '');
  const joined = (sanitizedVisible.length === 1 ? firstStripped : [firstStripped, ...sanitizedVisible.slice(1)].join(' ')).trim();

  const noneMatch = DECISION_ROLLOUT_NONE_REASON_RE.exec(joined);
  if (noneMatch !== null) {
    const reason = stripDisallowedCodePoints(noneMatch[1] ?? '').trim();
    if (isPlaceholderText(reason) || [...reason.replace(/\s+/g, '')].length < MIN_DECISION_ROLLOUT_NON_WS) {
      return {
        kind: 'invalid',
        defect: 'section "## Decision rollout" "None" entry requires a non-placeholder reason of at least 10 non-whitespace characters',
      };
    }
    return { kind: 'none-with-reason', reason };
  }

  if (DECISION_ROLLOUT_BARE_NONE_RE.test(joined)) {
    return {
      kind: 'invalid',
      defect:
        'section "## Decision rollout" cannot be bare "None"; write "None \u2014 <reason>" or list each affected artifact, owner, target version, and tracking issue',
    };
  }

  if (sanitizedVisible.every((line) => isPlaceholderText(stripBullet(line))) || isPlaceholderText(joined)) {
    return { kind: 'invalid', defect: 'section "## Decision rollout" cannot be a placeholder' };
  }

  if ([...joined.replace(/\s+/g, '')].length < MIN_DECISION_ROLLOUT_NON_WS) {
    return {
      kind: 'invalid',
      defect: 'section "## Decision rollout" requires at least 10 non-whitespace non-placeholder characters',
    };
  }

  return { kind: 'substantive', lines: sanitizedVisible };
}
