// RFC-0036 v1.2 (REQ-RDR-001 to REQ-RDR-012) and RFC-0040 (REQ-GOV-064).
// Only the compact header is regenerated; every other view is a verbatim slice of the source.
import { isUtf8 } from 'node:buffer';
import fs from 'node:fs';
import path from 'node:path';
import { parseFrontmatter, stripDisallowedCodePoints } from './frontmatter.ts';

const SUPPLEMENT_KINDS = ['diagrams', 'examples', 'reference', 'rollout', 'history', 'test-plan'] as const;
type SupplementKind = (typeof SUPPLEMENT_KINDS)[number];
type Mode = 'default' | 'header' | 'full' | 'toc' | 'section' | 'req' | 'reqs' | 'range' | 'list' | 'query';
type QueryFilterKey = 'status' | 'req-area' | 'target' | 'decision' | 'requires';

const QUERY_FILTER_KEYS: readonly QueryFilterKey[] = ['decision', 'req-area', 'requires', 'status', 'target'];
const QUERY_FILTER_SET: ReadonlySet<string> = new Set(QUERY_FILTER_KEYS);
const MAX_FILE_BYTES = 4 * 1024 * 1024;

class ReaderError extends Error {
  readonly exitCode: 2 | 3;

  constructor(exitCode: 2 | 3, message: string) {
    super(message);
    this.exitCode = exitCode;
  }
}

type LineInfo = {
  lineNum: number;
  raw: string;
  text: string;
  startOffset: number;
  endOffset: number;
};

type HeadingInfo = {
  level: number;
  text: string;
  slug: string;
  permanentId: string | null;
  file: string;
  startLine: number;
  endLine: number;
  lineCount: number;
  charCount: number;
  sliceText: string;
};

type SupplementDoc = {
  kind: SupplementKind;
  file: string;
  content: string;
  lines: LineInfo[];
  headings: HeadingInfo[];
  permanentIds: string[];
};

type RfcTarget = {
  number: string;
  rfcId: string;
  stem: string;
  file: string;
  source: Buffer;
  supplements: SupplementDoc[];
};

type ReqRow = {
  id: string;
  rfcNumber: string;
  file: string;
  heading: string;
  line: number;
  rawRow: string;
  superseded: boolean;
};

type JsonSlice = {
  kind: string;
  file: string;
  heading: string | null;
  startLine: number;
  endLine: number;
  chars: number;
  text: string;
};

type JsonTarget = {
  rfc: string;
  file: string;
  lineCount: number;
  charCount: number;
  supplements: Array<{ kind: SupplementKind; file: string; permanentIds: string[] }>;
};

type RfcIndexDomainStats = {
  active: number;
  active_ranges: string[];
  superseded: number;
  superseded_ids: string[];
};

type RfcIndexEntry = {
  accepted_by: string | null;
  accepted_date: string | null;
  authors: string[];
  chars: number;
  created: string;
  decisions: string[];
  description: string;
  file: string;
  in_links: string[];
  open_questions: number;
  out_links: string[];
  required_by: string[];
  requirements_by_domain: Record<string, RfcIndexDomainStats>;
  requires: string[];
  rfc: string;
  status: string;
  superseded_by: string[];
  supersedes: string[];
  supplements: Array<{ file: string; kind: string; permanentIds: string[] }>;
  target: string[];
  title: string;
  version: string;
};

type ParsedArgs = {
  help: boolean;
  root?: string;
  mode: Mode;
  rfcs: string[];
  sections: string[];
  reqIds: string[];
  active: boolean;
  range?: string;
  lines: boolean;
  json: boolean;
  filters: Map<QueryFilterKey, string[]>;
};

const PERMANENT_ID_RE = /^((?:FIG|EX|REF|TC)-\d{4}-\d{2})\b/;
const VALID_REQ_ID = /^REQ-[A-Z]+-\d+$/;
const ARCHIVE_POINTER_PREFIX = /^- (?:Older versions \(v\d+\.\d+(?:(?:–|-| to )v\d+\.\d+)?\):|v\d+\.\d+ to v\d+\.\d+:)/;

const usage = `Usage: npm run --silent rfc -- [RFC-]<number>... [options]
  Use one to four digits per RFC. Default view shortens the change log.
  --header             Print the original header up to the Summary heading.
  --full               Print the complete file.
  --toc                Print H1-H4 headings with line/char counts and companion supplements.
  --section <query>    Print matching section verbatim (repeatable; text, slug, or H2 ID).
  --req <ID[,ID...]>   Print verbatim requirement row(s) (repeatable; RFC number optional).
  --reqs               Print all requirement rows in target RFC(s).
  --active             With --reqs, omit Superseded by rows and report omitted count.
  --range <start:end>  Print 1-based inclusive line range verbatim.
  --lines              Prefix emitted text lines with original 1-based L<n>: numbers.
  --list               List all indexed RFCs from docs/engineering/rfc-index.json.
  --query              Filter docs/engineering/rfc-index.json using literal filter flags:
    --status <val>       Match RFC status (exact; repeatable for OR).
    --req-area <AREA>    Match requirement domain area (exact; repeatable for OR).
    --target <v0.x>      Match target release (exact; repeatable for OR).
    --decision <D*>      Match linked decision ID (exact; repeatable for OR).
    --requires <NNNN>    Match required 4-digit RFC (exact; repeatable for OR).
  --json               Emit deterministic UTF-8 JSON (schemaVersion: 1).
  --root <dir>         Resolve rfcs/ and docs/engineering/rfcs/ under <dir>.
  --help               Show this help.
`;

