// Automated docs/progress.md archive rotation (`npm run progress:rotate`,
// RFC-0015 REQ-PRC-104; D8326-006 amended 2026-12-21: keep latest 3 entries
// only, no minAgeDays constraint). Zero third-party dependencies.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMacosMetadata } from './macos-metadata.ts';
import { abs, trackedFiles } from './repo.ts';

export type CliIo = {
  stdout?: (text: string) => void;
  stderr?: (text: string) => void;
};

export type RotationPlan = {
  changed: boolean;
  rotatedCount: number;
  keptCount: number;
  pinnedCount: number;
  periods: string[];
  warnings: string[];
  files: Record<string, string>;
  progressContent: string;
  shards: Record<string, string>;
};

export type RotationCheckFinding = {
  message: string;
  reason: string;
  path: string;
};

export type RotationCheckResult = {
  ok: boolean;
  findings: RotationCheckFinding[];
};

type ProgressEntry = {
  heading: string;
  raw: string;
  date?: string;
  period?: string;
  session?: string;
  slugs: string[];
};

type ParsedProgress = {
  header: string;
  entries: ProgressEntry[];
  archiveSection: string;
};

const PROGRESS_FILE = 'docs/progress.md';
const HISTORY_DIR = 'docs/progress-history';
const DEFAULT_KEEP_ENTRIES = 3;
const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');

const IGNORED_WALK_DIRS: ReadonlySet<string> = new Set([
  '.git',
  'node_modules',
  '.scratch',
  '.aitools',
  'harvesting',
  'corpus',
  '.corpus-out',
  '.viewsesh',
  '.viewsesh-dev',
  '.tools',
]);

const USAGE =
  'Usage: node tools/repo-check/src/progress-rotate.ts [--check | --dry-run | --write] [--strict] [--root <dir>] [--keep-entries <n>] [--help]\n' +
  '  Rotates older entries from docs/progress.md into docs/progress-history/YYYY-MM.md (RFC-0015 REQ-PRC-104, D8326-006).\n' +
  '  --check             Verify archive table integrity, shard links, and the 3-entry inline limit (default mode).\n' +
  '  --strict            Deprecated alias for --check (default --check enforces the inline limit).\n' +
  '  --dry-run           Plan rotation without modifying files.\n' +
  '  --write             Apply rotation and update docs/progress.md and monthly shards.\n' +
  '  --root <dir>        Repository root directory.\n' +
  '  --keep-entries <n>  Number of newest entries to keep inline (default: 3; Entry 0 is always kept).\n' +
  '  --help              Show help.\n';

/** Normalizes a Markdown heading to a GitHub anchor slug. */
export function githubSlug(heading: string): string {
  return heading
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/ /g, '-');
}

function isRelativeLinkTarget(target: string): boolean {
  if (target === '') return false;
  if (target.startsWith('#') || target.startsWith('/')) return false;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(target)) return false;
  return true;
}

function rebaseTarget(target: string, prefix: string): string {
  const cleaned = target.startsWith('./') ? target.slice(2) : target;
  return `${prefix}${cleaned}`;
}

function findClosingBackticks(line: string, openStart: number): number {
  let tickEnd = openStart;
  while (tickEnd < line.length && line[tickEnd] === '`') tickEnd += 1;
  const tickLen = tickEnd - openStart;
  let pos = tickEnd;
  while (pos < line.length) {
    if (line[pos] === '`') {
      let runEnd = pos;
      while (runEnd < line.length && line[runEnd] === '`') runEnd += 1;
      if (runEnd - pos === tickLen) return runEnd;
      pos = runEnd;
    } else {
      pos += 1;
    }
  }
  return -1;
}

