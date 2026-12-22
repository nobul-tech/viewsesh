// RFC-0036 v1.1 (REQ-RDR-001 to REQ-RDR-012). Only the compact header is regenerated; every other view is a verbatim slice of the source.
import { isUtf8 } from 'node:buffer';
import fs from 'node:fs';
import path from 'node:path';

const SUPPLEMENT_KINDS = ['diagrams', 'examples', 'reference', 'rollout', 'history', 'test-plan'] as const;
type SupplementKind = (typeof SUPPLEMENT_KINDS)[number];
type Mode = 'default' | 'header' | 'full' | 'toc' | 'section' | 'req' | 'reqs' | 'range';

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
};

const PERMANENT_ID_RE = /^((?:FIG|EX|REF|TP)-\d{4}-\d{2})\b/;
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
  --json               Emit deterministic UTF-8 JSON (schemaVersion: 1).
  --root <dir>         Resolve rfcs/ and docs/engineering/rfcs/ under <dir>.
  --help               Show this help.
`;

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

function parseHeadings(content: string, lines: readonly LineInfo[], file: string): HeadingInfo[] {
  const rawHeadings: Array<{ level: number; text: string; lineIndex: number }> = [];
  let fence: [string, number] | null = null;
  for (let i = 0; i < lines.length; i += 1) {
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

function parseReqRows(lines: readonly LineInfo[], rfcNumber: string, file: string): ReqRow[] {
  const rows: ReqRow[] = [];
  let fence: [string, number] | null = null;
  let currentHeading = `RFC-${rfcNumber}`;
  for (let i = 0; i < lines.length; i += 1) {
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

function compactHeader(header: Buffer, number: string, stem: string): string | undefined {
  if (!isUtf8(header)) return;
  const text = header.toString();
  const newline = text.includes('\r\n') ? '\r\n' : '\n';
  if (/[\r\n]/.test(text.replaceAll(newline, ''))) return;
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

  // RFC-0001 and RFC-0002 introduce the list with a wrapped parenthetical.
  if (introduction !== 'Versions:' && !/^Versions \([^()]+\):?$/.test(introduction)) return;
  const version = /^- (v\d+\.\d+)(?= |:|$)/;
  const entries = history.join(newline + newline).split(newline);
  const bullets: string[][] = [];
  for (const line of entries) {
    if (line === '') continue;
    if (line.startsWith('  ')) {
      if (bullets.length === 0) return;
      bullets[bullets.length - 1].push(line);
    } else {
      bullets.push([line]);
    }
  }
  if (bullets.length === 0) return;

  const historyHrefRe = new RegExp(`\\]\\(\\.\\.\\/docs\\/engineering\\/rfcs\\/${escapeRegExp(stem)}-history\\.md(?:#[^)\\s]+)?\\)`);
  for (let i = 0; i < bullets.length; i += 1) {
    const first = bullets[i][0];
    if (ARCHIVE_POINTER_PREFIX.test(first)) {
      // Must be a single trailing archive pointer after at least one version bullet.
      if (i === 0 || i !== bullets.length - 1) return;
      const joined = bullets[i].map((l) => l.trim()).join(' ');
      if (!historyHrefRe.test(joined)) return;
    } else if (!version.test(first)) {
      return;
    }
  }

  const latest = version.exec(bullets[0][0])?.[1];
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

function resolveRoot(explicitRoot: string | undefined): string {
  if (explicitRoot !== undefined) return path.resolve(explicitRoot);
  const cwd = process.cwd();
  const cwdRfcs = path.join(cwd, 'rfcs');
  try {
    if (fs.statSync(cwdRfcs).isDirectory()) return cwd;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'EACCES' || code === 'EPERM' || code === 'ERR_ACCESS_DENIED') {
      throw new Error(`Cannot read rfcs/ in ${cwd}. Check directory permissions or pass --root <dir>. ${error}`);
    }
  }
  return path.resolve(import.meta.dirname, '..', '..', '..');
}

function discoverSupplements(repoRoot: string, stem: string): SupplementDoc[] {
  const dir = path.join(repoRoot, 'docs', 'engineering', 'rfcs');
  const supplements: SupplementDoc[] = [];
  for (const kind of SUPPLEMENT_KINDS) {
    const filename = `${stem}-${kind}.md`;
    const abs = path.join(dir, filename);
    let stat: fs.Stats;
    try {
      stat = fs.statSync(abs);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException)?.code;
      if (code === 'ENOENT' || code === 'ENOTDIR') continue;
      throw new Error(`Cannot read companion supplement docs/engineering/rfcs/${filename}. Check file permissions. ${error}`);
    }
    if (!stat.isFile()) continue;
    const content = fs.readFileSync(abs, 'utf8');
    const rel = `docs/engineering/rfcs/${filename}`;
    const lines = splitLinesWithOffsets(content);
    const headings = parseHeadings(content, lines, rel);
    const permanentIds = headings.map((h) => h.permanentId).filter((id): id is string => id !== null);
    supplements.push({ kind, file: rel, content, lines, headings, permanentIds });
  }
  return supplements;
}