function sanitizeStderrText(text: string): string {
  return text
    .split('\n')
    .map((line) => stripDisallowedCodePoints(line))
    .join('\n');
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function githubSlug(heading: string): string {
  return heading
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-');
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function splitLinesWithOffsets(content: string): LineInfo[] {
  const result: LineInfo[] = [];
  if (content.length === 0) return result;
  let offset = 0;
  let lineNum = 1;
  while (offset < content.length) {
    const lf = content.indexOf('\n', offset);
    const endOffset = lf === -1 ? content.length : lf + 1;
    const raw = content.slice(offset, endOffset);
    const text = raw.endsWith('\r\n') ? raw.slice(0, -2) : raw.endsWith('\n') ? raw.slice(0, -1) : raw;
    result.push({ lineNum, raw, text, startOffset: offset, endOffset });
    offset = endOffset;
    lineNum += 1;
  }
  return result;
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split(/(?<!\\)\|/)
    .map((cell) => cell.replaceAll('\\|', '|').trim());
}

function frontmatterBodyStartLineIndex(content: string, file: string): number {
  if (!content.startsWith('---\n') && !content.startsWith('---\r\n')) return 0;
  const fmRes = parseFrontmatter(content, { file });
  return fmRes.ok ? fmRes.frontmatter.endLine : 0;
}

function parseHeadings(content: string, lines: readonly LineInfo[], file: string): HeadingInfo[] {
  const rawHeadings: Array<{ level: number; text: string; lineIndex: number }> = [];
  const startIdx = frontmatterBodyStartLineIndex(content, file);
  let fence: [string, number] | null = null;
  for (let i = startIdx; i < lines.length; i += 1) {
    const text = lines[i].text;
    const fm = /^\s{0,3}(`{3,}|~{3,})/.exec(text);
    if (fence !== null) {
      if (fm && fm[1][0] === fence[0] && fm[1].length >= fence[1] && /^\s{0,3}(?:`{3,}|~{3,})\s*$/.test(text)) fence = null;
      continue;
    }
    if (fm) {
      fence = [fm[1][0], fm[1].length];
      continue;
    }
    const hm = /^ {0,3}(#{1,6})[ \t]+(.+?)(?:[ \t]+#+[ \t]*)?$/.exec(text);
    if (hm) {
      rawHeadings.push({ level: hm[1].length, text: hm[2].trim(), lineIndex: i });
    }
  }
  return rawHeadings.map((h, idx) => {
    let endIdx = lines.length - 1;
    for (let j = idx + 1; j < rawHeadings.length; j += 1) {
      if (rawHeadings[j].level <= h.level) {
        endIdx = rawHeadings[j].lineIndex - 1;
        break;
      }
    }
    while (endIdx > h.lineIndex && lines[endIdx].text.trim() === '') {
      endIdx -= 1;
    }
    const startLine = lines[h.lineIndex].lineNum;
    const endLine = lines[endIdx].lineNum;
    const sliceText = content.slice(lines[h.lineIndex].startOffset, lines[endIdx].endOffset);
    const permanentId = h.level === 2 ? (PERMANENT_ID_RE.exec(h.text)?.[1] ?? null) : null;
    return {
      level: h.level,
      text: h.text,
      slug: githubSlug(h.text),
      permanentId,
      file,
      startLine,
      endLine,
      lineCount: endLine - startLine + 1,
      charCount: sliceText.length,
      sliceText,
    };
  });
}

function parseReqRows(content: string, lines: readonly LineInfo[], rfcNumber: string, file: string): ReqRow[] {
  const rows: ReqRow[] = [];
  const startIdx = frontmatterBodyStartLineIndex(content, file);
  let fence: [string, number] | null = null;
  let currentHeading = `RFC-${rfcNumber}`;
  for (let i = startIdx; i < lines.length; i += 1) {
    const text = lines[i].text;
    const fm = /^\s{0,3}(`{3,}|~{3,})/.exec(text);
    if (fence !== null) {
      if (fm && fm[1][0] === fence[0] && fm[1].length >= fence[1] && /^\s{0,3}(?:`{3,}|~{3,})\s*$/.test(text)) fence = null;
      continue;
    }
    if (fm) {
      fence = [fm[1][0], fm[1].length];
      continue;
    }
    const hm = /^ {0,3}(#{1,6})[ \t]+(.+?)(?:[ \t]+#+[ \t]*)?$/.exec(text);
    if (hm) {
      currentHeading = hm[2].trim();
      continue;
    }
    const hdr = text.trim().startsWith('|') ? splitTableRow(text) : [];
    if (hdr.length >= 2 && hdr[0].toLowerCase() === 'id' && /^requirement\b/i.test(hdr[1]) && /^\|\s*:?-{3,}/.test((lines[i + 1]?.text ?? '').trim())) {
      for (i += 2; i < lines.length && lines[i].text.trim().startsWith('|'); i += 1) {
        const cells = splitTableRow(lines[i].text);
        const id = (cells[0] ?? '').replace(/^`|`$/g, '').trim();
        if (VALID_REQ_ID.test(id)) {
          rows.push({
            id,
            rfcNumber,
            file,
            heading: currentHeading,
            line: lines[i].lineNum,
            rawRow: lines[i].text,
            superseded: /^Superseded by\b/i.test(cells[1] ?? ''),
          });
        }
      }
      i -= 1;
    }
  }
  return rows;
}

function validateVersionsBlock(introduction: string, history: readonly string[], stem: string, newline: '\n' | '\r\n'): string | undefined {
  // RFC-0001 and RFC-0002 introduce the list with a wrapped parenthetical.
  if (introduction !== 'Versions:' && !/^Versions \([^()]+\):?$/.test(introduction)) return undefined;
  const version = /^- (v\d+\.\d+)(?= |:|$)/;
  const entries = history.join(newline + newline).split(newline);
  const bullets: string[][] = [];
  for (const line of entries) {
    if (line === '') continue;
    if (line.startsWith('  ')) {
      if (bullets.length === 0) return undefined;
      bullets[bullets.length - 1].push(line);
    } else {
      bullets.push([line]);
    }
  }
  if (bullets.length === 0) return undefined;

  const historyHrefRe = new RegExp(`\\]\\(\\.\\.\\/docs\\/engineering\\/rfcs\\/${escapeRegExp(stem)}-history\\.md(?:#[^)\\s]+)?\\)`);
  for (let i = 0; i < bullets.length; i += 1) {
    const first = bullets[i][0];
    if (ARCHIVE_POINTER_PREFIX.test(first)) {
      // Must be a single trailing archive pointer after at least one version bullet.
      if (i === 0 || i !== bullets.length - 1) return undefined;
      const joined = bullets[i].map((l) => l.trim()).join(' ');
      if (!historyHrefRe.test(joined)) return undefined;
    } else if (!version.test(first)) {
      return undefined;
    }
  }

  return version.exec(bullets[0][0])?.[1];
}

