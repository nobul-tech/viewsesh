// Plain positive instructions check: REQ-HRN-067 (RFC-0005, "Plain and
// positive instructions"; D7141-125, D7141-138). Reports uppercase booster
// words and negated openings in agent-facing files outside quoted text, code
// spans, code blocks, and reasoned entries of agents/instructions-allow.json.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isAgentFacingFile, toPosix, walkFiles } from './generated.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const ALLOW_LIST_REL = 'agents/instructions-allow.json';

/** Uppercase booster words prohibited in agent-facing instructions (RFC-0005 REQ-HRN-067). */
export const BOOSTER_WORDS = ['MUST', 'ALWAYS', 'NEVER', 'NOT', 'CRITICAL', 'IMPORTANT', 'REQUIRED'] as const;

export type InstructionKind = 'booster' | 'negated-opening' | 'allow-list-error';

export type InstructionFinding = {
  file: string;
  line: number;
  kind: InstructionKind;
  match: string;
  message: string;
};

export type AllowEntry = {
  path: string;
  text: string;
  reason: string;
};

export type InstructionsResult = {
  ok: boolean;
  findings: InstructionFinding[];
  checked: string[];
};

type LogicalBlock = {
  text: string;
  lineOfChar: number[];
  isHeading: boolean;
  isListItem: boolean;
};

const BOOSTER_RE = /\b(MUST|ALWAYS|NEVER|NOT|CRITICAL|IMPORTANT|REQUIRED)\b/g;
const NEGATED_OPENING_RE = /^(?:do\s+not|don['’]t|never|not)\b/i;
const FENCE_OPEN = /^\s{0,3}(`{3,}|~{3,})/;
const HEADING_RE = /^\s{0,3}#{1,6}\s+(.*)$/;
const LIST_ITEM_RE = /^\s*(?:[-*+]|\d+[.)])\s+(.*)$/;
const BLOCKQUOTE_RE = /^\s{0,3}>/;
const TABLE_SEP_RE = /^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?\s*$/;
const NON_SENTENCE_ABBREV = /(?:^|[\s(])(?:e\.g|i\.e|etc|vs|cf|approx|al|mr|mrs|ms|dr|jr|sr|st|no|fig|eq|vol|rev|v\d+(?:\.\d+)*|[a-z])$/i;

/** Masks inline code spans and double-quoted text with spaces of identical length so character indices stay aligned. */
function maskExcludedSpans(text: string): string {
  const chars = [...text];
  const n = chars.length;

  // Pass 1: CommonMark backtick code spans (`...`, ``...``, etc.).
  let i = 0;
  while (i < n) {
    if (chars[i] !== '`') {
      i += 1;
      continue;
    }
    let tickCount = 0;
    while (i + tickCount < n && chars[i + tickCount] === '`') tickCount += 1;
    const openEnd = i + tickCount;
    // Find matching closing run of exact same backtick length.
    let j = openEnd;
    let closeStart = -1;
    while (j < n) {
      if (chars[j] !== '`') {
        j += 1;
        continue;
      }
      let run = 0;
      while (j + run < n && chars[j + run] === '`') run += 1;
      if (run === tickCount) {
        closeStart = j;
        break;
      }
      j += run;
    }
    if (closeStart !== -1) {
      for (let k = i; k < closeStart + tickCount; k += 1) chars[k] = ' ';
      i = closeStart + tickCount;
    } else {
      i = openEnd;
    }
  }

  // Pass 2: double-quoted spans ("..." and curly “...”) on remaining unmasked characters.
  i = 0;
  while (i < n) {
    const ch = chars[i];
    if (ch !== '"' && ch !== '“') {
      i += 1;
      continue;
    }
    const closing = ch === '"' ? '"' : '”';
    let j = i + 1;
    let closeIdx = -1;
    while (j < n) {
      if (chars[j] === '\\' && ch === '"' && j + 1 < n) {
        j += 2;
        continue;
      }
      if (chars[j] === closing) {
        closeIdx = j;
        break;
      }
      j += 1;
    }
    if (closeIdx !== -1) {
      // Preserve terminal sentence punctuation inside a quoted sentence (e.g. `"Done." Never skip.`)
      // so the sentence following the quote is still recognized as a new sentence start.
      let innerEnd = closeIdx - 1;
      while (innerEnd > i && /\s/.test(chars[innerEnd] ?? '')) innerEnd -= 1;
      const terminal = innerEnd > i ? chars[innerEnd] : undefined;
      for (let k = i; k <= closeIdx; k += 1) chars[k] = ' ';
      if (terminal === '.' || terminal === '!' || terminal === '?') {
        chars[closeIdx] = terminal;
      }
      i = closeIdx + 1;
    } else {
      i += 1;
    }
  }

  return chars.join('');
}

