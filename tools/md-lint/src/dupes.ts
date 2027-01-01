// Duplicate-sentence check: REQ-HRN-014 (RFC-0005; D7141-033, D7141-079,
// D7141-081). Reports every sentence of 12 or more words that appears in two
// or more non-exempt Markdown files.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDupesExempt, walkMarkdownFiles } from './generated.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');

/** Minimum word count for a sentence to be checked for cross-file duplication (REQ-HRN-014). */
export const MIN_DUPE_WORDS = 12;

export type DupeLocation = {
  file: string;
  line: number;
};

export type DupeFinding = {
  sentence: string;
  normalized: string;
  wordCount: number;
  locations: DupeLocation[];
};

export type DupesResult = {
  ok: boolean;
  findings: DupeFinding[];
  checked: string[];
};

export type ExtractedSentence = {
  line: number;
  text: string;
  normalized: string;
  wordCount: number;
};

type LogicalBlock = {
  text: string;
  lineOfChar: number[];
};

const FENCE_OPEN = /^\s{0,3}(`{3,}|~{3,})/;
const HEADING_RE = /^\s{0,3}#{1,6}\s+(.*)$/;
const LIST_ITEM_RE = /^\s*(?:[-*+]|\d+[.)])\s+(.*)$/;
const TABLE_SEP_RE = /^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?\s*$/;
const BLOCKQUOTE_PREFIX = /^\s{0,3}(?:>\s*)+/;
const NON_SENTENCE_ABBREV = /(?:^|[\s(])(?:e\.g|i\.e|etc|vs|cf|approx|al|mr|mrs|ms|dr|jr|sr|st|no|fig|eq|vol|rev|v\d+(?:\.\d+)*|[a-z])$/i;

/** Strips Markdown inline markup while keeping display text for word counting and matching. */
function stripInlineMarkdown(raw: string): string {
  let out = raw;
  // Replace Markdown links [label](target) and images ![alt](target) with their visible text.
  out = out.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1');
  // Replace reference links [label][ref] with label.
  out = out.replace(/\[([^\]]+)\]\[[^\]]*\]/g, '$1');
  // Unwrap inline code spans.
  out = out.replace(/`+([^`]+)`+/g, '$1');
  // Remove emphasis markers.
  out = out.replace(/(\*\*|__|\*|_)/g, '');
  return out;
}

/** Extracts normalized words from a sentence string. */
function tokenizeWords(sentence: string): string[] {
  const plain = stripInlineMarkdown(sentence);
  const matches = plain.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g);
  return matches === null ? [] : matches.map((w) => w.toLowerCase());
}

/** Builds logical joined prose blocks from Markdown text while tracking exact 1-based line numbers. */
function extractBlocks(content: string): LogicalBlock[] {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: LogicalBlock[] = [];
  let inFence = false;
  let fenceChar = '';
  let fenceLen = 0;
  let inHtmlComment = false;

  let startLine = 0;
  // Skip leading YAML frontmatter block if present.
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

  const flush = (): void => {
    if (currentText.trim() !== '') {
      blocks.push({ text: currentText, lineOfChar: currentLines });
    }
    currentText = '';
    currentLines = [];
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

    // Strip HTML comments (single-line and multi-line).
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

    const stripped = raw.trim();
    if (stripped === '' || /^[-*_]{3,}$/.test(stripped)) {
      flush();
      continue;
    }

    const headingMatch = HEADING_RE.exec(raw);
    if (headingMatch !== null) {
      flush();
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

    // Strip leading blockquote markers if present.
    const unquoted = raw.replace(BLOCKQUOTE_PREFIX, '');
    const listMatch = LIST_ITEM_RE.exec(unquoted);
    if (listMatch !== null) {
      flush();
      appendSegment(listMatch[1] ?? '', lineNo);
      continue;
    }

    appendSegment(unquoted, lineNo);
  }

  flush();
  return blocks;
}

/** Splits a joined block into sentences while tracking the starting line of each sentence. */
function splitSentences(block: LogicalBlock): ExtractedSentence[] {
  const { text, lineOfChar } = block;
  const sentences: ExtractedSentence[] = [];
  let start = 0;

  const pushSlice = (from: number, to: number): void => {
    let s = from;
    let e = to;
    while (s < e && /\s/.test(text[s] ?? '')) s += 1;
    while (e > s && /\s/.test(text[e - 1] ?? '')) e -= 1;
    if (s >= e) return;
    const slice = text.slice(s, e);
    const words = tokenizeWords(slice);
    if (words.length < MIN_DUPE_WORDS) return;
    sentences.push({
      line: lineOfChar[s] ?? 1,
      text: slice,
      normalized: words.join(' '),
      wordCount: words.length,
    });
  };

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch !== '.' && ch !== '!' && ch !== '?') continue;
    const next = text[i + 1];
    // End of block, or punctuation followed by whitespace (optionally after closing quote/paren).
    let endPos = i + 1;
    while (
      endPos < text.length &&
      (text[endPos] === '"' || text[endPos] === "'" || text[endPos] === ')' || text[endPos] === ']' || text[endPos] === '*' || text[endPos] === '_')
    ) {
      endPos += 1;
    }
    const atEnd = endPos >= text.length;
    const followedBySpace = !atEnd && /\s/.test(text[endPos] ?? '');
    if (!atEnd && !followedBySpace) continue;

    // Avoid splitting on common abbreviations or decimals when the delimiter is '.'.
    if (ch === '.' && next !== undefined && /\s/.test(next)) {
      const before = text.slice(start, i);
      if (NON_SENTENCE_ABBREV.test(before)) continue;
    }

    pushSlice(start, endPos);
    start = endPos;
    i = endPos - 1;
  }

  if (start < text.length) {
    pushSlice(start, text.length);
  }
  return sentences;
}

