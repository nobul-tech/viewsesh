// Decision log parser, placeholder detector, and unified linear O(n) sentence counter (RFC-0040 REQ-GOV-051, REQ-GOV-070; D8efc-001, D1062-005).

import { findDisallowedCodePoint, isValidCalendarDate } from './frontmatter.ts';

export type DecisionRow = {
  id: string;
  decision: string;
  date: string;
  by: string;
  source: string;
  rationale: string;
  supersededBy: string;
  line: number;
  rowIndex: number;
};

export type DecisionDiagnostic = {
  file: string;
  line: number;
  otherLine?: number;
  rowId: string;
  code: string;
  message: string;
  owner: string;
  fix: string;
};

export type DecisionsResult = {
  rows: DecisionRow[];
  diagnostics: DecisionDiagnostic[];
  ok: boolean;
};

const OWNER = 'Decision author';
const CUTOFF_ID = 'D8efc-001';
const DECISION_ID_RE = /^D[0-9a-f]{4}-\d{3}$/;
const PLACEHOLDER_TOKENS: ReadonlySet<string> = new Set(['none', 'n/a', 'na', 'tbd', 'todo', 'fix later', 'pending', 'wip', '-', '--', '---', '...']);
const COLUMN_NAMES = ['ID', 'Decision', 'Date', 'By', 'Source', 'rationale', 'superseded_by'] as const;
const EXPECTED_HEADER_LOWER = ['id', 'decision', 'date', 'by', 'source', 'rationale', 'superseded_by'] as const;

/** Shared placeholder blocklist detector (RFC-0040 Design "Decision and feature schemas"). */
export function isPlaceholderText(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed === '') return true;
  if (PLACEHOLDER_TOKENS.has(trimmed.toLowerCase())) return true;
  let normalized = trimmed.replace(/^[-*]\s*/, '');
  if (PLACEHOLDER_TOKENS.has(normalized.toLowerCase())) return true;
  if (normalized.endsWith('.') && normalized !== '...') {
    normalized = normalized.slice(0, -1).trim();
  }
  return normalized === '' || PLACEHOLDER_TOKENS.has(normalized.toLowerCase());
}

/** Single-pass O(n) inline backtick code-span stripper (zero backtracking on unclosed backticks). */
function stripInlineCodeSpans(text: string): string {
  const runsByLen = new Map<number, number[]>();
  for (let i = 0; i < text.length; ) {
    if (text[i] === '`') {
      const start = i;
      while (i < text.length && text[i] === '`') i += 1;
      const len = i - start;
      const list = runsByLen.get(len);
      if (list === undefined) runsByLen.set(len, [start]);
      else list.push(start);
    } else {
      i += 1;
    }
  }
  if (runsByLen.size === 0) return text;

  const cursorByLen = new Map<number, number>();
  let out = '';
  for (let i = 0; i < text.length; ) {
    if (text[i] === '`') {
      const start = i;
      while (i < text.length && text[i] === '`') i += 1;
      const len = i - start;
      const list = runsByLen.get(len);
      let closeStart = -1;
      if (list !== undefined) {
        let cursor = cursorByLen.get(len) ?? 0;
        while (cursor < list.length && list[cursor] < i) cursor += 1;
        cursorByLen.set(len, cursor);
        if (cursor < list.length) closeStart = list[cursor];
      }
      if (closeStart !== -1) {
        out += 'code';
        i = closeStart + len;
      } else {
        out += text.slice(start, i);
      }
    } else {
      out += text[i];
      i += 1;
    }
  }
  return out;
}