function loadRfc(repoRoot: string, number: string): RfcTarget {
  const rfcsDir = path.join(repoRoot, 'rfcs');
  let matches: fs.Dirent[];
  try {
    matches = fs
      .readdirSync(rfcsDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.startsWith(`${number}-`) && entry.name.endsWith('.md'));
  } catch (error) {
    throw new Error(`Cannot read RFC-${number}. Check rfcs/ and file permissions. ${error}`);
  }
  if (matches.length !== 1) {
    throw new Error(`Cannot read RFC-${number}. Found ${matches.length} files. Ensure exactly one rfcs/${number}-*.md exists.`);
  }
  const filename = matches[0].name;
  const stem = filename.slice(0, -3);
  let source: Buffer;
  try {
    source = fs.readFileSync(path.join(rfcsDir, filename));
  } catch (error) {
    throw new Error(`Cannot read RFC-${number}. Check rfcs/${filename} and file permissions. ${error}`);
  }
  return {
    number,
    rfcId: `RFC-${number}`,
    stem,
    file: `rfcs/${filename}`,
    source,
    supplements: discoverSupplements(repoRoot, stem),
  };
}

function loadAllRfcs(repoRoot: string): RfcTarget[] {
  const rfcsDir = path.join(repoRoot, 'rfcs');
  let names: string[];
  try {
    names = fs
      .readdirSync(rfcsDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && /^\d{4}-.*\.md$/.test(entry.name))
      .map((entry) => entry.name)
      .sort();
  } catch (error) {
    throw new Error(`Cannot read rfcs/ under ${repoRoot}. Check directory permissions or pass --root <dir>. ${error}`);
  }
  return names.map((filename) => {
    const number = filename.slice(0, 4);
    const stem = filename.slice(0, -3);
    const source = fs.readFileSync(path.join(rfcsDir, filename));
    return {
      number,
      rfcId: `RFC-${number}`,
      stem,
      file: `rfcs/${filename}`,
      source,
      supplements: discoverSupplements(repoRoot, stem),
    };
  });
}