function rebaseOutsideInlineCode(line: string, prefix: string, links: string[]): { text: string; count: number } {
  let out = '';
  let count = 0;
  let i = 0;

  while (i < line.length) {
    if (line[i] === '`') {
      const closeEnd = findClosingBackticks(line, i);
      if (closeEnd !== -1) {
        out += line.slice(i, closeEnd);
        i = closeEnd;
        continue;
      }
      let tickEnd = i;
      while (tickEnd < line.length && line[tickEnd] === '`') tickEnd += 1;
      out += line.slice(i, tickEnd);
      i = tickEnd;
      continue;
    }

    if (line[i] === '[') {
      let j = i + 1;
      let depth = 1;
      while (j < line.length && depth > 0) {
        if (line[j] === '\\' && j + 1 < line.length) {
          j += 2;
          continue;
        }
        if (line[j] === '`') {
          const closeEnd = findClosingBackticks(line, j);
          if (closeEnd !== -1) {
            j = closeEnd;
            continue;
          }
        }
        if (line[j] === '[') {
          depth += 1;
        } else if (line[j] === ']') {
          depth -= 1;
          if (depth === 0) break;
        }
        j += 1;
      }
      if (depth === 0 && line[j + 1] === '(') {
        const rest = line.slice(j + 2);
        const destMatch = /^([^)\s]+)([^)\n]*)\)/.exec(rest);
        if (destMatch !== null) {
          const target = destMatch[1];
          const suffix = destMatch[2];
          const open = line.slice(i, j + 2);
          if (isRelativeLinkTarget(target)) {
            const rebased = rebaseTarget(target, prefix);
            links.push(rebased);
            count += 1;
            out += `${open}${rebased}${suffix})`;
          } else {
            out += `${open}${target}${suffix})`;
          }
          i = j + 2 + destMatch[0].length;
          continue;
        }
      }
    }

    out += line[i];
    i += 1;
  }

  return { text: out, count };
}

/**
 * Rebases relative Markdown links by prepending `prefix` (default `../`),
 * preserving external URLs, anchors, absolute paths, inline code spans, and
 * fenced code blocks.
 */
export function rebaseMarkdownLinks(markdown: string, prefix = '../'): { text: string; rebasedCount: number; links: string[] } {
  const normalized = markdown.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const out: string[] = [];
  const links: string[] = [];
  let rebasedCount = 0;
  let fenceChar: '`' | '~' | undefined;
  let fenceLen = 0;

  for (const line of lines) {
    if (fenceChar === undefined) {
      const openFence = /^ {0,3}(`{3,}|~{3,})/.exec(line);
      if (openFence !== null) {
        fenceChar = openFence[1][0] as '`' | '~';
        fenceLen = openFence[1].length;
        out.push(line);
        continue;
      }
      const res = rebaseOutsideInlineCode(line, prefix, links);
      rebasedCount += res.count;
      out.push(res.text);
    } else {
      const closeFence = new RegExp(`^ {0,3}${fenceChar}{${fenceLen},}\\s*$`);
      if (closeFence.test(line)) {
        fenceChar = undefined;
        fenceLen = 0;
      }
      out.push(line);
    }
  }

  return { text: out.join('\n'), rebasedCount, links };
}

function extractEntrySlugs(raw: string): string[] {
  const slugs: string[] = [];
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  let fenceChar: '`' | '~' | undefined;
  let fenceLen = 0;
  for (const line of lines) {
    if (fenceChar === undefined) {
      const openFence = /^ {0,3}(`{3,}|~{3,})/.exec(line);
      if (openFence !== null) {
        fenceChar = openFence[1][0] as '`' | '~';
        fenceLen = openFence[1].length;
        continue;
      }
      const heading = /^#{1,6}\s+(.+?)\s*$/.exec(line);
      if (heading !== null) slugs.push(githubSlug(heading[1]));
    } else {
      const closeFence = new RegExp(`^ {0,3}${fenceChar}{${fenceLen},}\\s*$`);
      if (closeFence.test(line)) {
        fenceChar = undefined;
        fenceLen = 0;
      }
    }
  }
  return slugs;
}