/** Single-pass O(n) paren-stack Markdown link-target stripper (handles nested parens and unclosed openers linearly). */
function stripMarkdownLinkTargets(text: string): string {
  if (!text.includes('](')) return text;
  const openStack: number[] = [];
  const closeOf = new Map<number, number>();
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '\\' && i + 1 < text.length) {
      i += 1;
      continue;
    }
    if (ch === '(') {
      openStack.push(i);
    } else if (ch === ')' && openStack.length > 0) {
      const openIdx = openStack.pop();
      if (openIdx !== undefined) closeOf.set(openIdx, i);
    }
  }
  if (closeOf.size === 0) return text;

  let out = '';
  for (let i = 0; i < text.length; ) {
    if (text[i] === ']' && text[i + 1] === '(') {
      const closeIdx = closeOf.get(i + 1);
      if (closeIdx !== undefined) {
        out += ']';
        i = closeIdx + 1;
        continue;
      }
    }
    out += text[i];
    i += 1;
  }
  return out;
}

/**
 * Unified linear O(n) sentence counter (RFC-0040 REQ-GOV-051, REQ-GOV-070; D1062-005).
 * Strips inline code spans and Markdown link targets in O(n), masks version tokens, decimals,
 * dotted filenames, and six abbreviations (e.g., i.e., etc., vs., incl., cf.), and counts
 * terminal punctuation with optional closing quotes/brackets plus any trailing unpunctuated text.
 */