function compactYamlHeader(text: string, number: string, stem: string, newline: '\n' | '\r\n'): string | undefined {
  const fmRes = parseFrontmatter(text, { file: `rfcs/${stem}.md`, filenameRfc: number });
  if (!fmRes.ok) return undefined;
  const fm = fmRes.frontmatter;
  if (fm.rfc !== number) return undefined;

  const rawRest = text.slice(fm.bodyStartOffset);
  const rest = rawRest.startsWith(newline) ? rawRest.slice(newline.length) : rawRest;
  const [title, introduction, ...history] = rest.split(newline + newline);
  if (!title?.startsWith(`# RFC-${number}: `) || !/^# RFC-\d{4}: \S.*$/.test(title) || title.includes(newline)) return undefined;
  if (!introduction || !history.length) return undefined;

  const latest = validateVersionsBlock(introduction, history, stem, newline);
  if (!latest || latest !== `v${fm.version}`) return undefined;

  const statusLine =
    fm.accepted_date !== undefined && fm.accepted_by !== undefined
      ? `- Status: ${fm.status} (${fm.accepted_date}, ${fm.accepted_by})`
      : `- Status: ${fm.status}`;
  const kept: string[] = [title, '', statusLine, `- Version: v${fm.version}`, `- Target: ${fm.target.join(', ')}`];
  if (fm.supersedes.length > 0) {
    kept.push(`- Supersedes: ${fm.supersedes.map((n) => `RFC-${n}`).join(', ')}`);
  }
  if (fm.superseded_by.length > 0) {
    kept.push(`- Superseded by: ${fm.superseded_by.map((n) => `RFC-${n}`).join(', ')}`);
  }
  const summary = text.split(newline).length;
  kept.push(`- Summary starts at line ${summary}. Read the original header with \`npm run --silent rfc -- ${number} --header\`.`, '', '');
  return kept.join(newline);
}

function compactHeader(header: Buffer, number: string, stem: string): string | undefined {
  if (!isUtf8(header)) return;
  const text = header.toString();
  const newline = text.includes('\r\n') ? '\r\n' : '\n';
  if (/[\r\n]/.test(text.replaceAll(newline, ''))) return;

  if (text.startsWith(`---${newline}`)) {
    return compactYamlHeader(text, number, stem, newline);
  }

  const [title, metadata, introduction, ...history] = text.split(newline + newline);
  if (!title.startsWith(`# RFC-${number}: `) || !/^# RFC-\d{4}: \S.*$/.test(title)) return;
  if (!metadata || !introduction || !history.length) return;

  const [status, created, authors, ...rest] = metadata.split(newline);
  if (!/^- Status: \S/.test(status) || !/^- Created: \d{4}-\d{2}-\d{2}$/.test(created) || !/^- Authors: \S/.test(authors)) return;
  const kept = [title, '', status];
  let index = 0;
  // An indented list item may introduce another field. Only omit plain author continuations.
  while (rest[index]?.startsWith('  ')) {
    if (/^\s*(?:[-+*]|\d+[.)])(?:\s|$)/.test(rest[index])) return;
    index++;
  }
  for (const field of ['- Supersedes:', '- Superseded by:']) {
    const line = rest[index];
    if (line?.startsWith(field)) {
      if (line.slice(field.length).trim()) kept.push(line);
      index++;
    }
  }
  if (index !== rest.length) return;

  const latest = validateVersionsBlock(introduction, history, stem, newline);
  if (!latest) return;

  const summary = text.split(newline).length;
  kept.push(
    `- Latest version: ${latest}`,
    `- Summary starts at line ${summary}. Read the original header with \`npm run --silent rfc -- ${number} --header\`.`,
    '',
    '',
  );
  return kept.join(newline);
}

function summaryOffset(source: Buffer): number | undefined {
  // Latin-1 keeps line indices equal to byte offsets, including for UTF-8 and malformed headers.
  let fence = '';
  let comment = false;
  for (const match of source.toString('latin1').matchAll(/^.*$/gm)) {
    const line = match[0];
    if (comment) {
      if (line.includes('-->')) comment = false;
      continue;
    }
    const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (fence) {
      if (marker?.[1].startsWith(fence) && !marker[2].trim()) fence = '';
    } else if (marker) {
      fence = marker[1];
    } else if (/^ {0,3}<!--/.test(line)) {
      comment = !line.includes('-->');
    } else if (/^ {0,3}##(?:[ \t]|$)/.test(line)) {
      return line === '## Summary' ? match.index : undefined;
    }
  }
}

function isContainedPath(rootReal: string, targetReal: string): boolean {
  const rel = path.relative(rootReal, targetReal);
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}

function resolveRoot(explicitRoot: string | undefined): string {
  if (explicitRoot !== undefined) return path.resolve(explicitRoot);
  const cwd = process.cwd();
  const cwdRfcs = path.join(cwd, 'rfcs');
  try {
    const st = fs.lstatSync(cwdRfcs);
    if (st.isDirectory() || st.isSymbolicLink()) return cwd;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'EACCES' || code === 'EPERM' || code === 'ERR_ACCESS_DENIED') {
      throw new ReaderError(3, `Cannot read rfcs/ (permission denied: ${code}). Check directory permissions or pass --root <dir>.`);
    }
  }
  return path.resolve(import.meta.dirname, '..', '..', '..');
}

function resolveSafeRoot(repoRoot: string): string {
  try {
    return fs.realpathSync(repoRoot);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException)?.code;
    if (code === 'EACCES' || code === 'EPERM' || code === 'ERR_ACCESS_DENIED') {
      throw new ReaderError(3, `Cannot read rfcs/ (permission denied: ${code}). Check directory permissions or pass --root <dir>.`);
    }
    throw new ReaderError(3, `Cannot resolve repository root${code ? ` (${code})` : ''}. Check --root <dir> and directory permissions.`);
  }
}

function assertSafeDir(rootReal: string, segments: readonly string[], allowMissing: boolean): string | null {
  let current = rootReal;
  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i];
    const rel = segments.slice(0, i + 1).join('/');
    current = path.join(current, seg);
    let st: fs.Stats;
    try {
      st = fs.lstatSync(current);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException)?.code;
      if (allowMissing && (code === 'ENOENT' || code === 'ENOTDIR')) return null;
      if (code === 'EACCES' || code === 'EPERM' || code === 'ERR_ACCESS_DENIED') {
        throw new ReaderError(3, `Cannot read ${rel}/ (permission denied: ${code}). Check directory permissions or pass --root <dir>.`);
      }
      throw new ReaderError(3, `Cannot read ${rel}/${code ? ` (${code})` : ''}. Check repository layout or pass --root <dir>.`);
    }
    if (st.isSymbolicLink()) {
      throw new ReaderError(3, `Refusing symlink directory ${rel}/. Replace the symlink with a regular directory inside the repository.`);
    }
    if (!st.isDirectory()) {
      if (allowMissing) return null;
      throw new ReaderError(3, `Expected directory at ${rel}/, found non-directory. Check repository layout or pass --root <dir>.`);
    }
    let realCur: string;
    try {
      realCur = fs.realpathSync(current);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException)?.code;
      throw new ReaderError(3, `Cannot resolve ${rel}/${code ? ` (${code})` : ''}. Check directory permissions.`);
    }
    if (!isContainedPath(rootReal, realCur)) {
      throw new ReaderError(3, `Refusing directory outside repository root at ${rel}/. Keep all files inside the repository.`);
    }
  }
  return current;
}