/** Builds logical blocks from Markdown content, skipping frontmatter, code blocks, blockquotes, and HTML comments. */
function extractBlocks(content: string): LogicalBlock[] {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: LogicalBlock[] = [];
  let inFence = false;
  let fenceChar = '';
  let fenceLen = 0;
  let inHtmlComment = false;

  let startLine = 0;
  if (lines[0] === '---') {
    for (let i = 1; i < lines.length; i += 1) {
      if (lines[i] === '---' || lines[i] === '...') {
        startLine = i + 1;
        break;
      }
    }
  }

  let currentText = '';
  let currentLines: number[] = [];
  let currentIsHeading = false;
  let currentIsListItem = false;

  const flush = (): void => {
    if (currentText.trim() !== '') {
      blocks.push({
        text: currentText,
        lineOfChar: currentLines,
        isHeading: currentIsHeading,
        isListItem: currentIsListItem,
      });
    }
    currentText = '';
    currentLines = [];
    currentIsHeading = false;
    currentIsListItem = false;
  };

  const appendSegment = (segment: string, lineNo: number): void => {
    const trimmed = segment.trim();
    if (trimmed === '') return;
    if (currentText.length > 0) {
      currentText += ' ';
      currentLines.push(lineNo);
    }
    for (let j = 0; j < trimmed.length; j += 1) {
      currentText += trimmed[j];
      currentLines.push(lineNo);
    }
  };

  for (let i = startLine; i < lines.length; i += 1) {
    const lineNo = i + 1;
    let raw = lines[i] ?? '';

    if (inFence) {
      const closeRe = new RegExp(`^\\s{0,3}${fenceChar}{${fenceLen},}\\s*$`);
      if (closeRe.test(raw)) {
        inFence = false;
        fenceChar = '';
        fenceLen = 0;
      }
      continue;
    }

    const fenceMatch = FENCE_OPEN.exec(raw);
    if (fenceMatch !== null) {
      flush();
      const marker = fenceMatch[1] ?? '```';
      inFence = true;
      fenceChar = marker[0] ?? '`';
      fenceLen = marker.length;
      continue;
    }

    if (inHtmlComment) {
      const endIdx = raw.indexOf('-->');
      if (endIdx === -1) continue;
      inHtmlComment = false;
      raw = raw.slice(endIdx + 3);
    }
    while (raw.includes('<!--')) {
      const openIdx = raw.indexOf('<!--');
      const closeIdx = raw.indexOf('-->', openIdx + 4);
      if (closeIdx === -1) {
        raw = raw.slice(0, openIdx);
        inHtmlComment = true;
        break;
      }
      raw = `${raw.slice(0, openIdx)} ${raw.slice(closeIdx + 3)}`;
    }

    // Block quotes are quoted text and skipped per REQ-HRN-067.
    if (BLOCKQUOTE_RE.test(raw)) {
      flush();
      continue;
    }

    const stripped = raw.trim();
    if (stripped === '' || /^[-*_]{3,}$/.test(stripped)) {
      flush();
      continue;
    }

    const headingMatch = HEADING_RE.exec(raw);
    if (headingMatch !== null) {
      flush();
      currentIsHeading = true;
      appendSegment(headingMatch[1] ?? '', lineNo);
      flush();
      continue;
    }

    if (TABLE_SEP_RE.test(raw)) {
      flush();
      continue;
    }

    if (stripped.startsWith('|')) {
      flush();
      const cells = stripped.replace(/^\|/, '').replace(/\|$/, '').split('|');
      for (const cell of cells) {
        appendSegment(cell, lineNo);
        flush();
      }
      continue;
    }

    const listMatch = LIST_ITEM_RE.exec(raw);
    if (listMatch !== null) {
      flush();
      currentIsListItem = true;
      appendSegment(listMatch[1] ?? '', lineNo);
      continue;
    }

    appendSegment(raw, lineNo);
  }

  flush();
  return blocks;
}

/** Finds sentence start indices inside a masked block. */
function sentenceStartIndices(masked: string): number[] {
  const starts: number[] = [0];
  let segmentStart = 0;

  for (let i = 0; i < masked.length; i += 1) {
    const ch = masked[i];
    if (ch !== '.' && ch !== '!' && ch !== '?') continue;
    let endPos = i + 1;
    while (endPos < masked.length && (masked[endPos] === ')' || masked[endPos] === ']' || masked[endPos] === '*' || masked[endPos] === '_')) {
      endPos += 1;
    }
    if (endPos >= masked.length || !/\s/.test(masked[endPos] ?? '')) continue;
    if (ch === '.') {
      const before = masked.slice(segmentStart, i);
      if (NON_SENTENCE_ABBREV.test(before)) continue;
    }
    let nextStart = endPos;
    while (nextStart < masked.length && /\s/.test(masked[nextStart] ?? '')) nextStart += 1;
    if (nextStart < masked.length) {
      starts.push(nextStart);
      segmentStart = nextStart;
    }
    i = endPos - 1;
  }

  return starts;
}