export function countSentences(text: string): number {
  if (text.trim() === '') return 0;
  const cleaned = stripMarkdownLinkTargets(stripInlineCodeSpans(text))
    .replace(/(?<![A-Za-z0-9_])v\d+\.\d+/g, 'v')
    .replace(/(?<!\d)\d+\.\d+/g, '0')
    .replace(/(?<![A-Za-z0-9_-])[A-Za-z0-9_-]+\.[a-z]{2,4}(?![A-Za-z0-9_])/g, 'file')
    .replace(/\b(?:e\.g|i\.e|etc|vs|incl|cf)\./gi, 'abbr');

  const endRe = /(?<![.!?])[.!?]+["')\]]*(?=\s|$)/g;
  let count = 0;
  let lastEnd = 0;
  for (const m of cleaned.matchAll(endRe)) {
    const start = m.index ?? 0;
    if (/[A-Za-z0-9]/.test(cleaned.slice(lastEnd, start))) count += 1;
    lastEnd = start + m[0].length;
  }
  const tail = cleaned.slice(lastEnd);
  return count + (/[A-Za-z0-9]/.test(tail) ? 1 : 0);
}

/** Splits a Markdown pipe-table row into raw (untrimmed) cell strings, unescaping `\|`. */
function splitRawTableRow(line: string): string[] {
  let start = 0;
  let end = line.length;
  while (start < end && line[start] === ' ') start += 1;
  while (end > start && line[end - 1] === ' ') end -= 1;
  if (start < end && line[start] === '|') start += 1;
  if (end > start && line[end - 1] === '|') end -= 1;

  const cells: string[] = [];
  let cur = '';
  for (let i = start; i < end; i += 1) {
    if (line[i] === '\\' && i + 1 < end && line[i + 1] === '|') {
      cur += '|';
      i += 1;
    } else if (line[i] === '|') {
      cells.push(cur);
      cur = '';
    } else {
      cur += line[i];
    }
  }
  cells.push(cur);
  return cells;
}

/** Parses and validates `docs/decisions.md` rows against RFC-0040 REQ-GOV-051 and D8efc-001. */
export function parseDecisions(content: string, file = 'docs/decisions.md'): DecisionsResult {
  const lines = content.split(/\r?\n/);
  const rows: DecisionRow[] = [];
  const rawCellsByRow: string[][] = [];
  const diagnostics: DecisionDiagnostic[] = [];

  const addDiag = (line: number, rowId: string, code: string, message: string, fix: string, otherLine?: number): void => {
    const diag: DecisionDiagnostic = { file, line, rowId, code, message, owner: OWNER, fix };
    if (otherLine !== undefined) diag.otherLine = otherLine;
    diagnostics.push(diag);
  };

  let fence: [string, number] | null = null;
  let foundTable = false;
  let inTable = false;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const fm = /^\s{0,3}(`{3,}|~{3,})/.exec(line);
    if (fence !== null) {
      if (fm && fm[1][0] === fence[0] && fm[1].length >= fence[1] && /^\s{0,3}(?:`{3,}|~{3,})\s*$/.test(line)) fence = null;
      continue;
    }
    if (fm) {
      fence = [fm[1][0], fm[1].length];
      continue;
    }

    const trimmed = line.trim();
    if (!inTable) {
      if (trimmed.startsWith('|')) {
        const hdr = splitRawTableRow(line).map((c) => c.trim().toLowerCase());
        const nextLine = (lines[i + 1] ?? '').trim();
        if (hdr.length >= 3 && hdr[0] === 'id' && hdr[1] === 'decision' && hdr[2] === 'date' && /^\|\s*:?-{3,}/.test(nextLine)) {
          foundTable = true;
          inTable = true;
          const headerExact = hdr.length === EXPECTED_HEADER_LOWER.length && EXPECTED_HEADER_LOWER.every((col, idx) => hdr[idx] === col);
          if (!headerExact) {
            const hasPrinciples = hdr.includes('principles');
            const detail = hasPrinciples
              ? `Decision table header in ${file} includes forbidden "principles" column (found ${hdr.length} columns; expected exact 7 columns: ${COLUMN_NAMES.join(', ')}).`
              : `Decision table header in ${file} has ${hdr.length} columns or mismatched column names; expected exact 7 columns: ${COLUMN_NAMES.join(', ')}.`;
            addDiag(
              i + 1,
              '(header)',
              'invalid-header',
              detail,
              `Restore the exact 7-column header "| ${COLUMN_NAMES.join(' | ')} |" on line ${i + 1} of ${file} and rerun npm run check:refs and npm run governance:sync -- --check.`,
            );
          }
          i += 1;
        }
      }
      continue;
    }

    if (!trimmed.startsWith('|')) {
      inTable = false;
      continue;
    }

    const rawCells = splitRawTableRow(line);
    const trimmedCells = rawCells.map((c) => c.trim());
    const lineNum = i + 1;
    const rowIndex = rows.length;
    const row: DecisionRow = {
      id: trimmedCells[0] ?? '',
      decision: trimmedCells[1] ?? '',
      date: trimmedCells[2] ?? '',
      by: trimmedCells[3] ?? '',
      source: trimmedCells[4] ?? '',
      rationale: trimmedCells[5] ?? '',
      supersededBy: trimmedCells[6] ?? '',
      line: lineNum,
      rowIndex,
    };
    rows.push(row);
    rawCellsByRow.push(rawCells);
  }

  if (!foundTable) {
    addDiag(
      1,
      '(none)',
      'missing-decision-table',
      `No 7-column decision table found in ${file}.`,
      `Restore the canonical 7-column decision table in ${file} and rerun npm run check:refs and npm run governance:sync -- --check.`,
    );
    return { rows, diagnostics, ok: false };
  }

  const cutoffIndex = rows.findIndex((r) => r.id === CUTOFF_ID);
  const firstById = new Map<string, DecisionRow>();

  for (let idx = 0; idx < rows.length; idx += 1) {
    const row = rows[idx];
    const rawCells = rawCellsByRow[idx];
    const label = DECISION_ID_RE.test(row.id) ? row.id : `line-${row.line}`;

    if (rawCells.length !== 7) {
      addDiag(
        row.line,
        label,
        'column-count',
        `Decision row ${label} has ${rawCells.length} columns; expected exactly 7.`,
        `Restore exact 7 columns (ID, Decision, Date, By, Source, rationale, superseded_by) on line ${row.line} of ${file} and rerun npm run check:refs and npm run governance:sync -- --check.`,
      );
    }

    // Check REQ-HRN-108 disallowed code points across every raw cell BEFORE trimming (catches U+2028, U+FEFF, tabs, and extra columns)
    for (let col = 0; col < rawCells.length; col += 1) {
      const hit = findDisallowedCodePoint(rawCells[col]);
      if (hit !== undefined) {
        const colLabel = col < COLUMN_NAMES.length ? `column "${COLUMN_NAMES[col]}"` : `extra column ${col + 1}`;
        addDiag(
          row.line,
          label,
          'disallowed-code-point',
          `Decision row ${label} ${colLabel} contains disallowed RFC-0007 REQ-HRN-108 code point ${hit.hex}.`,
          `Remove code point ${hit.hex} from ${colLabel} on line ${row.line} of ${file} and rerun npm run check:refs and npm run governance:sync -- --check.`,
        );
      }
    }

    if (!DECISION_ID_RE.test(row.id)) {
      addDiag(
        row.line,
        label,
        'invalid-id',
        `Decision ID on line ${row.line} must match D<sid4>-<nnn>.`,
        `Repair the decision ID on line ${row.line} of ${file} to D<sid4>-<nnn> format and rerun npm run check:refs and npm run governance:sync -- --check.`,
      );
    } else {
      const existing = firstById.get(row.id);
      if (existing !== undefined) {
        addDiag(
          row.line,
          row.id,
          'duplicate-id',
          `Duplicate decision ID ${row.id} appears on lines ${existing.line} and ${row.line}.`,
          `Assign a unique D<sid4>-<nnn> ID on line ${row.line} of ${file} and rerun npm run check:refs and npm run governance:sync -- --check.`,
          existing.line,
        );
      } else {
        firstById.set(row.id, row);
      }
    }

    if (row.decision === '') {
      addDiag(
        row.line,
        label,
        'missing-decision',
        `Decision row ${label} is missing its Decision text.`,
        `Populate the Decision column on line ${row.line} of ${file} and rerun npm run check:refs and npm run governance:sync -- --check.`,
      );
    }

    if (!isValidCalendarDate(row.date)) {
      addDiag(
        row.line,
        label,
        'invalid-date',
        `Decision row ${label} Date must be a valid YYYY-MM-DD calendar date.`,
        `Fix the Date column on line ${row.line} of ${file} to a valid YYYY-MM-DD date and rerun npm run check:refs and npm run governance:sync -- --check.`,
      );
    }

    if (row.by === '') {
      addDiag(
        row.line,
        label,
        'missing-by',
        `Decision row ${label} is missing its By author value.`,
        `Populate the By column on line ${row.line} of ${file} and rerun npm run check:refs and npm run governance:sync -- --check.`,
      );
    }

    if (row.source === '') {
      addDiag(
        row.line,
        label,
        'missing-source',
        `Decision row ${label} is missing its Source provenance.`,
        `Populate the Source column on line ${row.line} of ${file} and rerun npm run check:refs and npm run governance:sync -- --check.`,
      );
    }

    // Post-D8efc-001 rationale checks (pre-D8efc-001 blank rationales are grandfathered per REQ-GOV-051)
    const isPostCutoff = cutoffIndex !== -1 && row.rowIndex > cutoffIndex;
    if (isPostCutoff) {
      if (row.rationale === '' || isPlaceholderText(row.rationale)) {
        addDiag(
          row.line,
          label,
          'invalid-rationale',
          `Post-${CUTOFF_ID} decision row ${label} requires a non-placeholder rationale.`,
          `Write a 1–3 sentence rationale (>= 20 non-whitespace characters) on line ${row.line} of ${file} and rerun npm run check:refs and npm run governance:sync -- --check.`,
        );
      } else {
        const nonWsLen = row.rationale.replace(/\s+/g, '').length;
        const sentences = countSentences(row.rationale);
        if (nonWsLen < 20) {
          addDiag(
            row.line,
            label,
            'short-rationale',
            `Post-${CUTOFF_ID} decision row ${label} rationale has ${nonWsLen} non-whitespace characters (minimum 20).`,
            `Expand the rationale on line ${row.line} of ${file} to at least 20 non-whitespace characters in 1–3 sentences and rerun npm run check:refs and npm run governance:sync -- --check.`,
          );
        }
        if (sentences < 1 || sentences > 3) {
          addDiag(
            row.line,
            label,
            'rationale-sentence-count',
            `Post-${CUTOFF_ID} decision row ${label} rationale has ${sentences} sentences (required 1 to 3).`,
            `Rewrite the rationale on line ${row.line} of ${file} to 1–3 concise sentences and rerun npm run check:refs and npm run governance:sync -- --check.`,
          );
        }
      }
    }
  }

  // Validate all-or-nothing superseded_by edges, temporal ordering (strictly along edges), and cycles
  for (const row of rows) {
    if (row.supersededBy === '') continue;
    const label = DECISION_ID_RE.test(row.id) ? row.id : `line-${row.line}`;

    if (!DECISION_ID_RE.test(row.supersededBy)) {
      addDiag(
        row.line,
        label,
        'invalid-superseded-by',
        `Decision row ${label} superseded_by must be blank or a single D<sid4>-<nnn> ID (zero partial markers or multiple IDs).`,
        `Carry preserved clauses into one superseding decision and set superseded_by on line ${row.line} of ${file} to that single ID, then rerun npm run check:refs and npm run governance:sync -- --check.`,
      );
      continue;
    }

    if (row.supersededBy === row.id) {
      addDiag(
        row.line,
        label,
        'self-superseded-by',
        `Decision row ${label} cannot supersede itself.`,
        `Remove the self-reference in superseded_by on line ${row.line} of ${file} and rerun npm run check:refs and npm run governance:sync -- --check.`,
      );
      continue;
    }

    const target = firstById.get(row.supersededBy);
    if (target === undefined) {
      addDiag(
        row.line,
        label,
        'dangling-superseded-by',
        `Decision row ${label} superseded_by references nonexistent decision ${row.supersededBy}.`,
        `Replace ${row.supersededBy} on line ${row.line} of ${file} with an existing later decision ID and rerun npm run check:refs and npm run governance:sync -- --check.`,
      );
      continue;
    }

    // Enforce temporal ordering strictly along superseded_by edges (unrelated rows need not be globally date-sorted)
    const validTemporalOrder =
      isValidCalendarDate(row.date) &&
      isValidCalendarDate(target.date) &&
      (row.date < target.date || (row.date === target.date && row.rowIndex < target.rowIndex));
    if (!validTemporalOrder) {
      const rowDateLabel = isValidCalendarDate(row.date) ? row.date : 'invalid-date';
      const targetDateLabel = isValidCalendarDate(target.date) ? target.date : 'invalid-date';
      addDiag(
        row.line,
        label,
        'temporal-order-violation',
        `Decision row ${label} (${rowDateLabel}, line ${row.line}) cannot be superseded by earlier row ${target.id} (${targetDateLabel}, line ${target.line}).`,
        `Point superseded_by on line ${row.line} of ${file} only to a later decision (strictly later date, or later row on the same date) and rerun npm run check:refs and npm run governance:sync -- --check.`,
      );
    }
  }

  // Cycle detection across superseded_by chains
  const reportedCycleIds = new Set<string>();
  for (const row of rows) {
    if (!DECISION_ID_RE.test(row.id) || row.supersededBy === '' || row.supersededBy === row.id) continue;
    const seen = new Set<string>([row.id]);
    let cur: DecisionRow | undefined = firstById.get(row.supersededBy);
    while (cur !== undefined && cur.supersededBy !== '' && DECISION_ID_RE.test(cur.supersededBy)) {
      if (seen.has(cur.id)) {
        if (cur.id === row.id && !reportedCycleIds.has(row.id)) {
          reportedCycleIds.add(row.id);
          addDiag(
            row.line,
            row.id,
            'superseded-by-cycle',
            `Decision row ${row.id} participates in a superseded_by cycle.`,
            `Break the superseded_by cycle involving ${row.id} in ${file} and rerun npm run check:refs and npm run governance:sync -- --check.`,
          );
        }
        break;
      }
      seen.add(cur.id);
      cur = firstById.get(cur.supersededBy);
    }
  }

  return { rows, diagnostics, ok: diagnostics.length === 0 };
}