function assertSafeRegularFile(
  rootReal: string,
  dirSegments: readonly string[],
  filename: string,
  allowMissing: boolean,
  itemLabel?: string,
): { abs: string; stat: fs.Stats } | null {
  const dirAbs = assertSafeDir(rootReal, dirSegments, allowMissing);
  if (dirAbs === null) return null;
  const abs = path.join(dirAbs, filename);
  const rel = [...dirSegments, filename].join('/');
  const label = itemLabel ?? rel;
  let st: fs.Stats;
  try {
    st = fs.lstatSync(abs);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException)?.code;
    if (allowMissing && (code === 'ENOENT' || code === 'ENOTDIR')) return null;
    if (code === 'EACCES' || code === 'EPERM' || code === 'ERR_ACCESS_DENIED') {
      throw new ReaderError(3, `Cannot read ${label} (permission denied: ${code}). Check ${rel} and file permissions.`);
    }
    throw new ReaderError(3, `Cannot read ${label}${code ? ` (${code})` : ''}. Ensure ${rel} exists and is readable.`);
  }
  if (st.isSymbolicLink()) {
    throw new ReaderError(3, `Refusing symlink file ${rel}. Replace the symlink with a regular file inside the repository.`);
  }
  if (!st.isFile()) {
    throw new ReaderError(3, `Refusing non-regular file at ${rel}. Ensure ${rel} is a regular file.`);
  }
  let realFile: string;
  try {
    realFile = fs.realpathSync(abs);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException)?.code;
    throw new ReaderError(3, `Cannot resolve ${label}${code ? ` (${code})` : ''}. Check ${rel} and file permissions.`);
  }
  if (!isContainedPath(rootReal, realFile)) {
    throw new ReaderError(3, `Refusing file outside repository root at ${rel}. Keep all files inside the repository.`);
  }
  return { abs: realFile, stat: st };
}

function readBoundedSafeFile(
  rootReal: string,
  dirSegments: readonly string[],
  filename: string,
  allowMissing: boolean,
  itemLabel?: string,
): { abs: string; rel: string; buf: Buffer } | null {
  const safe = assertSafeRegularFile(rootReal, dirSegments, filename, allowMissing, itemLabel);
  if (safe === null) return null;
  const rel = [...dirSegments, filename].join('/');
  const label = itemLabel ?? rel;
  if (safe.stat.size > MAX_FILE_BYTES) {
    throw new ReaderError(3, `File ${rel} exceeds the 4 MiB safety bound. Reduce file size or inspect it directly.`);
  }
  const openFlags =
    fs.constants.O_RDONLY |
    (typeof fs.constants.O_NOFOLLOW === 'number' ? fs.constants.O_NOFOLLOW : 0) |
    (typeof fs.constants.O_NONBLOCK === 'number' ? fs.constants.O_NONBLOCK : 0);
  let fd: number;
  try {
    fd = fs.openSync(safe.abs, openFlags);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException)?.code;
    if (code === 'ELOOP') {
      throw new ReaderError(3, `Refusing symlink file ${rel}. Replace the symlink with a regular file inside the repository.`);
    }
    if (code === 'EACCES' || code === 'EPERM' || code === 'ERR_ACCESS_DENIED') {
      throw new ReaderError(3, `Cannot read ${label} (permission denied: ${code}). Check ${rel} and file permissions.`);
    }
    throw new ReaderError(3, `Cannot read ${label}${code ? ` (${code})` : ''}. Check ${rel} and file permissions.`);
  }
  try {
    const fdStat = fs.fstatSync(fd);
    if (!fdStat.isFile()) {
      throw new ReaderError(3, `Refusing non-regular file at ${rel}. Ensure ${rel} is a regular file.`);
    }
    if (fdStat.size > MAX_FILE_BYTES) {
      throw new ReaderError(3, `File ${rel} exceeds the 4 MiB safety bound. Reduce file size or inspect it directly.`);
    }
    const chunks: Buffer[] = [];
    let total = 0;
    const chunkSize = 64 * 1024;
    while (true) {
      const remaining = MAX_FILE_BYTES + 1 - total;
      const chunk = Buffer.allocUnsafe(Math.min(chunkSize, remaining));
      const bytesRead = fs.readSync(fd, chunk, 0, chunk.length, null);
      if (bytesRead === 0) break;
      total += bytesRead;
      if (total > MAX_FILE_BYTES) {
        throw new ReaderError(3, `File ${rel} exceeds the 4 MiB safety bound. Reduce file size or inspect it directly.`);
      }
      chunks.push(bytesRead === chunk.length ? chunk : chunk.subarray(0, bytesRead));
    }
    const buf = chunks.length === 1 ? chunks[0] : Buffer.concat(chunks, total);
    return { abs: safe.abs, rel, buf };
  } catch (error) {
    if (error instanceof ReaderError) throw error;
    const code = (error as NodeJS.ErrnoException)?.code;
    if (code === 'EACCES' || code === 'EPERM' || code === 'ERR_ACCESS_DENIED') {
      throw new ReaderError(3, `Cannot read ${label} (permission denied: ${code}). Check ${rel} and file permissions.`);
    }
    throw new ReaderError(3, `Cannot read ${label}${code ? ` (${code})` : ''}. Check ${rel} and file permissions.`);
  } finally {
    fs.closeSync(fd);
  }
}

function discoverSupplements(rootReal: string, stem: string): SupplementDoc[] {
  const dirAbs = assertSafeDir(rootReal, ['docs', 'engineering', 'rfcs'], true);
  if (dirAbs === null) return [];
  const supplements: SupplementDoc[] = [];
  for (const kind of SUPPLEMENT_KINDS) {
    const filename = `${stem}-${kind}.md`;
    const safe = readBoundedSafeFile(rootReal, ['docs', 'engineering', 'rfcs'], filename, true);
    if (safe === null) continue;
    const content = safe.buf.toString('utf8');
    const rel = safe.rel;
    const lines = splitLinesWithOffsets(content);
    const headings = parseHeadings(content, lines, rel);
    const permanentIds = headings.map((h) => h.permanentId).filter((id): id is string => id !== null);
    supplements.push({ kind, file: rel, content, lines, headings, permanentIds });
  }
  return supplements;
}

function loadRfc(rootReal: string, number: string, includeSupplements: boolean): RfcTarget {
  const rfcsDir = assertSafeDir(rootReal, ['rfcs'], false);
  if (rfcsDir === null) {
    throw new ReaderError(3, `Cannot read RFC-${number}. Ensure rfcs/ exists.`);
  }
  let matches: fs.Dirent[];
  try {
    matches = fs
      .readdirSync(rfcsDir, { withFileTypes: true })
      .filter((entry) => entry.name.startsWith(`${number}-`) && entry.name.endsWith('.md') && (!entry.isDirectory() || entry.isSymbolicLink()));
  } catch (error) {
    const code = (error as NodeJS.ErrnoException)?.code;
    throw new ReaderError(3, `Cannot read RFC-${number}${code ? ` (${code})` : ''}. Check rfcs/ and file permissions.`);
  }
  if (matches.length !== 1) {
    throw new ReaderError(3, `Cannot read RFC-${number}. Found ${matches.length} files. Ensure exactly one rfcs/${number}-*.md exists.`);
  }
  const filename = matches[0].name;
  const stem = filename.slice(0, -3);
  const safe = readBoundedSafeFile(rootReal, ['rfcs'], filename, false, `RFC-${number}`);
  if (safe === null) {
    throw new ReaderError(3, `Cannot read RFC-${number}. Ensure rfcs/${filename} exists.`);
  }
  return {
    number,
    rfcId: `RFC-${number}`,
    stem,
    file: safe.rel,
    source: safe.buf,
    supplements: includeSupplements ? discoverSupplements(rootReal, stem) : [],
  };
}

