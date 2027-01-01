// Zero-I/O review-record schema leaf (RFC-0000 REQ-GOV-030 to REQ-GOV-033; D8efc-002, D1062-001, P11, P17).
// Pure parsers for report filenames, the RRR-TEMPLATE.md skeleton, report content, REV-<NNNN>-01 verdict
// blocks and REPORT: entries. tools/repo-check, tools/md-lint and tools/ci import this leaf one way
// (RFC-0008 REQ-BLD-003). Required section numbers and titles come from the template text the caller passes.

import { stripDisallowedCodePoints } from './frontmatter.ts';

export const REVIEWS_DIR = 'docs/engineering/reviews';
export const RFC_REVIEWS_DIR = `${REVIEWS_DIR}/rfcs`;
export const TEMPLATE_REL_PATH = `${REVIEWS_DIR}/RRR-TEMPLATE.md`;
/** Directories under docs/engineering/reviews/ that hold persisted review records (REQ-GOV-030). */
export const REVIEW_RECORD_DIRS: readonly string[] = ['rfcs', 'compliance', 'code', 'docs'];
/** Largest report, template or Git blob read, in bytes, measured before its content is read (REQ-GOV-032). */
export const REVIEW_SIZE_BOUND = 1_048_576;
export const REVIEW_SIZE_BOUND_TEXT = '1,048,576 bytes';
/** Largest number of REPORT: paths in one verdict block (REQ-GOV-033). */
export const REPORT_PATH_CAP = 64;