function parseEntry(rawBlock: string): ProgressEntry {
  const raw = rawBlock.trim();
  const firstLine = raw.split('\n', 1)[0] ?? '';
  const heading = firstLine.replace(/^##\s+/, '').trim();
  const dateMatch = /^(\d{4}-\d{2}-\d{2})\b/.exec(heading);
  const date = dateMatch?.[1];
  const period = date?.slice(0, 7);
  const sessionMatch = /\bsession\s+([A-Za-z0-9_-]+)/i.exec(heading);
  const session = sessionMatch?.[1];
  return {
    heading,
    raw,
    date,
    period,
    session,
    slugs: extractEntrySlugs(raw),
  };
}

function parseProgressDocument(text: string): ParsedProgress {
  const normalized = text.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const sectionStarts: number[] = [];
  let fenceChar: '`' | '~' | undefined;
  let fenceLen = 0;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (fenceChar === undefined) {
      const openFence = /^ {0,3}(`{3,}|~{3,})/.exec(line);
      if (openFence !== null) {
        fenceChar = openFence[1][0] as '`' | '~';
        fenceLen = openFence[1].length;
        continue;
      }
      if (line.startsWith('## ')) sectionStarts.push(i);
    } else {
      const closeFence = new RegExp(`^ {0,3}${fenceChar}{${fenceLen},}\\s*$`);
      if (closeFence.test(line)) {
        fenceChar = undefined;
        fenceLen = 0;
      }
    }
  }

  if (sectionStarts.length === 0) {
    return { header: normalized.trimEnd(), entries: [], archiveSection: '' };
  }

  const header = lines.slice(0, sectionStarts[0]).join('\n').trimEnd();
  const entries: ProgressEntry[] = [];
  let archiveSection = '';

  for (let idx = 0; idx < sectionStarts.length; idx += 1) {
    const start = sectionStarts[idx];
    const end = idx + 1 < sectionStarts.length ? sectionStarts[idx + 1] : lines.length;
    const block = lines.slice(start, end).join('\n').trim();
    if (/^##\s+Archive\b/.test(lines[start])) {
      archiveSection = block;
    } else {
      entries.push(parseEntry(block));
    }
  }

  return { header, entries, archiveSection };
}

type ScanError = {
  path: string;
  message: string;
};

function walkMarkdownFallback(root: string, scanErrors: ScanError[]): string[] {
  const results: string[] = [];
  const visit = (absDir: string, relPrefix: string): void => {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(absDir, { withFileTypes: true });
    } catch (err) {
      if ((err as { code?: unknown }).code === 'ENOENT') return;
      const display = relPrefix === '' ? '.' : relPrefix;
      const detail = err instanceof Error ? err.message : String(err);
      scanErrors.push({
        path: display,
        message: `Unable to scan directory "${display}" for inbound progress.md anchors: ${detail}. Action: Check permissions on ${display} and re-run npm run progress:rotate.`,
      });
      return;
    }
    entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const entry of entries) {
      if (isMacosMetadata(entry.name)) continue;
      if (entry.isDirectory()) {
        if (IGNORED_WALK_DIRS.has(entry.name)) continue;
        const nextRel = relPrefix === '' ? entry.name : `${relPrefix}/${entry.name}`;
        visit(path.join(absDir, entry.name), nextRel);
      } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
        const rel = relPrefix === '' ? entry.name : `${relPrefix}/${entry.name}`;
        results.push(rel);
      }
    }
  };
  visit(root, '');
  return results;
}

function listMarkdownFiles(root: string, scanErrors: ScanError[]): string[] {
  try {
    return trackedFiles(root)
      .filter((rel) => rel.toLowerCase().endsWith('.md') && !isMacosMetadata(rel))
      .sort();
  } catch {
    return walkMarkdownFallback(root, scanErrors);
  }
}