function loadAllRfcs(rootReal: string, includeSupplements: boolean): RfcTarget[] {
  const rfcsDir = assertSafeDir(rootReal, ['rfcs'], false);
  if (rfcsDir === null) {
    throw new ReaderError(3, 'Cannot read rfcs/. Check repository layout or pass --root <dir>.');
  }
  let names: string[];
  try {
    names = fs
      .readdirSync(rfcsDir, { withFileTypes: true })
      .filter((entry) => /^\d{4}-.*\.md$/.test(entry.name) && (!entry.isDirectory() || entry.isSymbolicLink()))
      .map((entry) => entry.name)
      .sort();
  } catch (error) {
    const code = (error as NodeJS.ErrnoException)?.code;
    throw new ReaderError(3, `Cannot read rfcs/${code ? ` (${code})` : ''}. Check directory permissions or pass --root <dir>.`);
  }
  return names.map((filename) => {
    const number = filename.slice(0, 4);
    const stem = filename.slice(0, -3);
    const safe = readBoundedSafeFile(rootReal, ['rfcs'], filename, false, `RFC-${number}`);
    if (safe === null) {
      throw new ReaderError(3, `Cannot read RFC-${number}. Ensure rfcs/${filename} exists.`);
    }
    return {
      number,
      rfcId: `RFC-${number}`,
      stem,
      file: safe.rel,
      source: safe.buf,
      supplements: includeSupplements ? discoverSupplements(rootReal, stem) : [],
    };
  });
}

function isValidRfcIndexEntry(value: unknown): value is RfcIndexEntry {
  if (!isPlainObject(value)) return false;
  if (
    typeof value.rfc !== 'string' ||
    typeof value.status !== 'string' ||
    typeof value.version !== 'string' ||
    typeof value.title !== 'string' ||
    typeof value.file !== 'string'
  ) {
    return false;
  }
  if (!isStringArray(value.target) || !isStringArray(value.decisions) || !isStringArray(value.requires)) {
    return false;
  }
  if (!isPlainObject(value.requirements_by_domain)) return false;
  return true;
}

function loadRfcIndex(rootReal: string): RfcIndexEntry[] {
  const safe = readBoundedSafeFile(rootReal, ['docs', 'engineering'], 'rfc-index.json', false, 'docs/engineering/rfc-index.json');
  if (safe === null) {
    throw new ReaderError(3, 'Missing docs/engineering/rfc-index.json. Run npm run governance:sync to generate it.');
  }
  const buf = safe.buf;
  if (!isUtf8(buf)) {
    throw new ReaderError(3, 'Index docs/engineering/rfc-index.json is not valid UTF-8. Regenerate it with npm run governance:sync.');
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(buf.toString('utf8'));
  } catch {
    throw new ReaderError(3, 'Index docs/engineering/rfc-index.json is not valid JSON. Regenerate it with npm run governance:sync.');
  }
  if (!isPlainObject(parsed) || parsed.schemaVersion !== 1 || !Array.isArray(parsed.rfcs)) {
    throw new ReaderError(3, 'Index docs/engineering/rfc-index.json failed schemaVersion 1 validation. Regenerate it with npm run governance:sync.');
  }
  const entries: RfcIndexEntry[] = [];
  for (const item of parsed.rfcs) {
    if (!isValidRfcIndexEntry(item)) {
      throw new ReaderError(3, 'Index docs/engineering/rfc-index.json contains a malformed RFC entry. Regenerate it with npm run governance:sync.');
    }
    entries.push(item);
  }
  return entries.sort((a, b) => Number.parseInt(a.rfc, 10) - Number.parseInt(b.rfc, 10) || (a.rfc < b.rfc ? -1 : a.rfc > b.rfc ? 1 : 0));
}