/** True when an allow-list entry covers the match span `[start, end)` in `rawText` for `file`. */
function isAllowed(file: string, rawText: string, start: number, end: number, allowEntries: readonly AllowEntry[]): boolean {
  const rel = toPosix(file);
  for (const entry of allowEntries) {
    if (toPosix(entry.path) !== rel) continue;
    if (entry.text === '') continue;
    let searchFrom = 0;
    while (searchFrom < rawText.length) {
      const idx = rawText.indexOf(entry.text, searchFrom);
      if (idx === -1) break;
      const entryEnd = idx + entry.text.length;
      if (start < entryEnd && end > idx) return true;
      searchFrom = idx + 1;
    }
  }
  return false;
}

/** Checks one agent-facing file's text for uppercase booster words and negated openings (REQ-HRN-067). */
export function checkInstructionText(file: string, content: string, allowEntries: readonly AllowEntry[] = []): InstructionFinding[] {
  const rel = toPosix(file);
  const findings: InstructionFinding[] = [];
  const blocks = extractBlocks(content);

  for (const block of blocks) {
    const masked = maskExcludedSpans(block.text);

    // 1. Uppercase booster words anywhere outside excluded spans.
    BOOSTER_RE.lastIndex = 0;
    let m = BOOSTER_RE.exec(masked);
    while (m !== null) {
      const matchText = m[1] ?? m[0];
      const matchStart = m.index;
      const matchEnd = matchStart + matchText.length;
      if (!isAllowed(rel, block.text, matchStart, matchEnd, allowEntries)) {
        const line = block.lineOfChar[matchStart] ?? 1;
        findings.push({
          file: rel,
          line,
          kind: 'booster',
          match: matchText,
          message: `uppercase booster word "${matchText}" — rewrite in plain prose (D7141-125)`,
        });
      }
      m = BOOSTER_RE.exec(masked);
    }

    // 2. Negated openings at the start of any heading, list item, or sentence.
    const starts = sentenceStartIndices(masked);
    for (const rawStart of starts) {
      let idx = rawStart;
      // Skip leading whitespace and inline emphasis markers (**Not**, _Never_).
      while (idx < masked.length && /[\s*_]/.test(masked[idx] ?? '')) idx += 1;
      if (idx >= masked.length) continue;
      // Skip if the sentence opened with an excluded quote/code span that was masked to spaces.
      if (idx > rawStart && block.text.slice(rawStart, idx).trim() !== '') {
        // Check if only emphasis markers were skipped; if actual quoted/code content came first, skip opening check.
        const skippedRaw = block.text.slice(rawStart, idx).trim();
        if (!/^[*_]+$/.test(skippedRaw)) continue;
      }

      const rest = masked.slice(idx);
      const negMatch = NEGATED_OPENING_RE.exec(rest);
      if (negMatch === null) continue;
      const matched = negMatch[0];
      const matchEnd = idx + matched.length;
      if (isAllowed(rel, block.text, idx, matchEnd, allowEntries)) continue;
      const line = block.lineOfChar[idx] ?? 1;
      const surface = block.isHeading ? 'heading' : block.isListItem && rawStart === 0 ? 'list item' : 'sentence';
      findings.push({
        file: rel,
        line,
        kind: 'negated-opening',
        match: matched,
        message: `negated ${surface} opening "${matched}" — restate as the positive rule it protects (D7141-125)`,
      });
    }
  }

  findings.sort((a, b) => (a.line !== b.line ? a.line - b.line : a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0));
  return findings;
}