function collectInboundProgressAnchors(root: string): { refs: Map<string, string[]>; scanErrors: ScanError[] } {
  const refs = new Map<string, Set<string>>();
  const scanErrors: ScanError[] = [];
  for (const rel of listMarkdownFiles(root, scanErrors)) {
    if (rel === PROGRESS_FILE || rel.startsWith(`${HISTORY_DIR}/`)) continue;
    let content: string;
    try {
      content = fs.readFileSync(abs(root, rel), 'utf8');
    } catch (err) {
      if ((err as { code?: unknown }).code === 'ENOENT') continue;
      const detail = err instanceof Error ? err.message : String(err);
      scanErrors.push({
        path: rel,
        message: `Unable to read "${rel}" while scanning inbound progress.md anchors: ${detail}. Action: Check permissions on ${rel} and re-run npm run progress:rotate.`,
      });
      continue;
    }
    for (const m of content.matchAll(/\bprogress\.md#([A-Za-z0-9_-]+)/g)) {
      const slug = m[1].toLowerCase();
      let set = refs.get(slug);
      if (set === undefined) {
        set = new Set<string>();
        refs.set(slug, set);
      }
      set.add(rel);
    }
  }
  const out = new Map<string, string[]>();
  for (const [slug, files] of refs.entries()) out.set(slug, [...files].sort());
  return { refs: out, scanErrors };
}

function scanHistoryDir(root: string): { shards: string[]; unexpected: string[] } {
  const dir = abs(root, HISTORY_DIR);
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch (err) {
    if ((err as { code?: unknown }).code === 'ENOENT') return { shards: [], unexpected: [] };
    throw err;
  }
  const shards: string[] = [];
  const unexpected: string[] = [];
  for (const e of entries) {
    if (isMacosMetadata(e.name)) continue;
    if (e.isFile() && /^\d{4}-\d{2}\.md$/.test(e.name)) {
      shards.push(e.name);
    } else {
      unexpected.push(e.name);
    }
  }
  shards.sort().reverse();
  unexpected.sort();
  return { shards, unexpected };
}

function resolveKeepEntries(raw?: number): number {
  const keepEntries = raw ?? DEFAULT_KEEP_ENTRIES;
  if (!Number.isInteger(keepEntries) || keepEntries < 1) {
    throw new RangeError(`keepEntries must be an integer >= 1 (received ${String(keepEntries)}). Action: Pass --keep-entries <n> with a positive integer.`);
  }
  return keepEntries;
}

function compareEntriesDesc(a: ProgressEntry, b: ProgressEntry): number {
  const da = a.date ?? '';
  const db = b.date ?? '';
  if (da !== db) return db.localeCompare(da);
  return 0;
}

function formatShard(period: string, entries: ProgressEntry[]): string {
  const sorted = [...entries].sort(compareEntriesDesc);
  const body = sorted.map((e) => e.raw.trim()).join('\n\n');
  return `# Progress archive — ${period}\n\n${body}\n`;
}

function buildArchiveSection(shardsByPeriod: Map<string, ProgressEntry[]>): string {
  if (shardsByPeriod.size === 0) return '';
  const periods = [...shardsByPeriod.keys()].sort().reverse();
  const lines = ['## Archive', '', '| Period | File | Entries | Date range | Sessions |', '| --- | --- | --- | --- | --- |'];
  for (const period of periods) {
    const entries = [...(shardsByPeriod.get(period) ?? [])].sort(compareEntriesDesc);
    const dates = entries.map((e) => e.date).filter((d): d is string => d !== undefined);
    const minDate = dates.length > 0 ? dates[dates.length - 1] : period;
    const maxDate = dates.length > 0 ? dates[0] : period;
    const dateRange = minDate === maxDate ? minDate : `${minDate} to ${maxDate}`;
    const sessions = [...new Set(entries.map((e) => e.session).filter((s): s is string => s !== undefined))];
    const sessionCell = sessions.length > 0 ? sessions.map((s) => `\`${s}\``).join(', ') : '—';
    lines.push(`| ${period} | [${period}.md](progress-history/${period}.md) | ${entries.length} | ${dateRange} | ${sessionCell} |`);
  }
  return lines.join('\n');
}

function formatProgressDocument(header: string, entries: ProgressEntry[], archiveSection: string): string {
  const parts: string[] = [];
  if (header !== '') parts.push(header);
  for (const entry of entries) parts.push(entry.raw.trim());
  if (archiveSection !== '') parts.push(archiveSection.trim());
  return `${parts.join('\n\n')}\n`;
}

/**
 * Computes the progress-rotation plan without writing to disk.
 * Keeps the latest `keepEntries` (default 3; Entry 0 always kept) plus any
 * entry protected by an inbound `progress.md#<slug>` reference.
 */
export function planProgressRotation(root: string, opts?: { keepEntries?: number }): RotationPlan {
  const keepEntries = resolveKeepEntries(opts?.keepEntries);
  const progressAbs = abs(root, PROGRESS_FILE);
  const originalProgress = fs.readFileSync(progressAbs, 'utf8');
  const parsed = parseProgressDocument(originalProgress);
  const { refs: inboundAnchors, scanErrors } = collectInboundProgressAnchors(root);

  const kept: ProgressEntry[] = [];
  const rotated: ProgressEntry[] = [];
  const warnings: string[] = scanErrors.map((e) => e.message);
  let pinnedCount = 0;

  for (let i = 0; i < parsed.entries.length; i += 1) {
    const entry = parsed.entries[i];
    if (entry.period === undefined) {
      kept.push(entry);
      warnings.push(
        `Undated entry "${entry.heading}" in ${PROGRESS_FILE}: missing leading YYYY-MM-DD date. Action: Prefix the heading with YYYY-MM-DD so progress:rotate can assign a monthly shard.`,
      );
      continue;
    }
    if (i === 0 || i < keepEntries) {
      kept.push(entry);
      continue;
    }
    const matchedAnchors: Array<{ slug: string; files: string[] }> = [];
    for (const slug of entry.slugs) {
      const files = inboundAnchors.get(slug);
      if (files !== undefined && files.length > 0) matchedAnchors.push({ slug, files });
    }
    if (matchedAnchors.length > 0) {
      kept.push(entry);
      pinnedCount += 1;
      for (const { slug, files } of matchedAnchors) {
        warnings.push(`Pinned entry "${entry.heading}" in ${PROGRESS_FILE}: inbound anchor #${slug} referenced by ${files.join(', ')}.`);
      }
      continue;
    }
    rotated.push(entry);
  }

  const shardsByPeriod = new Map<string, ProgressEntry[]>();
  const existingShardContent = new Map<string, string>();
  const historyScan = scanHistoryDir(root);
  for (const name of historyScan.unexpected) {
    warnings.push(
      `Unexpected entry "${HISTORY_DIR}/${name}": filename does not match YYYY-MM.md. Action: Rename to YYYY-MM.md or move out of docs/progress-history/.`,
    );
  }
  for (const fileName of historyScan.shards) {
    const period = fileName.slice(0, 7);
    const rel = `${HISTORY_DIR}/${fileName}`;
    const raw = fs.readFileSync(abs(root, rel), 'utf8');
    existingShardContent.set(rel, raw);
    const shardParsed = parseProgressDocument(raw);
    shardsByPeriod.set(period, shardParsed.entries);
  }

  const touchedPeriods = new Set<string>();
  for (const entry of rotated) {
    const period = entry.period as string;
    touchedPeriods.add(period);
    const rebased = rebaseMarkdownLinks(entry.raw, '../').text;
    const rebasedEntry = parseEntry(rebased);
    const list = shardsByPeriod.get(period) ?? [];
    if (!list.some((existing) => existing.heading === rebasedEntry.heading)) {
      list.push(rebasedEntry);
    }
    shardsByPeriod.set(period, list);
  }

  const files: Record<string, string> = {};
  const shards: Record<string, string> = {};
  for (const period of [...touchedPeriods].sort().reverse()) {
    const rel = `${HISTORY_DIR}/${period}.md`;
    const nextContent = formatShard(period, shardsByPeriod.get(period) ?? []);
    shards[rel] = nextContent;
    if (existingShardContent.get(rel) !== nextContent) {
      files[rel] = nextContent;
    }
  }

  const archiveSection = buildArchiveSection(shardsByPeriod);
  const progressContent = formatProgressDocument(parsed.header, kept, archiveSection);
  const normalizedOriginal = originalProgress.replace(/\r\n/g, '\n');
  if (progressContent !== normalizedOriginal) {
    files[PROGRESS_FILE] = progressContent;
  }

  const periods = [...touchedPeriods].sort().reverse();
  return {
    changed: Object.keys(files).length > 0,
    rotatedCount: rotated.length,
    keptCount: kept.length,
    pinnedCount,
    periods,
    warnings,
    files,
    progressContent,
    shards,
  };
}

/** Applies progress rotation to disk and returns the plan. */
export function applyProgressRotation(root: string, opts?: { keepEntries?: number }): RotationPlan {
  const plan = planProgressRotation(root, opts);
  for (const [rel, content] of Object.entries(plan.files)) {
    const dest = abs(root, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, content, 'utf8');
  }
  return plan;
}

/**
 * Checks docs/progress.md archive table integrity, shard links, shard naming,
 * entry dates, and the inline entry limit (D8326-006).
 */
export function checkProgressArchive(root: string, opts?: { keepEntries?: number; strict?: boolean }): RotationCheckResult {
  const keepEntries = resolveKeepEntries(opts?.keepEntries);
  const findings: RotationCheckFinding[] = [];
  const progressAbs = abs(root, PROGRESS_FILE);
  if (!fs.existsSync(progressAbs)) {
    findings.push({
      path: PROGRESS_FILE,
      reason: 'missing-progress-file',
      message: `${PROGRESS_FILE} does not exist. Action: Restore docs/progress.md or pass --root <repo-root>.`,
    });
    return { ok: false, findings };
  }

  const raw = fs.readFileSync(progressAbs, 'utf8');
  const parsed = parseProgressDocument(raw);
  const { shards: existingShards, unexpected } = scanHistoryDir(root);
  const archiveLinks = new Set<string>();

  for (const entry of parsed.entries) {
    if (entry.period === undefined) {
      findings.push({
        path: PROGRESS_FILE,
        reason: 'undated-entry',
        message: `Undated entry "${entry.heading}" in ${PROGRESS_FILE}: missing leading YYYY-MM-DD date. Action: Prefix the heading with YYYY-MM-DD so progress:rotate can assign a monthly shard.`,
      });
    }
  }

  for (const name of unexpected) {
    findings.push({
      path: `${HISTORY_DIR}/${name}`,
      reason: 'unexpected-history-file',
      message: `Unexpected entry "${HISTORY_DIR}/${name}": filename does not match YYYY-MM.md. Action: Rename to YYYY-MM.md or move out of docs/progress-history/.`,
    });
  }

  if (parsed.archiveSection !== '') {
    for (const m of parsed.archiveSection.matchAll(/\]\((progress-history\/[^)\s]+)\)/g)) {
      const target = m[1];
      archiveLinks.add(target);
      const shardAbs = abs(root, `docs/${target}`);
      if (!fs.existsSync(shardAbs)) {
        findings.push({
          path: PROGRESS_FILE,
          reason: 'broken-shard-link',
          message: `## Archive links to missing shard docs/${target}. Action: Run npm run progress:rotate -- --write to regenerate the archive index.`,
        });
      }
    }
  } else if (existingShards.length > 0) {
    findings.push({
      path: PROGRESS_FILE,
      reason: 'missing-archive-section',
      message: `${PROGRESS_FILE} is missing a trailing ## Archive table while ${existingShards.length} shard(s) exist in ${HISTORY_DIR}/. Action: Run npm run progress:rotate -- --write.`,
    });
  }

  for (const fileName of existingShards) {
    const expectedLink = `progress-history/${fileName}`;
    if (parsed.archiveSection !== '' && !archiveLinks.has(expectedLink)) {
      findings.push({
        path: `${HISTORY_DIR}/${fileName}`,
        reason: 'unindexed-shard',
        message: `Archive shard ${HISTORY_DIR}/${fileName} is not linked from ## Archive in ${PROGRESS_FILE}. Action: Run npm run progress:rotate -- --write.`,
      });
    }
  }

  const { scanErrors } = collectInboundProgressAnchors(root);
  for (const scanError of scanErrors) {
    findings.push({
      path: scanError.path,
      reason: 'anchor-scan-error',
      message: scanError.message,
    });
  }

  const plan = planProgressRotation(root, { keepEntries });
  if (plan.rotatedCount > 0) {
    findings.push({
      path: PROGRESS_FILE,
      reason: 'excess-entries',
      message: `${PROGRESS_FILE} has ${plan.rotatedCount} excess entry/entries beyond the ${keepEntries}-entry limit (D8326-006). Action: Run npm run progress:rotate -- --write.`,
    });
  }

  return { ok: findings.length === 0, findings };
}