function parseArgs(argv: string[]): ParsedArgs {
  if (argv.length === 1 && argv[0] === '--help') {
    return { help: true, mode: 'default', rfcs: [], sections: [], reqIds: [], active: false, lines: false, json: false };
  }
  let root: string | undefined;
  const modeState: { mode: Mode; flag?: string } = { mode: 'default' };
  const rfcs: string[] = [];
  const seenRfcs = new Set<string>();
  const sections: string[] = [];
  const reqIds: string[] = [];
  let active = false;
  let range: string | undefined;
  let lines = false;
  let json = false;

  const setMode = (nextMode: Mode, flag: string): void => {
    if (modeState.mode !== 'default' && modeState.mode !== nextMode) {
      throw new Error(`Conflicting mode flags (${modeState.flag} and ${flag}). Choose only one mode, or run with --help.`);
    }
    if (modeState.mode === nextMode && nextMode !== 'section' && nextMode !== 'req') {
      throw new Error(`Duplicate flag ${flag}. Pass ${flag} at most once, or run with --help.`);
    }
    modeState.mode = nextMode;
    modeState.flag = flag;
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help') {
      throw new Error(`Invalid arguments: --help cannot be combined with other options.\n${usage}`);
    }
    if (arg === '--header') {
      setMode('header', '--header');
    } else if (arg === '--full') {
      setMode('full', '--full');
    } else if (arg === '--toc') {
      setMode('toc', '--toc');
    } else if (arg === '--reqs') {
      setMode('reqs', '--reqs');
    } else if (arg === '--active') {
      if (active) throw new Error(`Duplicate flag --active. Pass --active at most once, or run with --help.`);
      active = true;
    } else if (arg === '--lines') {
      if (lines) throw new Error(`Duplicate flag --lines. Pass --lines at most once, or run with --help.`);
      lines = true;
    } else if (arg === '--json') {
      if (json) throw new Error(`Duplicate flag --json. Pass --json at most once, or run with --help.`);
      json = true;
    } else if (arg === '--root') {
      if (root !== undefined) throw new Error(`Duplicate flag --root. Pass --root at most once, or run with --help.`);
      const next = argv[i + 1];
      if (!next || next.startsWith('-')) throw new Error(`Missing value for --root. Provide a directory path, or run with --help.`);
      root = next;
      i += 1;
    } else if (arg === '--section') {
      setMode('section', '--section');
      const next = argv[i + 1];
      if (!next || next.startsWith('-')) throw new Error(`Missing value for --section. Provide a heading text, slug or ID, or run with --help.`);
      sections.push(next);
      i += 1;
    } else if (arg === '--req') {
      setMode('req', '--req');
      const next = argv[i + 1];
      if (!next || next.startsWith('-')) throw new Error(`Missing value for --req. Provide one or more REQ-IDs, or run with --help.`);
      const parts = next
        .split(',')
        .map((p) => p.trim())
        .filter((p) => p.length > 0);
      if (parts.length === 0) throw new Error(`Invalid empty --req value. Provide one or more REQ-IDs, or run with --help.`);
      reqIds.push(...parts);
      i += 1;
    } else if (arg === '--range') {
      setMode('range', '--range');
      const next = argv[i + 1];
      if (next === undefined) throw new Error(`Missing value for --range. Use format <start>:<end>, or run with --help.`);
      range = next;
      i += 1;
    } else if (arg.startsWith('-')) {
      throw new Error(`Unknown option ${arg}. Remove ${arg} or run with --help.\n${usage}`);
    } else {
      const digits = /^(?:RFC-)?(\d{1,4})$/.exec(arg)?.[1];
      if (!digits) {
        throw new Error(`Invalid RFC number "${arg}". Provide a 1-4 digit RFC number (e.g. 36 or RFC-0036), or run with --help.`);
      }
      const padded = digits.padStart(4, '0');
      if (seenRfcs.has(padded)) {
        throw new Error(`Duplicate RFC number RFC-${padded}. Pass distinct RFC numbers only once, or run with --help.`);
      }
      seenRfcs.add(padded);
      rfcs.push(padded);
    }
  }

  if (active && modeState.mode !== 'reqs') {
    throw new Error(`Flag --active requires --reqs. Use --reqs --active or remove --active.`);
  }
  if (rfcs.length === 0 && modeState.mode !== 'req') {
    throw new Error(`Missing RFC number. Provide one or more RFC numbers or use --req <ID>, or run with --help.`);
  }
  return { help: false, root, mode: modeState.mode, rfcs, sections, reqIds, active, range, lines, json };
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
      throw new Error(`RFC-${target.number} has no safe Summary boundary. Use --full.`);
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
      throw new Error(`RFC-${target.number} has no safe Summary boundary. Use --full.`);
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
      throw new Error(`Section "${query}" not found. Candidate headings:\n${candidates.join('\n')}\nChoose a listed heading or run with --toc.`);
    }
    if (matches.length > 1) {
      const candidates = matches.map((h) => `  - ${h.file}:L${h.startLine} ${h.text}`);
      throw new Error(
        `Section "${query}" is ambiguous (matched ${matches.length} headings):\n${candidates.join('\n')}\nUse a more specific heading, --range, or --toc.`,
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

function renderReqOrReqs(parsed: ParsedArgs, targets: readonly RfcTarget[]): string {
  const allRows: ReqRow[] = [];
  for (const target of targets) {
    const content = target.source.toString('utf8');
    const lines = splitLinesWithOffsets(content);
    allRows.push(...parseReqRows(lines, target.number, target.file));
  }

  const slices: JsonSlice[] = [];
  const outLines: string[] = [];

  if (parsed.mode === 'req') {
    const matchedTargets = new Set<string>();
    for (const requestedId of parsed.reqIds) {
      const matches = allRows.filter((r) => r.id.toUpperCase() === requestedId.toUpperCase());
      if (matches.length === 0) {
        throw new Error(`Requirement ${requestedId} not found. Check the requirement ID or run with --reqs on the target RFC.`);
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
    return parsed.json ? buildJsonOutput(jsonTargets, slices) : `${outLines.join('\n')}\n`;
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
    throw new Error(`Invalid --range "${rawRange}". Use format <start>:<end> with positive 1-based integers.`);
  }
  const start = Number(match[1]);
  const end = Number(match[2]);
  if (start < 1 || end < start) {
    throw new Error(`Invalid --range "${rawRange}". Expected 1 <= start <= end.`);
  }

  const slices: JsonSlice[] = [];
  const parts: string[] = [];

  for (const target of targets) {
    const content = target.source.toString('utf8');
    const lines = splitLinesWithOffsets(content);
    if (end > lines.length) {
      throw new Error(`Range "${rawRange}" is out of bounds for ${target.file} (${lines.length} lines). Use 1 <= start <= end <= ${lines.length}.`);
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
  const targets = parsed.rfcs.length > 0 ? parsed.rfcs.map((num) => loadRfc(repoRoot, num)) : loadAllRfcs(repoRoot);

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
      return renderReqOrReqs(parsed, targets);
    case 'range':
      return renderRange(parsed, targets);
  }
}

process.stdout.on('error', (error: NodeJS.ErrnoException) => {
  if (error.code === 'EPIPE' || error.code === 'ENOTCONN') return;
  process.stderr.write(`Cannot write RFC output. Check the destination. ${error}\n`);
  process.exitCode = 1;
});

try {
  process.stdout.write(view(process.argv.slice(2)));
} catch (error) {
  process.stderr.write(`${error}\n`);
  process.exitCode = 1;
}