/** Loads and validates `agents/instructions-allow.json` when present. */
export function loadAllowList(root: string): { entries: AllowEntry[]; errors: InstructionFinding[] } {
  const absPath = path.join(root, ...ALLOW_LIST_REL.split('/'));
  if (!fs.existsSync(absPath)) return { entries: [], errors: [] };

  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(absPath, 'utf8'));
  } catch (err) {
    return {
      entries: [],
      errors: [
        {
          file: ALLOW_LIST_REL,
          line: 1,
          kind: 'allow-list-error',
          match: 'JSON',
          message: `invalid JSON in ${ALLOW_LIST_REL}: ${err instanceof Error ? err.message : String(err)}`,
        },
      ],
    };
  }

  const rawEntries: unknown = Array.isArray(parsed)
    ? parsed
    : typeof parsed === 'object' && parsed !== null && Array.isArray((parsed as { entries?: unknown }).entries)
      ? (parsed as { entries: unknown[] }).entries
      : undefined;

  if (!Array.isArray(rawEntries)) {
    return {
      entries: [],
      errors: [
        {
          file: ALLOW_LIST_REL,
          line: 1,
          kind: 'allow-list-error',
          match: 'schema',
          message: `${ALLOW_LIST_REL} must be a JSON array or an object with an "entries" array`,
        },
      ],
    };
  }

  const entries: AllowEntry[] = [];
  const errors: InstructionFinding[] = [];
  rawEntries.forEach((item, index) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      errors.push({
        file: ALLOW_LIST_REL,
        line: 1,
        kind: 'allow-list-error',
        match: `entry[${index}]`,
        message: `${ALLOW_LIST_REL}: entry ${index} must be an object with path, text and reason`,
      });
      return;
    }
    const rec = item as Record<string, unknown>;
    const entryPath = typeof rec.path === 'string' ? rec.path.trim() : '';
    const entryText = typeof rec.text === 'string' ? rec.text : '';
    const entryReason = typeof rec.reason === 'string' ? rec.reason.trim() : '';
    if (entryPath === '' || entryText === '' || entryReason === '') {
      errors.push({
        file: ALLOW_LIST_REL,
        line: 1,
        kind: 'allow-list-error',
        match: `entry[${index}]`,
        message: `${ALLOW_LIST_REL}: entry ${index} requires non-empty path, text and reason strings`,
      });
      return;
    }
    entries.push({ path: toPosix(entryPath), text: entryText, reason: entryReason });
  });

  return { entries, errors };
}

/** Runs `lint:instructions` over every agent-facing file under `root` (REQ-HRN-067). */
export function checkInstructions(root: string): InstructionsResult {
  const { entries, errors } = loadAllowList(root);
  const checked = walkFiles(root, isAgentFacingFile);
  const findings: InstructionFinding[] = [...errors];

  for (const rel of checked) {
    const content = fs.readFileSync(path.join(root, ...rel.split('/')), 'utf8');
    findings.push(...checkInstructionText(rel, content, entries));
  }

  return { ok: findings.length === 0, findings, checked };
}

/** Formats instruction-lint findings with file, line and D40ff-008 remediation guidance. */
export function formatInstructionsReport(result: InstructionsResult): string {
  if (result.ok) {
    return `lint:instructions: clean (${result.checked.length} agent-facing file(s) checked)\n`;
  }
  const lines = result.findings.map((f) => `REQ-HRN-067 ${f.file}:${f.line}: ${f.message}`);
  lines.push(
    `lint:instructions: ${result.findings.length} finding(s) across ${result.checked.length} checked file(s). Action: rewrite each finding in plain positive phrasing (D7141-125), or add a reasoned entry to ${ALLOW_LIST_REL} when quoting an external literal.`,
  );
  return `${lines.join('\n')}\n`;
}

const USAGE = `Usage: node tools/md-lint/src/instructions.ts [--root <dir>] [--help]

Checks every agent-facing file for uppercase booster words (MUST, ALWAYS,
NEVER, NOT, CRITICAL, IMPORTANT, REQUIRED) and negated sentence, list-item or
heading openings (Not, Do not, Don't, Never) outside quoted text, code spans,
code blocks and agents/instructions-allow.json (RFC-0005 REQ-HRN-067,
D7141-125, D7141-138).

Options:
  --root <dir>  Scan the directory at <dir> instead of this repository.
  --help, -h    Print this text.

Exit codes: 0 clean, 1 findings, 2 usage error, 3 internal error.
`;

function parseArgs(args: string[]): { root: string } | { help: true } | { error: string } {
  let root = REPO_ROOT;
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--help' || arg === '-h') return { help: true };
    if (arg === '--root') {
      const value = args[i + 1];
      if (value === undefined || value === '') return { error: '--root requires a directory path' };
      if (!fs.existsSync(value) || !fs.statSync(value).isDirectory()) return { error: `--root ${value} is not a directory` };
      root = path.resolve(value);
      i += 1;
    } else {
      return { error: `unknown argument: ${arg}` };
    }
  }
  return { root };
}

function main(args: string[]): number {
  const parsed = parseArgs(args);
  if ('help' in parsed) {
    process.stdout.write(USAGE);
    return 0;
  }
  if ('error' in parsed) {
    process.stderr.write(`${parsed.error}\n\n${USAGE}`);
    return 2;
  }
  const result = checkInstructions(parsed.root);
  const report = formatInstructionsReport(result);
  if (result.ok) {
    process.stdout.write(report);
    return 0;
  }
  process.stderr.write(report);
  return 1;
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    process.stderr.write(`lint:instructions: internal error: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exitCode = 3;
  }
}