/** CLI entry point supporting --check, --strict, --dry-run, --write, --root, --keep-entries, --help. */
export function runCli(argv: readonly string[], io?: CliIo): number {
  const out = io?.stdout ?? ((text: string) => process.stdout.write(text));
  const err = io?.stderr ?? ((text: string) => process.stderr.write(text));

  let mode: 'check' | 'dry-run' | 'write' | undefined;
  let strict = false;
  let root = REPO_ROOT;
  let keepEntries = DEFAULT_KEEP_ENTRIES;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      out(USAGE);
      return 0;
    }
    if (arg === '--check') {
      mode = 'check';
    } else if (arg === '--dry-run') {
      mode = 'dry-run';
    } else if (arg === '--write') {
      mode = 'write';
    } else if (arg === '--strict') {
      strict = true;
    } else if (arg === '--root') {
      const next = argv[i + 1];
      if (!next || next.startsWith('-')) {
        err('progress-rotate: --root requires a directory path. Action: Pass --root <dir> with a repository root path.\n');
        return 2;
      }
      root = path.resolve(next);
      i += 1;
    } else if (arg === '--keep-entries') {
      const next = argv[i + 1];
      const parsedNum = next !== undefined && /^\d+$/.test(next) ? Number(next) : Number.NaN;
      if (!Number.isInteger(parsedNum) || parsedNum < 1) {
        err('progress-rotate: --keep-entries requires a positive integer. Action: Pass --keep-entries <n> with an integer >= 1.\n');
        return 2;
      }
      keepEntries = parsedNum;
      i += 1;
    } else {
      err(`progress-rotate: unknown argument ${arg}.\n${USAGE}`);
      return 2;
    }
  }

  const effectiveMode = mode ?? 'check';
  if (effectiveMode === 'check') {
    const res = checkProgressArchive(root, { keepEntries, strict });
    if (res.ok) {
      out(`progress-rotate: OK (${PROGRESS_FILE} archive check passed)\n`);
      return 0;
    }
    for (const f of res.findings) err(`progress-rotate: ${f.path}: ${f.message}\n`);
    return 1;
  }

  const plan = effectiveMode === 'write' ? applyProgressRotation(root, { keepEntries }) : planProgressRotation(root, { keepEntries });
  for (const w of plan.warnings) err(`progress-rotate: warning: ${w}\n`);
  const actionLabel = effectiveMode === 'write' ? 'rotated' : 'would rotate';
  out(
    `progress-rotate: ${actionLabel} ${plan.rotatedCount} entry/entries into ${plan.periods.length} shard(s); kept ${plan.keptCount} inline (pinned: ${plan.pinnedCount}).\n`,
  );
  return 0;
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = runCli(process.argv.slice(2));
}