function parseArgs(argv: string[]): ParsedArgs {
  if (argv.length === 1 && argv[0] === '--help') {
    return { help: true, mode: 'default', rfcs: [], sections: [], reqIds: [], active: false, lines: false, json: false, filters: new Map() };
  }
  let root: string | undefined;
  const modeState: { mode: Mode; flag?: string } = { mode: 'default' };
  const rfcs: string[] = [];
  const seenRfcs = new Set<string>();
  const sections: string[] = [];
  const reqIds: string[] = [];
  const filters = new Map<QueryFilterKey, string[]>();
  let active = false;
  let range: string | undefined;
  let lines = false;
  let json = false;

  const setMode = (nextMode: Mode, flag: string): void => {
    if (modeState.mode !== 'default' && modeState.mode !== nextMode) {
      throw new ReaderError(2, `Conflicting mode flags (${modeState.flag} and ${flag}). Choose only one mode, or run with --help.`);
    }
    if (modeState.mode === nextMode && nextMode !== 'section' && nextMode !== 'req') {
      throw new ReaderError(2, `Duplicate flag ${flag}. Pass ${flag} at most once, or run with --help.`);
    }
    modeState.mode = nextMode;
    modeState.flag = flag;
  };

  const addFilter = (key: QueryFilterKey, value: string): void => {
    const existing = filters.get(key);
    if (existing === undefined) filters.set(key, [value]);
    else existing.push(value);
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help') {
      throw new ReaderError(2, `Invalid arguments: --help cannot be combined with other options.\n${usage}`);
    }
    if (arg === '--header') {
      setMode('header', '--header');
    } else if (arg === '--full') {
      setMode('full', '--full');
    } else if (arg === '--toc') {
      setMode('toc', '--toc');
    } else if (arg === '--reqs') {
      setMode('reqs', '--reqs');
    } else if (arg === '--list') {
      setMode('list', '--list');
    } else if (arg === '--query') {
      setMode('query', '--query');
    } else if (arg === '--active') {
      if (active) throw new ReaderError(2, 'Duplicate flag --active. Pass --active at most once, or run with --help.');
      active = true;
    } else if (arg === '--lines') {
      if (lines) throw new ReaderError(2, 'Duplicate flag --lines. Pass --lines at most once, or run with --help.');
      lines = true;
    } else if (arg === '--json') {
      if (json) throw new ReaderError(2, 'Duplicate flag --json. Pass --json at most once, or run with --help.');
      json = true;
    } else if (arg === '--root') {
      if (root !== undefined) throw new ReaderError(2, 'Duplicate flag --root. Pass --root at most once, or run with --help.');
      const next = argv[i + 1];
      if (!next || next.startsWith('-')) throw new ReaderError(2, 'Missing value for --root. Provide a directory path, or run with --help.');
      root = next;
      i += 1;
    } else if (arg === '--section') {
      setMode('section', '--section');
      const next = argv[i + 1];
      if (!next || next.startsWith('-')) throw new ReaderError(2, 'Missing value for --section. Provide a heading text, slug or ID, or run with --help.');
      sections.push(next);
      i += 1;
    } else if (arg === '--req') {
      setMode('req', '--req');
      const next = argv[i + 1];
      if (!next || next.startsWith('-')) {
        throw new ReaderError(2, 'Missing value for --req. Provide one or more REQ-<AREA>-<NNN> identifiers, or run with --help.');
      }
      const rawParts = next.split(',').map((p) => p.trim());
      if (rawParts.length === 0 || rawParts.some((p) => p.length === 0)) {
        throw new ReaderError(2, 'Invalid --req identifier. Expected REQ-<AREA>-<NNN> format (for example REQ-GOV-064), or run with --help.');
      }
      for (const part of rawParts) {
        const canonical = part.toUpperCase();
        if (!VALID_REQ_ID.test(canonical)) {
          throw new ReaderError(2, 'Invalid --req identifier. Expected REQ-<AREA>-<NNN> format (for example REQ-GOV-064), or run with --help.');
        }
        reqIds.push(canonical);
      }
      i += 1;
    } else if (arg === '--range') {
      setMode('range', '--range');
      const next = argv[i + 1];
      if (next === undefined) throw new ReaderError(2, 'Missing value for --range. Use format <start>:<end>, or run with --help.');
      range = next;
      i += 1;
    } else if (arg.startsWith('--')) {
      const eqIdx = arg.indexOf('=');
      if (eqIdx !== -1) {
        const flagName = arg.slice(2, eqIdx);
        const val = arg.slice(eqIdx + 1);
        if (QUERY_FILTER_SET.has(flagName)) {
          if (val.length === 0) throw new ReaderError(2, `Missing value for --${flagName}. Provide a value or run with --help.`);
          addFilter(flagName as QueryFilterKey, val);
          continue;
        }
      } else {
        const flagName = arg.slice(2);
        if (QUERY_FILTER_SET.has(flagName)) {
          const next = argv[i + 1];
          if (!next || next.startsWith('-')) throw new ReaderError(2, `Missing value for --${flagName}. Provide a value or run with --help.`);
          addFilter(flagName as QueryFilterKey, next);
          i += 1;
          continue;
        }
      }
      throw new ReaderError(2, `Unknown option. Remove the unsupported option or run with --help.\n${usage}`);
    } else if (arg.startsWith('-')) {
      throw new ReaderError(2, `Unknown option. Remove the unsupported option or run with --help.\n${usage}`);
    } else {
      const digits = /^(?:RFC-)?(\d{1,4})$/.exec(arg)?.[1];
      if (!digits) {
        throw new ReaderError(2, 'Invalid RFC number argument. Provide a 1-4 digit RFC number (e.g. 36 or RFC-0036), or run with --help.');
      }
      const padded = digits.padStart(4, '0');
      if (seenRfcs.has(padded)) {
        throw new ReaderError(2, `Duplicate RFC number RFC-${padded}. Pass distinct RFC numbers only once, or run with --help.`);
      }
      seenRfcs.add(padded);
      rfcs.push(padded);
    }
  }

  if (filters.size > 0 && modeState.mode !== 'query') {
    throw new ReaderError(2, 'Query filter flags require --query. Pass --query alongside filter options, or run with --help.');
  }
  if ((modeState.mode === 'list' || modeState.mode === 'query') && rfcs.length > 0) {
    throw new ReaderError(
      2,
      `Mode --${modeState.mode} does not accept positional RFC arguments. Remove RFC numbers or choose another mode, or run with --help.`,
    );
  }
  if ((modeState.mode === 'list' || modeState.mode === 'query') && lines) {
    throw new ReaderError(2, `Flag --lines cannot be combined with --${modeState.mode}. Remove --lines or run with --help.`);
  }
  if (active && modeState.mode !== 'reqs') {
    throw new ReaderError(2, 'Flag --active requires --reqs. Use --reqs --active or remove --active.');
  }
  if (rfcs.length === 0 && modeState.mode !== 'req' && modeState.mode !== 'list' && modeState.mode !== 'query') {
    throw new ReaderError(2, 'Missing RFC number. Provide one or more RFC numbers or use --req <ID>, --list, or --query, or run with --help.');
  }
  return { help: false, root, mode: modeState.mode, rfcs, sections, reqIds, active, range, lines, json, filters };
}

function prefixLines(text: string, startLine: number): string {
  const lines = splitLinesWithOffsets(text);
  return lines.map((l, idx) => `L${startLine + idx}: ${l.text}${l.raw.endsWith('\r\n') ? '\r\n' : l.raw.endsWith('\n') ? '\n' : ''}`).join('');
}

function toJsonTarget(target: RfcTarget): JsonTarget {
  const content = target.source.toString('utf8');
  const lines = splitLinesWithOffsets(content);
  return {
    rfc: target.rfcId,
    file: target.file,
    lineCount: lines.length,
    charCount: content.length,
    supplements: target.supplements.map((s) => ({ kind: s.kind, file: s.file, permanentIds: s.permanentIds })),
  };
}

function buildJsonOutput(targets: readonly RfcTarget[], slices: readonly JsonSlice[]): string {
  return `${JSON.stringify({ schemaVersion: 1, targets: targets.map(toJsonTarget), slices }, null, 2)}\n`;
}

function formatIndexLine(entry: RfcIndexEntry): string {
  const ver = entry.version.startsWith('v') ? entry.version : `v${entry.version}`;
  const targets = entry.target.length > 0 ? entry.target.join(', ') : '-';
  return `RFC-${entry.rfc} | ${entry.status} | ${ver} | ${targets} | ${entry.title}`;
}

function matchesQueryFilters(entry: RfcIndexEntry, filters: ReadonlyMap<QueryFilterKey, string[]>): boolean {
  for (const [key, values] of filters.entries()) {
    let matched = false;
    switch (key) {
      case 'status':
        matched = values.some((v) => entry.status === v);
        break;
      case 'req-area':
        matched = values.some((v) => Object.hasOwn(entry.requirements_by_domain, v));
        break;
      case 'target':
        matched = values.some((v) => entry.target.includes(v));
        break;
      case 'decision':
        matched = values.some((v) => entry.decisions.includes(v) || entry.accepted_by === v);
        break;
      case 'requires':
        matched = values.some((v) => entry.requires.includes(v));
        break;
    }
    if (!matched) return false;
  }
  return true;
}

