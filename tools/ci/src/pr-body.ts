// Shared PR-body parser (RFC-0016 REQ-DLV-001, 002, 010, 011, 012; D65ce-020):
// the one heading grammar, HTML-comment stripper, near-match messages, section
// content checks and body-file flag helpers that every body-reading check
// imports. Specification until RFC-0016 lands: mission 65ce-12-2's shared
// contract, sections 1 to 4. String handling is linear: character loops and
// indexOf, plus the anchored field patterns pr-metadata.ts used before.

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
const CHECKED_SECTIONS: readonly SectionName[] = ['Summary', 'Test changes', 'Review after', 'Evidence'];
const NONE_REJECTED: ReadonlySet<SectionName> = new Set<SectionName>(['Summary', 'Evidence']);
const NEAR_MATCH_REMOVED = new Set(['*', '_', '`', '"', "'"]);

const isBlank = (ch: string | undefined): boolean => ch === ' ' || ch === '\t';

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

/** Parses one trimmed line as an ATX heading: its level and its title without the closing hash run. */
function atxHeadingOfTrimmed(trimmed: string): { level: number; title: string } | undefined {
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

/** Near-match normal form: lowercase, emphasis and quote characters removed, whitespace collapsed and trimmed. */
function normalizeForNearMatch(text: string): string {
  let out = '';
  let pendingSpace = false;
  for (const ch of text.toLowerCase()) {
    if (NEAR_MATCH_REMOVED.has(ch)) continue;
    if (ch.trim() === '') {
      pendingSpace = out !== '';
      continue;
    }
    if (pendingSpace) out += ' ';
    pendingSpace = false;
    out += ch;
  }
  return out;
}

/** The longest required name whose normal form satisfies `matches`. */
function longestNearName(matches: (name: string) => boolean): SectionName | undefined {
  let best: SectionName | undefined;
  for (const name of REQUIRED_SECTIONS) {
    if (matches(normalizeForNearMatch(name)) && (best === undefined || name.length > best.length)) best = name;
  }
  return best;
}

const isSectionName = (title: string): title is SectionName => (REQUIRED_SECTIONS as readonly string[]).includes(title);

/** REQ-DLV-001: the required section an exact level-2 heading line names, or undefined. */
export function exactSectionHeading(line: string): SectionName | undefined {
  const heading = atxHeadingOfTrimmed(line.trim());
  if (heading === undefined || heading.level !== 2) return undefined;
  return isSectionName(heading.title) ? heading.title : undefined;
}

/** REQ-DLV-001, REQ-DLV-011: parses a PR body into required sections, fields and near matches. */
export function parsePrBody(body: string): ParsedPrBody {
  const sections = new Map<SectionName, string[]>();
  const depends: string[] = [];
  const sessions: string[] = [];
  const nearMisses: NearMiss[] = [];
  let fence: { ch: string; len: number } | undefined;
  let current: SectionName | undefined;

  for (const raw of stripHtmlComments(body).split('\r\n').join('\n').split('\n')) {
    const trimmed = raw.trim();
    const marker = fenceMarker(trimmed);
    if (fence !== undefined) {
      if (marker !== undefined && marker.ch === fence.ch && marker.len >= fence.len) fence = undefined;
    } else if (marker !== undefined) {
      fence = marker;
    } else {
      const heading = atxHeadingOfTrimmed(trimmed);
      if (heading !== undefined) {
        const exact = heading.level === 2 && isSectionName(heading.title) ? heading.title : undefined;
        if (exact !== undefined) {
          current = exact;
          if (!sections.has(exact)) sections.set(exact, []);
          continue;
        }
        const title = normalizeForNearMatch(heading.title);
        const near = longestNearName((name) => title.startsWith(name));
        if (near !== undefined) nearMisses.push({ section: near, line: trimmed });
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
        const normalized = normalizeForNearMatch(text);
        const near = longestNearName((name) => normalized.startsWith(`${name}:`));
        if (near !== undefined) nearMisses.push({ section: near, line: trimmed });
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

/** REQ-DLV-012: the body file from `--body-file` or `--pr-body-file`; throws when both are given. */
export function bodyFileFromArgs(values: Record<string, unknown>): string | undefined {
  const bodyFile = values['body-file'];
  const prBodyFile = values['pr-body-file'];
  if (typeof bodyFile === 'string' && typeof prBodyFile === 'string') throw new Error('pass only one of --body-file or --pr-body-file');
  if (typeof bodyFile === 'string') return bodyFile;
  return typeof prBodyFile === 'string' ? prBodyFile : undefined;
}

// Contract v1.1 sections 9.4 and 9.5: neutral RED stubs (65ce-12-2-11); the
// implementer replaces each body.

/** REQ-DLV-002: the non-blank lines of the exact Test changes section, each with one list marker removed. */
export function testChangesEntries(_parsed: ParsedPrBody): string[] {
  return [];
}

/** REQ-DLV-002: the entry with every named item removed and separator characters trimmed at both ends. */
export function entryReason(_entry: string, _names: readonly string[]): string {
  return '';
}

/** REQ-DLV-002: true for text of at least five characters that is no placeholder. */
export function isReason(_text: string): boolean {
  return false;
}

/** REQ-DLV-010: the level and title of one ATX heading line, or undefined. */
export function atxHeading(_line: string): { level: number; title: string } | undefined {
  return undefined;
}

/** REQ-DLV-010: doc-review verdicts per file (entry lines and table rows under the exact Doc review section; FILE and VERDICT blocks anywhere). */
export function docReviewEntries(_body: string): Map<string, DocVerdict> {
  return new Map();
}

/** REQ-DLV-010: counted compliance verdict blocks under the exact Compliance review section. */
export function complianceBlocks(_body: string): ComplianceBlock[] {
  return [];
}