export type TemplateSection = { seq: string; title: string };
export type ParsedReviewFilename = {
  rel: string;
  rfc: string;
  slug: string;
  version: string;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
};
export type ReviewDefect = { file: string; line: number; message: string };
export type ReportVerdict = 'pass' | 'fail' | 'needs-author';
/** The fourteen verdict-block fields of RRR-TEMPLATE.md, keyed as tools/ci/src/pr-body.ts keys an RFC review block. */
export type ReportVerdictBlock = {
  verdict: ReportVerdict;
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
export type ReportEntry = { index: number; path: string; rfc: string; slug: string; version: string };
export type ReportEntryAnalysis = { count: number; overCap: boolean; entries: ReportEntry[]; defects: string[] };
export type FeedbackTally = { total: number; resolved: number; unresolved: number };
export type RfcVersionResult = { kind: 'none' } | { kind: 'version'; version: string } | { kind: 'invalid' };

const SKELETON_HEADING = 'Report skeleton';
const FILENAME_RE = /^(\d{4})-([a-z0-9-]+)-review-v(\d+\.\d+)-(\d{4})-(\d{2})-(\d{2})-(\d{2})-(\d{2})\.md$/;
const SUFFIXED_FILENAME_RE = /^\d{4}-[a-z0-9-]+-review-v\d+\.\d+-\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-\d+\.md$/;
const DATE_ONLY_FILENAME_RE = /^\d{4}-[a-z0-9-]+-review-v\d+\.\d+-\d{4}-\d{2}-\d{2}\.md$/;
const H1_HEADER_RE = /^# RFC-(\d{4}) Review: (.+?) \(v(\d+\.\d+)\)$/;
const H2_RE = /^ {0,3}##[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/;
const REV_H2_RE = /^REV-(\d{4})-(\d{2}):[ \t]*(.*?)[ \t]*$/;
const SKELETON_REV_RE = /^ {0,3}## REV-<NNNN>-(\d{2}):[ \t]*(.+?)[ \t]*$/;
const NORMATIVE_TABLE_HEADER_RE = /^\s*\|\s*ID\s*\|\s*Requirement\b.*\|/i;
const FIRST_COL_REQ_ROW_RE = /^\s*\|\s*`?(REQ-[A-Z]+-\d{3,})`?\s*\|/;
/** An HTML comment, HTML block, processing instruction or declaration opening a line (REQ-GOV-032, TC-0000-02 N43). */
const HTML_LINE_RE = /^[ \t]*<[A-Za-z/!?]/;
/** The HTML comment opener, reported at any position on a line outside code fences (REQ-GOV-032, REQ-GOV-033, TC-0000-02 N51). */
const HTML_COMMENT_OPENER = '<!--';
/** A setext heading underline: a line of only `=` or only `-` characters (REQ-GOV-032, TC-0000-02 N43). */
const SETEXT_UNDERLINE_RE = /^[ \t]*(?:=+|-+)[ \t]*$/;
const UNIX_HOME_RE = /(?:\/Users|\/home)\/[^\s"'<>|:,;)\]]+/g;
const WIN_HOME_RE = /[A-Za-z]:[\\/]Users[\\/][^\s"'<>|:,;)\]]+/gi;
const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const TALLY_RE = /^(\d+)\s*\(\s*(\d+)\s+resolved,\s*(\d+)\s+unresolved\s*\)$/i;
const FRONTMATTER_VERSION_RE = /^version:[ \t]*(?:"([^"]*)"|'([^']*)'|([^\s#]+))[ \t]*$/;
/** Field labels of the verdict block in RRR-TEMPLATE.md order, with the key each fills. */
const VERDICT_FIELDS: readonly (readonly [string, keyof ReportVerdictBlock])[] = [
  ['VERDICT', 'verdict'],
  ['TARGET', 'target'],
  ['ROUND', 'round'],
  ['PASSES', 'passes'],
  ['SUBAGENTS', 'subagents'],
  ['OBJECTIONS', 'objections'],
  ['CORRECTIONS', 'corrections'],
  ['RISKS', 'risks'],
  ['RECOMMENDATIONS', 'recommendations'],
  ['UNRESOLVED-FEEDBACK', 'unresolvedFeedback'],
  ['DISPOSITION-LEDGER', 'dispositionLedger'],
  ['BLOCKING', 'blocking'],
  ['EVIDENCE', 'evidence'],
  ['REPORT', 'report'],
];

/** Orders strings by UTF-16 code unit, identically on every platform (REQ-GOV-032). */
export function compareCodeUnits(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Redacts the given local paths, home-directory paths and email addresses and strips disallowed code points (P11). */
export function redactDiagnostic(text: string, localPaths: readonly (string | undefined)[] = []): string {
  const variants = new Set<string>();
  for (const p of localPaths) {
    if (p === undefined || p.length < 2) continue;
    variants.add(p);
    variants.add(p.replaceAll('\\', '/'));
  }
  let out = text;
  for (const v of [...variants].sort((a, b) => b.length - a.length)) out = out.split(v).join('[redacted-path]');
  out = out
    .split('\n')
    .map((line) => stripDisallowedCodePoints(line))
    .join('\n');
  return out.replace(UNIX_HOME_RE, '[redacted-path]').replace(WIN_HOME_RE, '[redacted-path]').replace(EMAIL_RE, '[redacted-email]');
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 29 : 28;
  return month === 4 || month === 6 || month === 9 || month === 11 ? 30 : 31;
}

/** Parses a repo-relative RFC review report path against the filename grammar of REQ-GOV-030. Backslashes are defects. */
export function parseRfcReviewFilename(rawRel: string): { ok: true; parsed: ParsedReviewFilename } | { ok: false; defect: string } {
  if (rawRel.includes('\\')) return { ok: false, defect: 'path holds a backslash; write repo-relative paths with forward slashes' };
  const rel = rawRel.trim().replace(/^\.\//, '');
  if (rel === '' || rel.startsWith('/') || rel.split('/').includes('..')) {
    return { ok: false, defect: `invalid path: expected a repo-relative path under ${RFC_REVIEWS_DIR}/` };
  }
  if (!rel.startsWith(`${REVIEWS_DIR}/`)) {
    return { ok: false, defect: `unlisted directory: RFC review reports live under ${RFC_REVIEWS_DIR}/` };
  }
  const parts = rel.slice(REVIEWS_DIR.length + 1).split('/');
  const subdir = parts[0] ?? '';
  if (parts.length < 2 || !REVIEW_RECORD_DIRS.includes(subdir)) {
    return {
      ok: false,
      defect: `unlisted directory "${REVIEWS_DIR}/${subdir}/": review records live in rfcs/, compliance/, code/ or docs/, and RFC review reports under ${RFC_REVIEWS_DIR}/`,
    };
  }
  if (subdir !== 'rfcs' || parts.length !== 2) {
    return { ok: false, defect: `invalid directory: RFC review reports live directly under ${RFC_REVIEWS_DIR}/` };
  }
  const base = parts[1] ?? '';
  if (SUFFIXED_FILENAME_RE.test(base)) {
    return { ok: false, defect: 'invalid filename: a numeric collision suffix is not allowed; use the UTC timestamp YYYY-MM-DD-HH-MM alone' };
  }
  if (DATE_ONLY_FILENAME_RE.test(base)) {
    return { ok: false, defect: 'invalid filename: missing UTC HH-MM timestamp; expected <NNNN>-<slug>-review-v<M.N>-<YYYY>-<MM>-<DD>-<HH>-<MM>.md' };
  }
  const m = FILENAME_RE.exec(base);
  if (m === null) {
    return { ok: false, defect: 'invalid filename: expected <NNNN>-<slug>-review-v<M.N>-<YYYY>-<MM>-<DD>-<HH>-<MM>.md with a UTC timestamp' };
  }
  const [yearStr, monthStr, dayStr, hourStr, minuteStr] = [m[4] ?? '', m[5] ?? '', m[6] ?? '', m[7] ?? '', m[8] ?? ''];
  const year = Number.parseInt(yearStr, 10);
  const month = Number.parseInt(monthStr, 10);
  const day = Number.parseInt(dayStr, 10);
  const hour = Number.parseInt(hourStr, 10);
  const minute = Number.parseInt(minuteStr, 10);
  const timeErrors: string[] = [];
  if (month < 1 || month > 12) {
    timeErrors.push(`invalid UTC date month ${monthStr} (expected 01-12)`);
  } else {
    const maxDay = daysInMonth(year, month);
    if (day < 1 || day > maxDay)
      timeErrors.push(`invalid UTC calendar day ${dayStr} for ${yearStr}-${monthStr} (valid range 01-${String(maxDay).padStart(2, '0')})`);
  }
  if (hour > 23) timeErrors.push(`invalid UTC hour ${hourStr} (expected 00-23)`);
  if (minute > 59) timeErrors.push(`invalid UTC minute ${minuteStr} (expected 00-59)`);
  if (timeErrors.length > 0) return { ok: false, defect: `invalid UTC timestamp in filename: ${timeErrors.join('; ')}` };
  return { ok: true, parsed: { rel, rfc: m[1] ?? '', slug: m[2] ?? '', version: m[3] ?? '', year, month, day, hour, minute } };
}

type Fence = { ch: string; len: number; info: string };
type ScannedLine = { text: string; inFence: boolean; h2?: string };
type Scan = { lines: ScannedLine[]; opened: { index: number; fence: Fence; h2?: string }[]; unclosed?: number };

function fenceOpener(line: string): Fence | undefined {
  const m = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
  if (m === null) return undefined;
  const marker = m[1] ?? '';
  const info = (m[2] ?? '').trim();
  const ch = marker[0] ?? '`';
  if (ch === '`' && info.includes('`')) return undefined;
  return { ch, len: marker.length, info };
}

function closesFence(line: string, fence: Fence): boolean {
  const m = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(line);
  return m !== null && (m[1] ?? '')[0] === fence.ch && (m[1] ?? '').length >= fence.len;
}

/** Fence-aware line scan: marks fenced lines (boundaries included), H2 titles outside fences and unclosed fences (0-based indexes). */
function scanMarkdown(lines: readonly string[]): Scan {
  const out: ScannedLine[] = [];
  const opened: Scan['opened'] = [];
  let fence: Fence | undefined;
  let fenceStart = -1;
  let currentH2: string | undefined;
  for (let i = 0; i < lines.length; i += 1) {
    const text = lines[i] ?? '';
    if (fence !== undefined) {
      if (closesFence(text, fence)) fence = undefined;
      out.push({ text, inFence: true });
      continue;
    }
    const opener = fenceOpener(text);
    if (opener !== undefined) {
      fence = opener;
      fenceStart = i;
      opened.push({ index: i, fence: opener, h2: currentH2 });
      out.push({ text, inFence: true });
      continue;
    }
    const h2 = H2_RE.exec(text);
    if (h2 !== null) {
      currentH2 = (h2[1] ?? '').trim();
      out.push({ text, inFence: false, h2: currentH2 });
    } else {
      out.push({ text, inFence: false });
    }
  }
  return fence === undefined ? { lines: out, opened } : { lines: out, opened, unclosed: fenceStart };
}

function normalizedLines(text: string): string[] {
  return text
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .split('\n');
}

/**
 * Reads the required `## REV-<NNNN>-<NN>: <Title>` sections from the one four-backtick `markdown` fence under
 * `## Report skeleton` (REQ-GOV-031, REQ-GOV-032). Numbers start at 01, rise by one and appear once each.
 */
export function parseTemplateSections(text: string): { ok: true; sections: TemplateSection[] } | { ok: false; defect: string } {
  const lines = normalizedLines(text);
  const scan = scanMarkdown(lines);
  if (scan.unclosed !== undefined) {
    return { ok: false, defect: `line ${scan.unclosed + 1}: code fence never closes (an unclosed skeleton fence hides the rest of the template)` };
  }
  if (!scan.lines.some((l) => l.h2 === SKELETON_HEADING)) {
    return { ok: false, defect: `missing "## ${SKELETON_HEADING}" heading that holds the four-backtick markdown skeleton fence` };
  }
  const skeletons = scan.opened.filter((o) => o.h2 === SKELETON_HEADING && o.fence.ch === '`' && o.fence.len === 4 && /^markdown(?:\s|$)/i.test(o.fence.info));
  if (skeletons.length !== 1) {
    return {
      ok: false,
      defect: `"## ${SKELETON_HEADING}" holds ${skeletons.length} four-backtick markdown skeleton fences; keep exactly one, closed`,
    };
  }
  const start = (skeletons[0]?.index ?? 0) + 1;
  const sections: TemplateSection[] = [];
  let inner: Fence | undefined;
  let innerStart = -1;
  for (let i = start; i < lines.length; i += 1) {
    const line = lines[i] ?? '';
    if (inner !== undefined) {
      if (closesFence(line, inner)) inner = undefined;
      continue;
    }
    if (closesFence(line, { ch: '`', len: 4, info: '' })) break;
    const opener = fenceOpener(line);
    if (opener !== undefined) {
      inner = opener;
      innerStart = i;
      continue;
    }
    const m = SKELETON_REV_RE.exec(line);
    if (m !== null) sections.push({ seq: m[1] ?? '', title: m[2] ?? '' });
  }
  if (inner !== undefined) return { ok: false, defect: `line ${innerStart + 1}: a code fence inside the skeleton fence never closes` };
  if (sections.length === 0) return { ok: false, defect: 'the skeleton fence holds no ## REV-<NNNN>-<NN> sections' };
  const seen = new Set<string>();
  for (let i = 0; i < sections.length; i += 1) {
    const seq = sections[i]?.seq ?? '';
    const expected = String(i + 1).padStart(2, '0');
    if (seen.has(seq)) return { ok: false, defect: `duplicate skeleton section REV-<NNNN>-${seq}; each number appears once` };
    seen.add(seq);
    if (seq !== expected) {
      return {
        ok: false,
        defect:
          i === 0
            ? `skeleton section numbers must start at REV-<NNNN>-01; found REV-<NNNN>-${seq}`
            : `skeleton section numbers are non-contiguous: expected REV-<NNNN>-${expected}, found REV-<NNNN>-${seq}`,
      };
    }
  }
  return { ok: true, sections };
}

/**
 * Validates one persisted RFC review report (REQ-GOV-030, REQ-GOV-032): filename grammar, the three-line header bound to
 * the filename, H2 headings equal to the template list in number, title and order, closed code fences and zero normative
 * REQ-* tables outside fences.
 */
export function validateReviewReportContent(rel: string, content: string, sections: readonly TemplateSection[]): ReviewDefect[] {
  const name = parseRfcReviewFilename(rel);
  if (!name.ok) return [{ file: rel.replaceAll('\\', '/'), line: 1, message: name.defect }];
  const { rfc, slug, version } = name.parsed;
  const file = name.parsed.rel;
  const defects: ReviewDefect[] = [];
  const lines = normalizedLines(content);
  const scan = scanMarkdown(lines);
  if (scan.unclosed !== undefined) {
    defects.push({ file, line: scan.unclosed + 1, message: 'code fence opened here never closes; close it so no heading hides inside it' });
  }
  const firstH2 = scan.lines.findIndex((l) => l.h2 !== undefined);
  const headerEnd = firstH2 === -1 ? lines.length : firstH2;

  // H1 header bound to the filename RFC number and version.
  const h1Idx = lines.slice(0, headerEnd).findIndex((l) => l.trim() !== '');
  if (h1Idx === -1) {
    defects.push({ file, line: 1, message: `missing H1 header: expected "# RFC-${rfc} Review: <Title> (v${version})"` });
  } else {
    const h1 = H1_HEADER_RE.exec((lines[h1Idx] ?? '').trim());
    if (h1 === null) {
      defects.push({ file, line: h1Idx + 1, message: `malformed H1 header: expected "# RFC-${rfc} Review: <Title> (v${version})"` });
    } else {
      if (h1[1] !== rfc) defects.push({ file, line: h1Idx + 1, message: `mismatched H1 header RFC number RFC-${h1[1]} (expected RFC-${rfc})` });
      if (h1[3] !== version)
        defects.push({ file, line: h1Idx + 1, message: `mismatched H1 header version v${h1[3]} (expected v${version} from the filename)` });
    }
  }

  // Header bullets, joining MD013-wrapped continuation lines.
  let reviewOf: { line: number; text: string } | undefined;
  let normative: { line: number; text: string } | undefined;
  for (let i = Math.max(0, h1Idx + 1); i < headerEnd; i += 1) {
    const raw = lines[i] ?? '';
    if (!raw.startsWith('- ')) continue;
    const startLine = i + 1;
    let joined = raw.trim();
    while (i + 1 < headerEnd && /^[ \t]+\S/.test(lines[i + 1] ?? '')) {
      i += 1;
      joined += ` ${(lines[i] ?? '').trim()}`;
    }
    const text = joined.replace(/\s+/g, ' ').trim();
    if (text.startsWith('- Review of:')) reviewOf = { line: startLine, text };
    else if (text.startsWith('- Normative status:')) normative = { line: startLine, text };
  }
  const expectedReviewOf = `- Review of: [RFC-${rfc}](../../../../rfcs/${rfc}-${slug}.md)`;
  if (reviewOf === undefined) {
    defects.push({ file, line: Math.min(3, Math.max(1, lines.length)), message: `missing header line "${expectedReviewOf}"` });
  } else if (reviewOf.text !== expectedReviewOf) {
    defects.push({
      file,
      line: reviewOf.line,
      message: `malformed Review of header line: its RFC link and slug must equal the filename ("${expectedReviewOf}")`,
    });
  }
  const expectedNormative = `- Normative status: Non-normative review record (requirements live exclusively in RFC-${rfc})`;
  if (normative === undefined) {
    defects.push({ file, line: Math.min(4, Math.max(1, lines.length)), message: `missing header line "${expectedNormative}"` });
  } else if (normative.text !== expectedNormative) {
    defects.push({ file, line: normative.line, message: `malformed Normative status header line: expected "${expectedNormative}"` });
  }

  // H2 headings equal the template list; normative REQ-* tables stay inside fences.
  const bySeq = new Map(sections.map((s) => [s.seq, s] as const));
  const lastSeq = sections.at(-1)?.seq ?? '00';
  const seen = new Set<string>();
  let lastNum = 0;
  for (let i = 0; i < scan.lines.length; i += 1) {
    const entry = scan.lines[i];
    if (entry === undefined || entry.inFence) continue;
    const lineNo = i + 1;
    if (entry.h2 !== undefined) {
      const rev = REV_H2_RE.exec(entry.h2);
      if (rev === null) {
        defects.push({
          file,
          line: lineNo,
          message: `unexpected H2 heading outside a code fence; a report holds only the template's REV-${rfc}-<NN> sections`,
        });
        continue;
      }
      const [, hRfc = '', seq = '', title = ''] = rev;
      const id = `REV-${hRfc}-${seq}`;
      const sec = bySeq.get(seq);
      if (hRfc !== rfc) {
        defects.push({ file, line: lineNo, message: `mismatched RFC number in H2 section ID ${id} (does not match filename RFC-${rfc})` });
      } else if (sec === undefined) {
        defects.push({ file, line: lineNo, message: `H2 ${id} is not a template section; the template sequence runs REV-${rfc}-01 to REV-${rfc}-${lastSeq}` });
      } else if (seen.has(seq)) {
        defects.push({ file, line: lineNo, message: `duplicate H2 section ID ${id}` });
      } else {
        seen.add(seq);
        const num = Number.parseInt(seq, 10);
        if (title !== sec.title) defects.push({ file, line: lineNo, message: `H2 ${id} title must equal the template title "${sec.title}"` });
        if (num < lastNum)
          defects.push({ file, line: lineNo, message: `H2 ${id} is out of template order (it follows REV-${rfc}-${String(lastNum).padStart(2, '0')})` });
        lastNum = Math.max(lastNum, num);
      }
      continue;
    }
    if (HTML_LINE_RE.test(entry.text) || entry.text.includes(HTML_COMMENT_OPENER)) {
      defects.push({
        file,
        line: lineNo,
        message: 'HTML comment or HTML block outside a code fence can hide report text; write it as Markdown or move it into a code fence',
      });
      continue;
    }
    const previous = i > 0 ? (scan.lines[i - 1]?.text ?? '') : '';
    if (SETEXT_UNDERLINE_RE.test(entry.text) && previous.trim() !== '') {
      defects.push({
        file,
        line: lineNo,
        message: `setext heading underline outside a code fence turns line ${lineNo - 1} into a heading; use the template's ## REV-${rfc}-<NN> headings and put a blank line before a thematic break`,
      });
      continue;
    }
    if (NORMATIVE_TABLE_HEADER_RE.test(entry.text)) {
      defects.push({ file, line: lineNo, message: 'normative REQ-* table header is forbidden outside fenced code blocks' });
      continue;
    }
    const row = FIRST_COL_REQ_ROW_RE.exec(entry.text);
    if (row !== null) defects.push({ file, line: lineNo, message: `forbidden first-column normative requirement row (${row[1]}) outside fenced code blocks` });
  }
  for (const sec of sections) {
    if (!seen.has(sec.seq)) {
      defects.push({ file, line: Math.max(1, lines.length), message: `missing required template section REV-${rfc}-${sec.seq}: ${sec.title}` });
    }
  }
  return defects;
}

/**
 * Reads the fourteen-field verdict block of the report's `## REV-<NNNN>-01` section, ignoring blocks elsewhere
 * (REQ-GOV-033). The section must hold exactly one line starting with `VERDICT:`, lines inside code fences and HTML
 * comments included (TC-0000-02 N48).
 */
export function parseReportVerdictBlock(content: string): { ok: true; block: ReportVerdictBlock } | { ok: false; defect: string } {
  const lines = normalizedLines(content);
  const scan = scanMarkdown(lines);
  const start = scan.lines.findIndex((l) => l.h2 !== undefined && /^REV-\d{4}-01:/.test(l.h2));
  if (start === -1) return { ok: false, defect: 'the report holds no REV-<NNNN>-01 section' };
  let end = scan.lines.findIndex((l, i) => i > start && l.h2 !== undefined);
  if (end === -1) end = lines.length;
  const body = lines.slice(start + 1, end).map((l) => l.trim());
  const verdictLines = body.flatMap((l, i) => (l.startsWith('VERDICT:') ? [start + 2 + i] : []));
  if (verdictLines.length === 0) return { ok: false, defect: 'REV-<NNNN>-01 holds no verdict block' };
  if (verdictLines.length > 1) {
    return {
      ok: false,
      defect: `REV-<NNNN>-01 holds ${verdictLines.length} VERDICT: lines (lines ${verdictLines.join(', ')}), counting lines inside code fences and HTML comments; keep exactly one verdict block in the section`,
    };
  }
  const first = body.findIndex((l) => l.startsWith('VERDICT:'));
  const values: Partial<Record<keyof ReportVerdictBlock, string>> = {};
  for (let k = 0; k < VERDICT_FIELDS.length; k += 1) {
    const [label, key] = VERDICT_FIELDS[k] ?? ['', 'verdict'];
    const line = body[first + k] ?? '';
    if (!line.startsWith(`${label}:`)) {
      return {
        ok: false,
        defect: `REV-<NNNN>-01 verdict block must hold the fourteen fields VERDICT: to REPORT: on consecutive lines; ${label}: is missing or out of place`,
      };
    }
    const value = line.slice(label.length + 1).trim();
    if (value === '') return { ok: false, defect: `REV-<NNNN>-01 verdict block field ${label}: is empty` };
    values[key] = value;
  }
  const verdict = values.verdict;
  if (verdict !== 'pass' && verdict !== 'fail' && verdict !== 'needs-author') {
    return { ok: false, defect: 'REV-<NNNN>-01 verdict block VERDICT: must be pass, fail or needs-author' };
  }
  return { ok: true, block: { ...(values as Omit<ReportVerdictBlock, 'verdict'>), verdict } };
}

/**
 * Splits a REPORT: value into entries (REQ-GOV-033): at most 64 paths, each forward-slash, listed once and matching the
 * report filename grammar. Defects cite the one-based entry index and, once the grammar matches, the parsed RFC number;
 * no path text is echoed (REQ-HRN-071).
 */
export function analyzeReportEntries(value: string): ReportEntryAnalysis {
  const tokens = value.split(',').map((s) => s.trim());
  if (tokens.length > REPORT_PATH_CAP) {
    return {
      count: tokens.length,
      overCap: true,
      entries: [],
      defects: [
        `REPORT: names ${tokens.length} paths, over the bound of ${REPORT_PATH_CAP}; split the pull request so each block cites at most ${REPORT_PATH_CAP}`,
      ],
    };
  }
  const entries: ReportEntry[] = [];
  const defects: string[] = [];
  const seen = new Map<string, ReportEntry>();
  tokens.forEach((tok, i) => {
    const index = i + 1;
    if (tok === '') {
      defects.push(`REPORT: entry ${index} is empty`);
    } else if (tok.includes('\\')) {
      defects.push(`REPORT: entry ${index} holds a backslash; write the path with forward slashes`);
    } else {
      const earlier = seen.get(tok);
      if (earlier !== undefined) {
        defects.push(`REPORT: entry ${index} (RFC-${earlier.rfc}) repeats entry ${earlier.index}; list each path once`);
        return;
      }
      const parsed = parseRfcReviewFilename(tok);
      if (!parsed.ok) {
        defects.push(
          `REPORT: entry ${index} is not a ${RFC_REVIEWS_DIR}/<NNNN>-<slug>-review-v<M.N>-<YYYY>-<MM>-<DD>-<HH>-<MM>.md path with a valid UTC timestamp`,
        );
        return;
      }
      const entry = { index, path: parsed.parsed.rel, rfc: parsed.parsed.rfc, slug: parsed.parsed.slug, version: parsed.parsed.version };
      seen.set(tok, entry);
      entries.push(entry);
    }
  });
  return { count: tokens.length, overCap: false, entries, defects };
}

/** Parses `<total> (<resolved> resolved, <unresolved> unresolved)` with resolved + unresolved === total. */
export function parseFeedbackTally(value: string): FeedbackTally | undefined {
  const m = TALLY_RE.exec(value.trim());
  if (m === null) return undefined;
  const total = Number.parseInt(m[1] ?? '', 10);
  const resolved = Number.parseInt(m[2] ?? '', 10);
  const unresolved = Number.parseInt(m[3] ?? '', 10);
  return resolved + unresolved === total ? { total, resolved, unresolved } : undefined;
}

/** Reads the `version` key of an RFC's leading YAML frontmatter block; `none` when the file opens without one. */
export function rfcFrontmatterVersion(text: string): RfcVersionResult {
  const lines = normalizedLines(text);
  if (lines[0] !== '---') return { kind: 'none' };
  for (let i = 1; i < lines.length; i += 1) {
    const line = lines[i] ?? '';
    if (line === '---') return { kind: 'invalid' };
    const m = FRONTMATTER_VERSION_RE.exec(line);
    if (m !== null) {
      const version = (m[1] ?? m[2] ?? m[3] ?? '').replace(/^v/, '');
      return /^\d+\.\d+$/.test(version) ? { kind: 'version', version } : { kind: 'invalid' };
    }
  }
  return { kind: 'invalid' };
}