function renderListOrQuery(parsed: ParsedArgs, rootReal: string): string {
  const entries = loadRfcIndex(rootReal);
  const matched = parsed.mode === 'list' ? entries : entries.filter((entry) => matchesQueryFilters(entry, parsed.filters));
  if (parsed.json) {
    const filtersObj: Record<string, string[]> = {};
    if (parsed.mode === 'query') {
      for (const key of QUERY_FILTER_KEYS) {
        const vals = parsed.filters.get(key);
        if (vals !== undefined && vals.length > 0) filtersObj[key] = vals;
      }
    }
    const payload = {
      count: matched.length,
      filters: filtersObj,
      mode: parsed.mode,
      rfcs: matched,
      schemaVersion: 1,
    };
    return `${JSON.stringify(payload, null, 2)}\n`;
  }
  return matched.length === 0 ? '' : `${matched.map(formatIndexLine).join('\n')}\n`;
}

function renderDefaultOrFullOrHeader(parsed: ParsedArgs, targets: readonly RfcTarget[]): Buffer | string {
  if (!parsed.json && !parsed.lines && targets.length === 1) {
    const target = targets[0];
    if (parsed.mode === 'full') return target.source;
    const offset = summaryOffset(target.source);
    if (offset !== undefined) {
      const header = target.source.subarray(0, offset);
      if (parsed.mode === 'header') return header;
      const compact = compactHeader(header, target.number, target.stem);
      if (compact) return Buffer.concat([Buffer.from(compact), target.source.subarray(offset)]);
    } else if (parsed.mode === 'header') {
      throw new ReaderError(3, `RFC-${target.number} has no safe Summary boundary. Use --full.`);
    }
    process.stderr.write(`RFC-${target.number} has an unfamiliar header. Showing the full file.\n`);
    return target.source;
  }

  const slices: JsonSlice[] = [];
  const textParts: string[] = [];

  for (const target of targets) {
    const content = target.source.toString('utf8');
    const allLines = splitLinesWithOffsets(content);
    if (parsed.mode === 'full') {
      slices.push({
        kind: 'full',
        file: target.file,
        heading: null,
        startLine: 1,
        endLine: allLines.length,
        chars: content.length,
        text: content,
      });
      textParts.push(parsed.lines ? prefixLines(content, 1) : content);
      continue;
    }

    const offset = summaryOffset(target.source);
    if (offset !== undefined) {
      const headerBuf = target.source.subarray(0, offset);
      const headerStr = headerBuf.toString('utf8');
      const headerLineCount = splitLinesWithOffsets(headerStr).length;
      if (parsed.mode === 'header') {
        slices.push({
          kind: 'header',
          file: target.file,
          heading: null,
          startLine: 1,
          endLine: headerLineCount,
          chars: headerStr.length,
          text: headerStr,
        });
        textParts.push(parsed.lines ? prefixLines(headerStr, 1) : headerStr);
        continue;
      }
      const compact = compactHeader(headerBuf, target.number, target.stem);
      if (compact) {
        const bodyStr = target.source.subarray(offset).toString('utf8');
        const combined = compact + bodyStr;
        const summaryStartLine = headerLineCount + 1;
        slices.push({
          kind: 'compact',
          file: target.file,
          heading: 'Summary',
          startLine: summaryStartLine,
          endLine: allLines.length,
          chars: combined.length,
          text: combined,
        });
        textParts.push(parsed.lines ? compact + prefixLines(bodyStr, summaryStartLine) : combined);
        continue;
      }
    } else if (parsed.mode === 'header') {
      throw new ReaderError(3, `RFC-${target.number} has no safe Summary boundary. Use --full.`);
    }

    process.stderr.write(`RFC-${target.number} has an unfamiliar header. Showing the full file.\n`);
    slices.push({
      kind: 'full',
      file: target.file,
      heading: null,
      startLine: 1,
      endLine: allLines.length,
      chars: content.length,
      text: content,
    });
    textParts.push(parsed.lines ? prefixLines(content, 1) : content);
  }

  return parsed.json ? buildJsonOutput(targets, slices) : textParts.join('\n');
}

function renderToc(parsed: ParsedArgs, targets: readonly RfcTarget[]): string {
  const slices: JsonSlice[] = [];
  const blocks: string[] = [];

  for (const target of targets) {
    const content = target.source.toString('utf8');
    const lines = splitLinesWithOffsets(content);
    const headings = parseHeadings(content, lines, target.file).filter((h) => h.level >= 1 && h.level <= 4);
    const out: string[] = [];
    out.push(`${target.rfcId} (${target.file}, ${lines.length} lines, ${content.length} chars)`);
    for (const h of headings) {
      const indent = '  '.repeat(h.level - 1);
      out.push(`${indent}${'#'.repeat(h.level)} ${h.text} (L${h.startLine}, ${h.lineCount} lines, ${h.charCount} chars)`);
    }
    if (target.supplements.length > 0) {
      out.push('Supplements:');
      for (const sup of target.supplements) {
        const ids = sup.permanentIds.length > 0 ? sup.permanentIds.join(', ') : 'none';
        out.push(`  - ${sup.kind}: ${sup.file} (${ids})`);
      }
    }
    const blockText = `${out.join('\n')}\n`;
    blocks.push(blockText);
    slices.push({
      kind: 'toc',
      file: target.file,
      heading: null,
      startLine: 1,
      endLine: lines.length,
      chars: blockText.length,
      text: blockText,
    });
  }

  return parsed.json ? buildJsonOutput(targets, slices) : blocks.join('\n');
}

function renderSections(parsed: ParsedArgs, targets: readonly RfcTarget[]): string {
  const allHeadings: HeadingInfo[] = [];
  for (const target of targets) {
    const content = target.source.toString('utf8');
    const lines = splitLinesWithOffsets(content);
    allHeadings.push(...parseHeadings(content, lines, target.file));
    for (const sup of target.supplements) {
      allHeadings.push(...sup.headings);
    }
  }

  const slices: JsonSlice[] = [];
  const parts: string[] = [];

  for (const query of parsed.sections) {
    const q = query.trim().toLowerCase();
    const matches = allHeadings.filter((h) => h.text.toLowerCase() === q || h.slug === q || (h.permanentId !== null && h.permanentId.toLowerCase() === q));
    if (matches.length === 0) {
      const candidates = allHeadings.map((h) => `  - ${h.file}:L${h.startLine} ${h.text}`);
      throw new ReaderError(3, `Requested section was not found. Candidate headings:\n${candidates.join('\n')}\nChoose a listed heading or run with --toc.`);
    }
    if (matches.length > 1) {
      const candidates = matches.map((h) => `  - ${h.file}:L${h.startLine} ${h.text}`);
      throw new ReaderError(
        3,
        `Requested section is ambiguous (matched ${matches.length} headings):\n${candidates.join('\n')}\nUse a more specific heading, --range, or --toc.`,
      );
    }
    const m = matches[0];
    slices.push({
      kind: 'section',
      file: m.file,
      heading: m.text,
      startLine: m.startLine,
      endLine: m.endLine,
      chars: m.sliceText.length,
      text: m.sliceText,
    });
    parts.push(parsed.lines ? prefixLines(m.sliceText, m.startLine) : m.sliceText);
  }

  return parsed.json ? buildJsonOutput(targets, slices) : parts.join('\n');
}