/** Extracts all sentences of at least `MIN_DUPE_WORDS` words from Markdown content. */
export function extractSentences(content: string): ExtractedSentence[] {
  const out: ExtractedSentence[] = [];
  for (const block of extractBlocks(content)) {
    for (const sentence of splitSentences(block)) {
      out.push(sentence);
    }
  }
  return out;
}

/** Checks every non-exempt Markdown file under `root` for duplicated 12+ word sentences (REQ-HRN-014). */
export function checkDupes(root: string): DupesResult {
  const allMd = walkMarkdownFiles(root);
  const checked: string[] = [];
  const byNormalized = new Map<string, { sample: string; wordCount: number; locations: DupeLocation[]; files: Set<string> }>();

  for (const rel of allMd) {
    if (isDupesExempt(rel)) continue;
    checked.push(rel);
    const content = fs.readFileSync(path.join(root, ...rel.split('/')), 'utf8');
    const seenInFile = new Set<string>();
    for (const s of extractSentences(content)) {
      // Deduplicate repeated occurrences inside the same file so each file reports its first occurrence line.
      if (seenInFile.has(s.normalized)) continue;
      seenInFile.add(s.normalized);

      const entry = byNormalized.get(s.normalized);
      if (entry === undefined) {
        byNormalized.set(s.normalized, {
          sample: s.text,
          wordCount: s.wordCount,
          locations: [{ file: rel, line: s.line }],
          files: new Set([rel]),
        });
      } else {
        entry.locations.push({ file: rel, line: s.line });
        entry.files.add(rel);
      }
    }
  }

  const findings: DupeFinding[] = [];
  for (const [normalized, entry] of byNormalized) {
    if (entry.files.size < 2) continue;
    entry.locations.sort((a, b) => (a.file !== b.file ? (a.file < b.file ? -1 : 1) : a.line - b.line));
    findings.push({
      sentence: entry.sample,
      normalized,
      wordCount: entry.wordCount,
      locations: entry.locations,
    });
  }
  findings.sort((a, b) => {
    const aFirst = a.locations[0];
    const bFirst = b.locations[0];
    if (aFirst === undefined || bFirst === undefined) return 0;
    if (aFirst.file !== bFirst.file) return aFirst.file < bFirst.file ? -1 : 1;
    return aFirst.line - bFirst.line;
  });

  return { ok: findings.length === 0, findings, checked };
}

/** Formats duplicate-sentence findings with locations and D40ff-008 remediation guidance. */
export function formatDupesReport(result: DupesResult): string {
  if (result.ok) {
    return `lint:dupes: clean (${result.checked.length} file(s) checked)\n`;
  }
  const lines: string[] = [];
  for (const finding of result.findings) {
    const locs = finding.locations.map((l) => `${l.file}:${l.line}`).join(', ');
    const snippet = finding.sentence.length > 100 ? `${finding.sentence.slice(0, 97)}...` : finding.sentence;
    lines.push(`REQ-HRN-014 duplicate sentence (${finding.wordCount} words) in ${locs}: "${snippet}"`);
  }
  lines.push(
    `lint:dupes: ${result.findings.length} duplicated sentence(s) across ${result.checked.length} checked file(s). Action: keep each sentence in its canonical document and link to it from the other file(s) (P17, D7141-021).`,
  );
  return `${lines.join('\n')}\n`;
}

const USAGE = `Usage: node tools/md-lint/src/dupes.ts [--root <dir>] [--help]

Reports every sentence of 12 or more words repeated across two or more
non-exempt Markdown files (RFC-0005 REQ-HRN-014, REQ-HRN-184; exempts
docs/research/, docs/engineering/tool-evaluations/, docs/engineering/reviews/,
docs/progress-history/, and generated files per D7141-033, D7141-079,
D7141-081, D8326-006 and D8efc-002).

Options:
  --root <dir>  Scan the directory at <dir> instead of this repository.
  --help, -h    Print this text.

Exit codes: 0 clean, 1 duplicates found, 2 usage error, 3 internal error.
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
  const result = checkDupes(parsed.root);
  const report = formatDupesReport(result);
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
    process.stderr.write(`lint:dupes: internal error: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exitCode = 3;
  }
}