function renderReqOrReqs(parsed: ParsedArgs, targets: readonly RfcTarget[], rootReal: string): string {
  const allRows: ReqRow[] = [];
  for (const target of targets) {
    const content = target.source.toString('utf8');
    const lines = splitLinesWithOffsets(content);
    allRows.push(...parseReqRows(content, lines, target.number, target.file));
  }

  const slices: JsonSlice[] = [];
  const outLines: string[] = [];

  if (parsed.mode === 'req') {
    const matchedTargets = new Set<string>();
    for (const requestedId of parsed.reqIds) {
      const matches = allRows.filter((r) => r.id.toUpperCase() === requestedId);
      if (matches.length === 0) {
        throw new ReaderError(3, `Requirement ${requestedId} not found. Check the requirement ID or run with --reqs on the target RFC.`);
      }
      for (const row of matches) {
        matchedTargets.add(row.file);
        slices.push({
          kind: 'req',
          file: row.file,
          heading: row.heading,
          startLine: row.line,
          endLine: row.line,
          chars: row.rawRow.length,
          text: row.rawRow,
        });
        outLines.push(`${row.file} | ${row.heading} (L${row.line})`);
        outLines.push(parsed.lines ? `L${row.line}: ${row.rawRow}` : row.rawRow);
      }
    }
    const jsonTargets = parsed.rfcs.length > 0 ? targets : targets.filter((t) => matchedTargets.has(t.file));
    if (parsed.json) {
      const hydrated = jsonTargets.map((t) => (t.supplements.length > 0 ? t : { ...t, supplements: discoverSupplements(rootReal, t.stem) }));
      return buildJsonOutput(hydrated, slices);
    }
    return `${outLines.join('\n')}\n`;
  }

  // --reqs [--active]
  let omitted = 0;
  for (const row of allRows) {
    if (parsed.active && row.superseded) {
      omitted += 1;
      continue;
    }
    slices.push({
      kind: 'reqs',
      file: row.file,
      heading: row.heading,
      startLine: row.line,
      endLine: row.line,
      chars: row.rawRow.length,
      text: row.rawRow,
    });
    outLines.push(`${row.file} | ${row.heading} (L${row.line})`);
    outLines.push(parsed.lines ? `L${row.line}: ${row.rawRow}` : row.rawRow);
  }
  if (parsed.active) {
    outLines.push(`Omitted ${omitted} superseded requirement(s).`);
  }
  return parsed.json ? buildJsonOutput(targets, slices) : `${outLines.join('\n')}\n`;
}

function renderRange(parsed: ParsedArgs, targets: readonly RfcTarget[]): string {
  const rawRange = parsed.range ?? '';
  const match = /^(\d+):(\d+)$/.exec(rawRange);
  if (!match) {
    throw new ReaderError(2, 'Invalid --range format. Use <start>:<end> with positive 1-based integers, or run with --help.');
  }
  const start = Number(match[1]);
  const end = Number(match[2]);
  if (start < 1 || end < start) {
    throw new ReaderError(2, 'Invalid --range bounds. Expected 1 <= start <= end, or run with --help.');
  }

  const slices: JsonSlice[] = [];
  const parts: string[] = [];

  for (const target of targets) {
    const content = target.source.toString('utf8');
    const lines = splitLinesWithOffsets(content);
    if (end > lines.length) {
      throw new ReaderError(3, `Range ${start}:${end} is out of bounds for ${target.file} (${lines.length} lines). Use 1 <= start <= end <= ${lines.length}.`);
    }
    const sliceText = content.slice(lines[start - 1].startOffset, lines[end - 1].endOffset);
    slices.push({
      kind: 'range',
      file: target.file,
      heading: null,
      startLine: start,
      endLine: end,
      chars: sliceText.length,
      text: sliceText,
    });
    parts.push(parsed.lines ? prefixLines(sliceText, start) : sliceText);
  }

  return parsed.json ? buildJsonOutput(targets, slices) : parts.join('\n');
}

function view(argv: string[]): Buffer | string {
  const parsed = parseArgs(argv);
  if (parsed.help) return usage;

  const repoRoot = resolveRoot(parsed.root);
  const rootReal = resolveSafeRoot(repoRoot);

  if (parsed.mode === 'list' || parsed.mode === 'query') {
    return renderListOrQuery(parsed, rootReal);
  }

  const eagerSupplements = parsed.mode === 'toc' || parsed.mode === 'section' || (parsed.json && parsed.mode !== 'req');
  const targets = parsed.rfcs.length > 0 ? parsed.rfcs.map((num) => loadRfc(rootReal, num, eagerSupplements)) : loadAllRfcs(rootReal, eagerSupplements);

  switch (parsed.mode) {
    case 'default':
    case 'header':
    case 'full':
      return renderDefaultOrFullOrHeader(parsed, targets);
    case 'toc':
      return renderToc(parsed, targets);
    case 'section':
      return renderSections(parsed, targets);
    case 'req':
    case 'reqs':
      return renderReqOrReqs(parsed, targets, rootReal);
    case 'range':
      return renderRange(parsed, targets);
  }
}

process.stdout.on('error', (error: NodeJS.ErrnoException) => {
  if (error.code === 'EPIPE' || error.code === 'ENOTCONN') return;
  const suffix = typeof error.code === 'string' ? ` (${error.code})` : '';
  process.stderr.write(`Cannot write RFC output${suffix}. Check the destination.\n`);
  process.exitCode = 3;
});

try {
  process.stdout.write(view(process.argv.slice(2)));
} catch (error) {
  if (error instanceof ReaderError) {
    process.stderr.write(`${sanitizeStderrText(error.message)}\n`);
    process.exitCode = error.exitCode;
  } else {
    const code = (error as NodeJS.ErrnoException)?.code;
    const suffix = typeof code === 'string' ? ` (${code})` : '';
    process.stderr.write(`Cannot read RFC input${suffix}. Check files, permissions, or arguments, or run with --help.\n`);
    process.exitCode = 3;
  }
}
