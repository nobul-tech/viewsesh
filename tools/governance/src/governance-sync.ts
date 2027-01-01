// Unified governance derived index compiler and verifier (RFC-0040 REQ-GOV-052, REQ-GOV-070, REQ-GOV-072,
// REQ-GOV-074 to REQ-GOV-078).

import { isUtf8 } from 'node:buffer';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type DecisionRow, parseDecisions } from './decisions.ts';
import { type FeatureEntry, type FeatureSchemaContext, validateFeaturesSchema } from './features-schema.ts';
import { type ParsedFrontmatter, type RfcStatus, stripDisallowedCodePoints } from './frontmatter.ts';
import { isMacosMetadata } from './macos-metadata.ts';
import { isValidSince, lazyHeadSince, sinceDefect } from './overflow-since.ts';
import { type CrossRfcInput, validateCrossRfcs, validateRfcFile } from './rfcs.ts';
import { type ProofKind, type ReqDef, scanTestFile } from './trace.ts';

export type OutputStatus = 'written' | 'unchanged' | 'drifted' | 'missing' | 'skipped';

export type GovernanceSyncOutputRecord = {
  bytes: number;
  file: string;
  status: OutputStatus;
};

export type GovernanceSyncWarning = {
  code: string;
  file: string;
  message: string;
};

export type GovernanceSyncDiagnostic = {
  code: string;
  file: string;
  fix: string;
  line: number | null;
  message: string;
};

export type GovernanceSyncJsonEnvelope = {
  command: 'governance:sync';
  diagnostics: GovernanceSyncDiagnostic[];
  exitCode: 0 | 1 | 2 | 3;
  mode: 'write' | 'check';
  ok: boolean;
  outputs: GovernanceSyncOutputRecord[];
  schemaVersion: 1;
  warnings: GovernanceSyncWarning[];
};

export type GovernanceSyncFsOps = {
  writeExclusive?: (filePath: string, content: string) => void;
  rename?: (oldPath: string, newPath: string) => void;
  unlink?: (filePath: string) => void;
  sleepSync?: (ms: number) => void;
};

export type GovernanceSyncOptions = {
  root: string;
  check?: boolean;
  json?: boolean;
  fsOps?: GovernanceSyncFsOps;
};

export type GovernanceSyncResult = {
  envelope: GovernanceSyncJsonEnvelope;
  exitCode: 0 | 1 | 2 | 3;
  stdout: string;
  stderr: string;
  compiled: {
    activeDecisionsMd: string;
    governanceIndexJson: string;
    rfcIndexJson: string;
    rfcSummaryMd: string;
  } | null;
};

export type CliIo = {
  stdout?: (text: string) => void;
  stderr?: (text: string) => void;
};

export const OUTPUT_FILES = [
  'docs/engineering/active-decisions.md',
  'docs/engineering/governance-index.json',
  'docs/engineering/rfc-index.json',
  'docs/engineering/rfc-summary.md',
] as const;

export const ACTIVE_DECISIONS_WARN_BYTES = 204_800;
export const RFC_SUMMARY_MAX_CHARS = 40_000;
export const RFC_SUMMARY_MAX_ROW_CHARS = 1_000;

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const REQUIRED_GITATTRIBUTES_PATHS = [...OUTPUT_FILES, 'docs/traceability.md'] as const;
const SUPPLEMENT_KINDS = ['diagrams', 'examples', 'history', 'reference', 'rollout', 'test-plan'] as const;
const RENAME_RETRY_DELAYS_MS = [25, 50, 100] as const;

const RFC_FILE_RE = /^(\d{4})-.*\.md$/;
const REQ_ID_PARTS_RE = /^REQ-([A-Z]+)-(\d+)$/;
const REQ_ID_GLOBAL_RE = /\bREQ-[A-Z]+-\d+\b/g;
const DECISION_ID_GLOBAL_RE = /\bD[0-9a-f]{4}-\d{3}\b/g;
const ISSUE_REF_GLOBAL_RE = /(?<![A-Za-z0-9_])#\d+\b/g;
const PERMANENT_H2_ID_RE = /^((?:FIG|EX|REF|TC)-\d{4}-\d{2})\b/;
const README_RFC_LINK_RE = /^\[(\d{4})\]\(([^)]+)\)$/;
const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const ALLOWED_EMAILS: ReadonlySet<string> = new Set(['info@nobul.tech', 'jose@nobul.tech']);

const RFC_SUMMARY_HEADER = [
  '<!-- Generated from rfcs/ by npm run governance:sync (RFC-0040 REQ-GOV-077);',
  '     edit the source and run npm run governance:sync. -->',
  '',
  '# RFC summary',
  '',
  'Query full sections with `npm run --silent rfc -- <N> --toc|--section|--req|--full`',
  'or machine index `docs/engineering/rfc-index.json`.',
  '',
  '| RFC | Status | Ver | Requirements | Description |',
  '| --- | --- | --- | --- | --- |',
  '',
].join('\n');

const ACTIVE_DECISIONS_HEADER_TOP = [
  '<!-- Generated from docs/decisions.md by npm run governance:sync (RFC-0040 REQ-GOV-074);',
  '     edit docs/decisions.md and run npm run governance:sync. -->',
  '',
  '# Active decisions',
  '',
  '',
].join('\n');

const USAGE = [
  'Usage: node tools/governance/src/governance-sync.ts [--check] [--root <dir>] [--json] [--help]',
  '  --check       Verify all four derived governance indexes match canonical sources without writing.',
  '  --root <dir>  Repository root directory (defaults to current working directory or repository root).',
  '  --json        Emit deterministic UTF-8 JSON envelope (schemaVersion: 1) on stdout.',
  '  --help, -h    Print this usage text.',
  'An rfc-summary.md row over 1,000 or a file over 40,000 UTF-16 code units is a warning and an',
  'overflows entry in governance-index.json; the run still exits 0 (REQ-GOV-077, REQ-GOV-078).',
  'Exit codes: 0 clean, 1 findings/drift, 2 usage error, 3 I/O/containment/internal error.',
  '',
].join('\n');

class GovernanceIoError extends Error {
  readonly code: string;
  readonly file: string;
  readonly fix: string;

  constructor(code: string, file: string, message: string, fix: string) {
    super(message);
    this.code = code;
    this.file = file;
    this.fix = fix;
  }
}

type SupplementEntry = {
  file: string;
  kind: (typeof SUPPLEMENT_KINDS)[number];
  permanentIds: string[];
};

type ValidatedRfc = {
  file: string;
  fileName: string;
  stem: string;
  title: string;
  rawText: string;
  frontmatter: ParsedFrontmatter;
  reqs: ReqDef[];
  openQuestions: number;
};

type PrincipleRecord = {
  anchor: string;
  id: string;
  section: string;
  title: string;
};

type DomainStats = {
  active: number;
  active_ranges: string[];
  superseded: number;
  superseded_ids: string[];
};

function compareByteOrder(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function uniqueSorted(items: Iterable<string>): string[] {
  return [...new Set(items)].sort(compareByteOrder);
}

function toPosix(relPath: string): string {
  return relPath.replaceAll('\\', '/');
}

function sortObjectDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => sortObjectDeep(item)) as unknown as T;
  }
  if (typeof value === 'object' && value !== null) {
    const src = value as Record<string, unknown>;
    const sortedKeys = Object.keys(src).sort(compareByteOrder);
    const out: Record<string, unknown> = {};
    for (const key of sortedKeys) {
      out[key] = sortObjectDeep(src[key]);
    }
    return out as T;
  }
  return value;
}

function toCanonicalJson(value: unknown): string {
  return `${JSON.stringify(sortObjectDeep(value), null, 2)}\n`;
}

function sanitizeLine(text: string): string {
  return stripDisallowedCodePoints(text);
}

function sanitizeP11(text: string, redactPaths: readonly string[]): string {
  let out = text
    .split('\n')
    .map((line) => sanitizeLine(line))
    .join('\n');
  const candidates = new Set<string>();
  for (const p of redactPaths) {
    if (p !== '') {
      candidates.add(p);
      candidates.add(toPosix(p));
    }
  }
  const home = os.homedir();
  if (home !== '') {
    candidates.add(home);
    candidates.add(toPosix(home));
  }
  const ordered = [...candidates].sort((a, b) => b.length - a.length);
  for (const candidate of ordered) {
    if (candidate.length >= 2) out = out.replaceAll(candidate, '<path>');
  }
  out = out.replace(EMAIL_RE, (match) => (ALLOWED_EMAILS.has(match.toLowerCase()) ? match : '<email>'));
  return out;
}

function escapeMdCell(value: string): string {
  return value.replace(/\s+/g, ' ').trim().replaceAll('|', '\\|');
}

function githubSlug(heading: string): string {
  return heading
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-');
}

function splitTableRow(line: string): string[] {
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
      cells.push(cur.trim());
      cur = '';
    } else {
      cur += line[i];
    }
  }
  cells.push(cur.trim());
  return cells;
}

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
        out += ' ';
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

function isContainedPath(rootReal: string, targetReal: string): boolean {
  const rel = path.relative(rootReal, targetReal);
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}

function resolveSafeRoot(repoRoot: string): string {
  const resolved = path.resolve(repoRoot);
  let rootReal: string;
  try {
    rootReal = fs.realpathSync(resolved);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    throw new GovernanceIoError(
      'invalid-root',
      '.',
      `Cannot resolve repository root${code ? ` (${code})` : ''}.`,
      'CLI caller passes a valid existing repository directory via --root <dir> and reruns npm run governance:sync.',
    );
  }
  let st: fs.Stats;
  try {
    st = fs.statSync(rootReal);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    throw new GovernanceIoError(
      'invalid-root',
      '.',
      `Cannot inspect repository root${code ? ` (${code})` : ''}.`,
      'CLI caller checks directory permissions and reruns npm run governance:sync.',
    );
  }
  if (!st.isDirectory()) {
    throw new GovernanceIoError(
      'invalid-root',
      '.',
      'Repository root path is not a directory.',
      'CLI caller passes a directory path to --root <dir> and reruns npm run governance:sync.',
    );
  }
  return rootReal;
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
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code;
      if (allowMissing && code === 'ENOENT') return null;
      throw new GovernanceIoError(
        code === 'ENOENT' ? 'missing-directory' : 'unreadable-directory',
        rel,
        `Cannot read directory ${rel}/${code ? ` (${code})` : ''}.`,
        `Repository maintainer restores regular directory ${rel}/ with read permissions and reruns npm run governance:sync.`,
      );
    }
    if (st.isSymbolicLink()) {
      throw new GovernanceIoError(
        'symlink-directory',
        rel,
        `Refusing symlink directory at ${rel}/.`,
        `Repository maintainer replaces symlink ${rel}/ with a regular directory inside the repository and reruns npm run governance:sync.`,
      );
    }
    if (!st.isDirectory()) {
      throw new GovernanceIoError(
        'non-directory',
        rel,
        `Refusing non-directory entry at ${rel}/ (expected a regular directory).`,
        `Repository maintainer replaces non-directory entry at ${rel}/ with a regular directory and reruns npm run governance:sync.`,
      );
    }
    let realCur: string;
    try {
      realCur = fs.realpathSync(current);
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code;
      throw new GovernanceIoError(
        'unreadable-directory',
        rel,
        `Cannot resolve directory ${rel}/${code ? ` (${code})` : ''}.`,
        `Repository maintainer checks permissions on ${rel}/ and reruns npm run governance:sync.`,
      );
    }
    if (!isContainedPath(rootReal, realCur)) {
      throw new GovernanceIoError(
        'containment-violation',
        rel,
        `Refusing directory outside repository containment at ${rel}/.`,
        `Repository maintainer keeps ${rel}/ strictly inside the repository root and reruns npm run governance:sync.`,
      );
    }
  }
  return current;
}

function assertSafeRegularFile(
  rootReal: string,
  dirSegments: readonly string[],
  filename: string,
  allowMissing: boolean,
): { abs: string; rel: string; stat: fs.Stats } | null {
  const dirAbs = assertSafeDir(rootReal, dirSegments, allowMissing);
  if (dirAbs === null) return null;
  const abs = path.join(dirAbs, filename);
  const rel = [...dirSegments, filename].join('/');
  let st: fs.Stats;
  try {
    st = fs.lstatSync(abs);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (allowMissing && code === 'ENOENT') return null;
    throw new GovernanceIoError(
      code === 'ENOENT' ? 'missing-file' : 'unreadable-file',
      rel,
      `Cannot read file ${rel}${code ? ` (${code})` : ''}.`,
      `Repository maintainer ensures regular file ${rel} exists and is readable, then reruns npm run governance:sync.`,
    );
  }
  if (st.isSymbolicLink()) {
    throw new GovernanceIoError(
      'symlink-file',
      rel,
      `Refusing symlink file at ${rel}.`,
      `Repository maintainer replaces symlink ${rel} with a regular file inside the repository and reruns npm run governance:sync.`,
    );
  }
  if (!st.isFile()) {
    throw new GovernanceIoError(
      'non-regular-file',
      rel,
      `Refusing non-regular file at ${rel}.`,
      `Repository maintainer replaces non-regular entry at ${rel} with a regular file and reruns npm run governance:sync.`,
    );
  }
  let realFile: string;
  try {
    realFile = fs.realpathSync(abs);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    throw new GovernanceIoError(
      'unreadable-file',
      rel,
      `Cannot resolve file ${rel}${code ? ` (${code})` : ''}.`,
      `Repository maintainer checks permissions on ${rel} and reruns npm run governance:sync.`,
    );
  }
  if (!isContainedPath(rootReal, realFile)) {
    throw new GovernanceIoError(
      'containment-violation',
      rel,
      `Refusing file outside repository containment at ${rel}.`,
      `Repository maintainer keeps ${rel} strictly inside the repository root and reruns npm run governance:sync.`,
    );
  }
  return { abs: realFile, rel, stat: st };
}

function readSafeFileBuffer(rootReal: string, dirSegments: readonly string[], filename: string): Buffer {
  const safe = assertSafeRegularFile(rootReal, dirSegments, filename, false);
  const rel = [...dirSegments, filename].join('/');
  if (safe === null) {
    throw new GovernanceIoError(
      'missing-file',
      rel,
      `Required canonical input ${rel} is missing.`,
      `Repository maintainer restores ${rel} and reruns npm run governance:sync.`,
    );
  }
  try {
    return fs.readFileSync(safe.abs);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    throw new GovernanceIoError(
      'unreadable-file',
      rel,
      `Cannot read ${rel}${code ? ` (${code})` : ''}.`,
      `Repository maintainer restores read permissions on ${rel} and reruns npm run governance:sync.`,
    );
  }
}

function readSafeUtf8(rootReal: string, dirSegments: readonly string[], filename: string): string {
  const rel = [...dirSegments, filename].join('/');
  const buf = readSafeFileBuffer(rootReal, dirSegments, filename);
  if (!isUtf8(buf)) {
    throw new GovernanceIoError(
      'invalid-utf8',
      rel,
      `File ${rel} contains invalid UTF-8 byte sequences.`,
      `Repository maintainer re-encodes ${rel} as valid UTF-8 and reruns npm run governance:sync.`,
    );
  }
  return buf.toString('utf8');
}

function validateGitattributes(text: string): GovernanceSyncDiagnostic[] {
  const marked = new Map<string, boolean>();
  for (const target of REQUIRED_GITATTRIBUTES_PATHS) marked.set(target, false);

  for (const rawLine of text.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (trimmed === '' || trimmed.startsWith('#')) continue;
    const parts = trimmed.split(/\s+/);
    if (parts.length < 2) continue;
    const pattern = parts[0].startsWith('/') ? parts[0].slice(1) : parts[0];
    if (!marked.has(pattern)) continue;
    const attrs = parts.slice(1);
    let state = marked.get(pattern) ?? false;
    for (const attr of attrs) {
      if (attr === 'linguist-generated=true' || attr === 'linguist-generated') state = true;
      else if (attr === '-linguist-generated' || attr === 'linguist-generated=false' || attr === '!linguist-generated') state = false;
    }
    marked.set(pattern, state);
  }

  const diagnostics: GovernanceSyncDiagnostic[] = [];
  for (const target of REQUIRED_GITATTRIBUTES_PATHS) {
    if (marked.get(target) !== true) {
      diagnostics.push({
        code: 'missing-gitattributes-marker',
        file: '.gitattributes',
        line: null,
        message: `Missing linguist-generated=true marker in .gitattributes for ${target}.`,
        fix: `Repository maintainer adds "${target} linguist-generated=true" to .gitattributes and reruns npm run governance:sync.`,
      });
    }
  }
  return diagnostics;
}

function parsePrinciples(markdown: string): PrincipleRecord[] {
  const lines = markdown.split(/\r?\n/);
  const principles: PrincipleRecord[] = [];
  let fence: [string, number] | null = null;
  let currentSection = '';
  let currentAnchor = '';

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

    const h2 = /^##\s+(.+?)\s*$/.exec(line);
    if (h2) {
      currentSection = h2[1].trim();
      currentAnchor = githubSlug(currentSection);
      continue;
    }

    if (/^-\s+\*\*P\d+\b/.test(line)) {
      let combined = line;
      while (!/^-\s+\*\*P\d+\s+[^*]+\*\*/.test(combined) && i + 1 < lines.length && lines[i + 1].trim() !== '' && !lines[i + 1].startsWith('- ')) {
        i += 1;
        combined = `${combined} ${lines[i].trim()}`;
      }
      const pm = /^-\s+\*\*(P\d+)\s+([^*]+?)\*\*/.exec(combined);
      if (pm) {
        principles.push({
          anchor: currentAnchor,
          id: pm[1],
          section: currentSection,
          title: pm[2].replace(/\s+/g, ' ').trim(),
        });
      }
    }
  }

  return principles;
}

function extractSupplementPermanentIds(markdown: string): string[] {
  const lines = markdown.split(/\r?\n/);
  const ids: string[] = [];
  let fence: [string, number] | null = null;
  let inComment = false;

  for (const line of lines) {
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
    if (inComment) {
      if (trimmed.includes('-->')) inComment = false;
      continue;
    }
    if (trimmed.startsWith('<!--')) {
      if (!trimmed.includes('-->')) inComment = true;
      continue;
    }
    const h2 = /^ {0,3}##[ \t]+(.+?)(?:[ \t]+#+[ \t]*)?$/.exec(line);
    if (h2) {
      const m = PERMANENT_H2_ID_RE.exec(h2[1].trim());
      if (m) ids.push(m[1]);
    }
  }

  return uniqueSorted(ids);
}

function loadSupplements(rootReal: string): Map<string, SupplementEntry[]> {
  const byStem = new Map<string, SupplementEntry[]>();
  const dirAbs = assertSafeDir(rootReal, ['docs', 'engineering', 'rfcs'], true);
  if (dirAbs === null) return byStem;

  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dirAbs, { withFileTypes: true });
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    throw new GovernanceIoError(
      'unreadable-directory',
      'docs/engineering/rfcs',
      `Cannot list docs/engineering/rfcs/${code ? ` (${code})` : ''}.`,
      'Repository maintainer checks permissions on docs/engineering/rfcs/ and reruns npm run governance:sync.',
    );
  }

  const mdNames = entries
    .filter((entry) => !isMacosMetadata(entry.name) && entry.name.endsWith('.md'))
    .map((entry) => entry.name)
    .sort(compareByteOrder);

  for (const name of mdNames) {
    const content = readSafeUtf8(rootReal, ['docs', 'engineering', 'rfcs'], name);
    for (const kind of SUPPLEMENT_KINDS) {
      const suffix = `-${kind}.md`;
      if (name.endsWith(suffix)) {
        const stem = name.slice(0, -suffix.length);
        const list = byStem.get(stem) ?? [];
        list.push({
          file: `docs/engineering/rfcs/${name}`,
          kind,
          permanentIds: extractSupplementPermanentIds(content),
        });
        byStem.set(stem, list);
        break;
      }
    }
  }

  for (const list of byStem.values()) {
    list.sort((a, b) => compareByteOrder(a.file, b.file));
  }
  return byStem;
}

function extractOutLinks(rfc: ValidatedRfc, knownRfcs: ReadonlySet<string>): string[] {
  const bodyLines = rfc.rawText.slice(rfc.frontmatter.bodyStartOffset).split(/\r?\n/);
  const found = new Set<string>();
  let fence: [string, number] | null = null;
  let inComment = false;

  const inspectHref = (rawHref: string): void => {
    const trimmed = rawHref.trim();
    if (trimmed === '' || trimmed.startsWith('#') || /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) return;
    const withoutFrag = trimmed.split('#')[0].split('?')[0];
    if (withoutFrag === '') return;
    const normalized = path.posix.normalize(path.posix.join('rfcs', toPosix(withoutFrag)));
    const m = /^rfcs\/(\d{4})-[^/]+\.md$/.exec(normalized);
    if (m && m[1] !== rfc.frontmatter.rfc && knownRfcs.has(m[1])) {
      found.add(m[1]);
    }
  };

  for (const line of bodyLines) {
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
    if (inComment) {
      if (trimmed.includes('-->')) inComment = false;
      continue;
    }
    if (trimmed.startsWith('<!--')) {
      if (!trimmed.includes('-->')) inComment = true;
      continue;
    }

    const cleaned = stripInlineCodeSpans(line);
    const refDef = /^\s{0,3}\[[^\]]+\]:\s*<?([^>\s]+)>?/.exec(cleaned);
    if (refDef) {
      inspectHref(refDef[1]);
      continue;
    }
    for (const m of cleaned.matchAll(/\[[^\]]*\]\(\s*<?([^>\s)]+)>?/g)) {
      inspectHref(m[1]);
    }
  }

  return uniqueSorted(found);
}

function validateRfcsReadme(readmeText: string, rfcs: readonly ValidatedRfc[]): GovernanceSyncDiagnostic[] {
  const diagnostics: GovernanceSyncDiagnostic[] = [];
  const file = 'rfcs/README.md';
  const lines = readmeText.split(/\r?\n/);

  let fence: [string, number] | null = null;
  let foundTable = false;
  let inTable = false;
  const rows: Array<{ rfc: string; fileName: string; title: string; status: string; line: number }> = [];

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
    if (/^##\s+requirement\s+id\s+ranges\b/i.test(trimmed)) break;

    if (!inTable) {
      if (trimmed.startsWith('|')) {
        const hdr = splitTableRow(line).map((c) => c.toLowerCase());
        const nextLine = (lines[i + 1] ?? '').trim();
        if (hdr.length >= 3 && hdr[0] === 'rfc' && hdr[1] === 'title' && hdr[2] === 'status' && /^\|\s*:?-{3,}/.test(nextLine)) {
          foundTable = true;
          inTable = true;
          i += 1;
        }
      }
      continue;
    }

    if (!trimmed.startsWith('|')) {
      inTable = false;
      continue;
    }

    const cells = splitTableRow(line);
    const linkMatch = README_RFC_LINK_RE.exec(cells[0] ?? '');
    if (!linkMatch) {
      diagnostics.push({
        code: 'readme-invalid-row',
        file,
        line: i + 1,
        message: `RFC table row on line ${i + 1} of rfcs/README.md does not match [NNNN](NNNN-slug.md).`,
        fix: 'RFC author aligns the RFC table row in rfcs/README.md with RFC frontmatter and reruns npm run governance:sync -- --check.',
      });
      continue;
    }
    rows.push({
      rfc: linkMatch[1],
      fileName: linkMatch[2].trim(),
      title: cells[1] ?? '',
      status: cells[2] ?? '',
      line: i + 1,
    });
  }

  if (!foundTable) {
    diagnostics.push({
      code: 'readme-missing-table',
      file,
      line: 1,
      message: 'Missing | RFC | Title | Status | table in rfcs/README.md.',
      fix: 'RFC author restores the RFC index table in rfcs/README.md matching rfcs/NNNN-*.md frontmatter and reruns npm run governance:sync -- --check.',
    });
    return diagnostics;
  }

  const rfcByNum = new Map<string, ValidatedRfc>();
  for (const r of rfcs) rfcByNum.set(r.frontmatter.rfc, r);

  const seen = new Map<string, number>();
  let prevInt = -1;
  let prevRfc = '';

  for (const row of rows) {
    const firstLine = seen.get(row.rfc);
    if (firstLine !== undefined) {
      diagnostics.push({
        code: 'readme-duplicate-rfc',
        file,
        line: row.line,
        message: `Duplicate RFC-${row.rfc} row in rfcs/README.md (first seen at line ${firstLine}).`,
        fix: `RFC author removes duplicate RFC-${row.rfc} entry in rfcs/README.md and reruns npm run governance:sync -- --check.`,
      });
      continue;
    }
    seen.set(row.rfc, row.line);

    const curInt = Number.parseInt(row.rfc, 10);
    if (prevInt !== -1 && curInt <= prevInt) {
      diagnostics.push({
        code: 'readme-out-of-order',
        file,
        line: row.line,
        message: `RFC-${row.rfc} appears out of ascending integer order after RFC-${prevRfc} in rfcs/README.md.`,
        fix: `RFC author sorts rfcs/README.md rows in ascending integer RFC order (RFC-${row.rfc} / RFC-${prevRfc}) and reruns npm run governance:sync -- --check.`,
      });
    }
    prevInt = curInt;
    prevRfc = row.rfc;

    const target = rfcByNum.get(row.rfc);
    if (target === undefined) {
      diagnostics.push({
        code: 'readme-orphaned-rfc',
        file,
        line: row.line,
        message: `Orphaned RFC-${row.rfc} row in rfcs/README.md has no matching rfcs/${row.rfc}-*.md file.`,
        fix: `RFC author removes orphaned RFC-${row.rfc} from rfcs/README.md (or restores its RFC file) and reruns npm run governance:sync -- --check.`,
      });
      continue;
    }

    if (row.fileName !== target.fileName) {
      diagnostics.push({
        code: 'readme-link-mismatch',
        file,
        line: row.line,
        message: `RFC-${row.rfc} filename link in rfcs/README.md differs from ${target.fileName}.`,
        fix: `RFC author updates the RFC-${row.rfc} link in rfcs/README.md to (${target.fileName}) and reruns npm run governance:sync -- --check.`,
      });
    }
    if (row.title !== target.title) {
      diagnostics.push({
        code: 'readme-title-mismatch',
        file,
        line: row.line,
        message: `RFC-${row.rfc} title in rfcs/README.md differs from H1 title in ${target.file}.`,
        fix: `RFC author aligns the RFC-${row.rfc} title in rfcs/README.md with ${target.file} and reruns npm run governance:sync -- --check.`,
      });
    }
    if (row.status !== target.frontmatter.status) {
      diagnostics.push({
        code: 'readme-status-mismatch',
        file,
        line: row.line,
        message: `RFC-${row.rfc} status in rfcs/README.md differs from frontmatter status "${target.frontmatter.status}" in ${target.file}.`,
        fix: `RFC author updates RFC-${row.rfc} status in rfcs/README.md to "${target.frontmatter.status}" and reruns npm run governance:sync -- --check.`,
      });
    }
  }

  for (const r of rfcs) {
    if (!seen.has(r.frontmatter.rfc)) {
      diagnostics.push({
        code: 'readme-missing-rfc',
        file,
        line: null,
        message: `RFC-${r.frontmatter.rfc} (${r.file}) is missing from the RFC table in rfcs/README.md.`,
        fix: `RFC author adds RFC-${r.frontmatter.rfc} (${r.fileName}, status ${r.frontmatter.status}) to rfcs/README.md and reruns npm run governance:sync -- --check.`,
      });
    }
  }

  return diagnostics;
}

function buildDomainStats(reqs: readonly ReqDef[]): Record<string, DomainStats> {
  const byDomain = new Map<string, { active: Array<{ num: number; numStr: string }>; superseded: string[] }>();

  for (const req of reqs) {
    const m = REQ_ID_PARTS_RE.exec(req.id);
    if (!m) continue;
    const area = m[1];
    const numStr = m[2];
    const num = Number.parseInt(numStr, 10);
    let entry = byDomain.get(area);
    if (entry === undefined) {
      entry = { active: [], superseded: [] };
      byDomain.set(area, entry);
    }
    if (req.superseded) {
      entry.superseded.push(req.id);
    } else {
      entry.active.push({ num, numStr });
    }
  }

  const out: Record<string, DomainStats> = {};
  for (const area of [...byDomain.keys()].sort(compareByteOrder)) {
    const entry = byDomain.get(area);
    if (entry === undefined) continue;
    entry.active.sort((a, b) => a.num - b.num || compareByteOrder(a.numStr, b.numStr));
    const dedupedActive: Array<{ num: number; numStr: string }> = [];
    for (const item of entry.active) {
      if (dedupedActive.length === 0 || dedupedActive[dedupedActive.length - 1].num !== item.num) {
        dedupedActive.push(item);
      }
    }

    const ranges: string[] = [];
    let i = 0;
    while (i < dedupedActive.length) {
      const start = dedupedActive[i];
      let end = start;
      while (i + 1 < dedupedActive.length && dedupedActive[i + 1].num === end.num + 1) {
        i += 1;
        end = dedupedActive[i];
      }
      ranges.push(start.num === end.num ? start.numStr : `${start.numStr}..${end.numStr}`);
      i += 1;
    }

    out[area] = {
      active: dedupedActive.length,
      active_ranges: ranges,
      superseded: entry.superseded.length,
      superseded_ids: uniqueSorted(entry.superseded),
    };
  }

  return out;
}

function formatSummaryRequirementsCell(byDomain: Record<string, DomainStats>): string {
  const parts: string[] = [];
  for (const area of Object.keys(byDomain).sort(compareByteOrder)) {
    const ranges = byDomain[area].active_ranges;
    if (ranges.length === 0) continue;
    parts.push(`${area}-${ranges[0]}`);
    for (let i = 1; i < ranges.length; i += 1) {
      parts.push(ranges[i]);
    }
  }
  return parts.length === 0 ? '—' : parts.join(', ');
}

function extractProofTags(reqText: string): ProofKind[] {
  const cleaned = stripInlineCodeSpans(reqText);
  const tags: ProofKind[] = [];
  if (cleaned.includes('[property]')) tags.push('property');
  else if (cleaned.includes('[example]')) tags.push('example');
  if (cleaned.includes('[environment]')) tags.push('environment');
  return tags.sort(compareByteOrder);
}

function extractDecisionIds(text: string): string[] {
  const found: string[] = [];
  for (const m of text.matchAll(DECISION_ID_GLOBAL_RE)) found.push(m[0]);
  return uniqueSorted(found);
}

function extractIssueRefs(text: string): string[] {
  const found: string[] = [];
  for (const m of text.matchAll(ISSUE_REF_GLOBAL_RE)) found.push(m[0]);
  return uniqueSorted(found);
}

const SUPERSEDED_CONTINUATION_RE = /^`?(?:\s*,\s*(?:and\s+)?|\s+and\s+)`?(\d{3})(?![A-Za-z0-9_])`?/;
// A range tail (`to 019`, `–019`, `-019`, `` `to` `019` ``) after a full ID or a continuation; the list goes on after it.
const SUPERSEDED_RANGE_TAIL_RE = /^`?(?:\s+[Tt][Oo]\s+|\s*(?:[\u2013-]|\.\.)\s*)`?(?:(REQ-[A-Z]+)-)?\d+`?(?![A-Za-z0-9_])/;

function extractSupersededByReqs(reqText: string, selfId: string): string[] {
  const m = /^Superseded by\b([^.(\n]*)/i.exec(reqText.trim());
  const clause = m ? m[1] : '';
  const found: string[] = [];
  for (const hit of clause.matchAll(REQ_ID_GLOBAL_RE)) {
    if (hit[0] !== selfId) found.push(hit[0]);
    // #477: bare three-digit numbers continuing the comma or `and` list resolve to IDs of the same area. Range tails
    // are stepped over (their interiors and ends are not listed); a tail that carries its own `REQ-<AREA>-` end hands
    // the following numbers to that area, as doc-refs does.
    let area = hit[0].slice(0, hit[0].lastIndexOf('-'));
    let rest = clause.slice((hit.index ?? 0) + hit[0].length);
    const stepOverRange = (): void => {
      const tail = SUPERSEDED_RANGE_TAIL_RE.exec(rest);
      if (tail === null) return;
      if (tail[1] !== undefined) area = tail[1];
      rest = rest.slice(tail[0].length);
    };
    stepOverRange();
    for (let c = SUPERSEDED_CONTINUATION_RE.exec(rest); c !== null; c = SUPERSEDED_CONTINUATION_RE.exec(rest)) {
      const id = `${area}-${c[1]}`;
      if (id !== selfId) found.push(id);
      rest = rest.slice(c[0].length);
      stepOverRange();
    }
  }
  return uniqueSorted(found);
}

function discoverSafeTestFiles(rootReal: string, features: readonly FeatureEntry[]): string[] {
  const candidateDirs: string[][] = [['fixtures', 'synthetic', 'generators', 'test']];
  const pkgSafe = assertSafeRegularFile(rootReal, [], 'package.json', true);
  if (pkgSafe !== null) {
    const pkgText = readSafeUtf8(rootReal, [], 'package.json');
    let parsedPkg: unknown;
    try {
      parsedPkg = JSON.parse(pkgText);
    } catch {
      throw new GovernanceIoError(
        'invalid-package-json',
        'package.json',
        'package.json is not valid JSON.',
        'Repository maintainer repairs JSON syntax in package.json and reruns npm run governance:sync.',
      );
    }
    if (typeof parsedPkg !== 'object' || parsedPkg === null || Array.isArray(parsedPkg)) {
      throw new GovernanceIoError(
        'invalid-package-json',
        'package.json',
        'package.json must contain a top-level JSON object.',
        'Repository maintainer restores a valid JSON object in package.json and reruns npm run governance:sync.',
      );
    }
    const rawWorkspaces = (parsedPkg as { workspaces?: unknown }).workspaces;
    if (rawWorkspaces !== undefined) {
      if (!Array.isArray(rawWorkspaces) || !rawWorkspaces.every((w): w is string => typeof w === 'string')) {
        throw new GovernanceIoError(
          'invalid-workspaces',
          'package.json',
          'package.json "workspaces" must be an array of repository-relative string paths.',
          'Repository maintainer fixes "workspaces" in package.json to list only repository-relative workspace strings and reruns npm run governance:sync.',
        );
      }
      for (const pat of rawWorkspaces) {
        const posixPat = toPosix(pat);
        const trimmed = posixPat.trim();
        const noTrailing = trimmed.replace(/\/+$/, '');
        const isWildcard = noTrailing.endsWith('/*');
        const basePat = isWildcard ? noTrailing.slice(0, -2) : noTrailing;
        const segs = basePat.split('/');
        const unsafeWs =
          trimmed === '' ||
          trimmed !== posixPat ||
          noTrailing === '' ||
          basePat === '' ||
          posixPat.startsWith('/') ||
          path.isAbsolute(pat) ||
          path.posix.isAbsolute(posixPat) ||
          /^[A-Za-z]:/.test(posixPat) ||
          segs.some((s) => s === '' || s === '.' || s === '..');
        if (unsafeWs) {
          throw new GovernanceIoError(
            'unsafe-workspace-path',
            'package.json',
            'package.json "workspaces" contains an empty, absolute, or parent-traversing workspace path.',
            'Repository maintainer replaces unsafe entries in package.json "workspaces" with repository-relative paths and reruns npm run governance:sync.',
          );
        }
        if (isWildcard) {
          const parentAbs = assertSafeDir(rootReal, segs, true);
          if (parentAbs === null) continue;
          const children = fs.readdirSync(parentAbs, { withFileTypes: true }).sort((a, b) => compareByteOrder(a.name, b.name));
          for (const child of children) {
            if (isMacosMetadata(child.name)) continue;
            if (child.isSymbolicLink()) {
              const rel = [...segs, child.name].join('/');
              throw new GovernanceIoError(
                'symlink-directory',
                rel,
                `Refusing symlink workspace directory at ${rel}/.`,
                `Repository maintainer replaces symlink workspace ${rel}/ with a regular directory inside the repository and reruns npm run governance:sync.`,
              );
            }
            if (!child.isDirectory()) continue;
            assertSafeDir(rootReal, [...segs, child.name], false);
            candidateDirs.push([...segs, child.name, 'test']);
          }
        } else {
          assertSafeDir(rootReal, segs, true);
          candidateDirs.push([...segs, 'test']);
        }
      }
    }
  }

  const found = new Set<string>();
  const walkTestDir = (dirSegs: readonly string[]): void => {
    const dirAbs = assertSafeDir(rootReal, dirSegs, true);
    if (dirAbs === null) return;
    const entries = fs.readdirSync(dirAbs, { withFileTypes: true }).sort((a, b) => compareByteOrder(a.name, b.name));
    for (const entry of entries) {
      if (entry.name === 'node_modules' || isMacosMetadata(entry.name)) continue;
      if (entry.isSymbolicLink()) {
        const rel = [...dirSegs, entry.name].join('/');
        throw new GovernanceIoError(
          'symlink-file',
          rel,
          `Refusing symlink entry inside test directory at ${rel}.`,
          `Repository maintainer replaces symlink ${rel} with a regular file or directory inside the repository and reruns npm run governance:sync.`,
        );
      }
      if (entry.isDirectory()) {
        walkTestDir([...dirSegs, entry.name]);
      } else if (entry.isFile() && (entry.name.endsWith('.test.ts') || entry.name.endsWith('.test.tsx'))) {
        const safe = assertSafeRegularFile(rootReal, dirSegs, entry.name, false);
        if (safe !== null) found.add(safe.rel);
      }
    }
  };

  for (const segs of candidateDirs) walkTestDir(segs);

  for (const feat of features) {
    for (const rawTest of feat.tests) {
      const posixRaw = toPosix(rawTest);
      const trimmed = posixRaw.trim();
      const stripped = trimmed.replace(/^\.\//, '');
      const parts = stripped.split('/');
      const unsafeTestPath =
        trimmed === '' ||
        trimmed !== posixRaw ||
        posixRaw.startsWith('/') ||
        path.isAbsolute(rawTest) ||
        path.posix.isAbsolute(posixRaw) ||
        /^[A-Za-z]:/.test(posixRaw) ||
        parts.some((s) => s === '' || s === '.' || s === '..');
      if (unsafeTestPath) {
        throw new GovernanceIoError(
          'unsafe-feature-test-path',
          'docs/features.json',
          `Feature ${feat.id} in docs/features.json lists an empty, absolute, or parent-traversing test path.`,
          `Feature owner replaces unsafe test paths on ${feat.id} in docs/features.json with repository-relative paths and reruns npm run governance:sync.`,
        );
      }
      if (!stripped.endsWith('.test.ts') && !stripped.endsWith('.test.tsx')) continue;
      const filename = parts.pop();
      if (filename === undefined) continue;
      const safe = assertSafeRegularFile(rootReal, parts, filename, true);
      if (safe !== null) found.add(safe.rel);
    }
  }

  return uniqueSorted(found);
}

function compileActiveDecisionsMd(rows: readonly DecisionRow[]): string {
  const activeRows = rows.filter((r) => r.supersededBy === '');
  const supersededCount = rows.length - activeRows.length;
  const lines: string[] = [
    `${ACTIVE_DECISIONS_HEADER_TOP}Active decisions: ${activeRows.length} | Superseded decisions: ${supersededCount} (full audit log and verbatim`,
    '`Source` records live in [docs/decisions.md](../decisions.md)).',
    '',
    '| ID | Date | By | Decision | Rationale |',
    '| --- | --- | --- | --- | --- |',
  ];

  for (const row of activeRows) {
    const decCell = escapeMdCell(row.decision);
    const ratCell = escapeMdCell(row.rationale);
    const byCell = escapeMdCell(row.by);
    const ratPart = ratCell === '' ? '' : ` ${ratCell}`;
    lines.push(`| ${row.id} | ${row.date} | ${byCell} | ${decCell} |${ratPart} |`);
  }

  return `${lines.join('\n')}\n`;
}

const AGENT_ROSTER_REL = 'agents/agent-types.json';
const AGENT_SKELETON_REL = 'docs/engineering/rfcs/0044-agent-types-reference.md';

/** The lines inside the first four-backtick fence under the heading `## REF-0044-01`, or undefined (REQ-AGT-009). */
export function agentRfcSkeleton(supplement: string): string[] | undefined {
  const lines = supplement.replace(/\r\n/g, '\n').split('\n');
  const start = lines.findIndex((l) => /^## REF-0044-01\s*$/.test(l));
  if (start < 0) return undefined;
  let fence: string | undefined;
  for (let i = start + 1; i < lines.length; i += 1) {
    const open = /^(`{3,}|~{3,})/.exec(lines[i]);
    if (fence !== undefined) {
      if (open !== null && open[1][0] === fence[0] && open[1].length >= fence.length && lines[i].trim() === open[1]) fence = undefined;
    } else if (open !== null && open[1] === '````') {
      const close = lines.findIndex((l, j) => j > i && /^`{4}\s*$/.test(l));
      return close < 0 ? undefined : lines.slice(i + 1, close);
    } else if (open !== null) {
      fence = open[1];
    } else if (/^## /.test(lines[i])) {
      return undefined;
    }
  }
  return undefined;
}

/** The heading lines of a Markdown text outside fenced code blocks. */
function headingLinesOutsideFences(markdown: string): string[] {
  const found: string[] = [];
  let fence: string | undefined;
  for (const line of markdown.replace(/\r\n/g, '\n').split('\n')) {
    const open = /^\s{0,3}(`{3,}|~{3,})/.exec(line);
    if (fence !== undefined) {
      if (open !== null && open[1][0] === fence[0] && open[1].length >= fence.length && line.trim() === open[1]) fence = undefined;
      continue;
    }
    if (open !== null) fence = open[1];
    else if (/^#{1,6} /.test(line)) found.push(line.trimEnd());
  }
  return found;
}

const AGENT_SYNC_CHECK = 'npm run agents:sync -- --check';

/**
 * RFC-0044 REQ-AGT-009: every agent RFC that a roster entry names holds each `##` and `###` heading line of the skeleton
 * fence under REF-0044-01. With the roster present, an absent supplement or a supplement without the fence fails as
 * `agent-rfc-skeleton-missing`. Each roster state the check leaves to another requirement earns one non-failing
 * `agent-rfc-skeleton-skipped` warning (RFC-0005 REQ-HRN-071) naming the item, the reason and the owning check
 * (`npm run agents:sync -- --check`): an absent roster, a roster that does not parse, or `types` that is not a list
 * (REQ-AGT-001); an entry whose `rfc` is not a string (`null` included; REQ-AGT-001, as the roster loader reports it);
 * an entry whose `rfc` lies outside `rfcs/<file>.md` or names an absent file (REQ-AGT-008). An entry without an `rfc`
 * key, or one that is not an object, names nothing to read and stays silent.
 */
function validateAgentRfcSkeletons(rootReal: string): { diagnostics: GovernanceSyncDiagnostic[]; warnings: GovernanceSyncWarning[] } {
  const diagnostics: GovernanceSyncDiagnostic[] = [];
  const warnings: GovernanceSyncWarning[] = [];
  const skip = (reason: string, owner: 'REQ-AGT-001' | 'REQ-AGT-008'): void => {
    warnings.push({
      code: 'agent-rfc-skeleton-skipped',
      file: AGENT_ROSTER_REL,
      message: `${reason}; REQ-AGT-009 skips it and leaves it to ${owner} (${AGENT_SYNC_CHECK}).`,
    });
  };
  const rosterFile = path.join(rootReal, ...AGENT_ROSTER_REL.split('/'));
  const supplementFile = path.join(rootReal, ...AGENT_SKELETON_REL.split('/'));
  if (!fs.existsSync(rosterFile)) {
    skip(`Roster ${AGENT_ROSTER_REL} is missing, so it names no agent RFC to check`, 'REQ-AGT-001');
    return { diagnostics, warnings };
  }
  if (!fs.existsSync(supplementFile)) {
    diagnostics.push({
      code: 'agent-rfc-skeleton-missing',
      file: AGENT_SKELETON_REL,
      line: null,
      message: `The supplement that holds the REF-0044-01 skeleton for agent RFCs is absent while ${AGENT_ROSTER_REL} exists (REQ-AGT-009).`,
      fix: `RFC author restores ${AGENT_SKELETON_REL} with the skeleton fence under ## REF-0044-01 and reruns npm run governance:sync -- --check.`,
    });
    return { diagnostics, warnings };
  }
  const skeleton = agentRfcSkeleton(fs.readFileSync(supplementFile, 'utf8'));
  if (skeleton === undefined) {
    diagnostics.push({
      code: 'agent-rfc-skeleton-missing',
      file: AGENT_SKELETON_REL,
      line: null,
      message: 'REF-0044-01 holds no four-backtick skeleton fence for agent RFCs (REQ-AGT-009).',
      fix: `RFC author restores the skeleton fence under ## REF-0044-01 in ${AGENT_SKELETON_REL} and reruns npm run governance:sync -- --check.`,
    });
    return { diagnostics, warnings };
  }
  const wanted = skeleton.filter((l) => /^#{2,3} /.test(l)).map((l) => l.trimEnd());
  let roster: unknown;
  try {
    roster = JSON.parse(fs.readFileSync(rosterFile, 'utf8'));
  } catch {
    skip(`Roster ${AGENT_ROSTER_REL} does not parse as JSON`, 'REQ-AGT-001');
    return { diagnostics, warnings };
  }
  const types = typeof roster === 'object' && roster !== null ? (roster as { types?: unknown }).types : undefined;
  if (!Array.isArray(types)) {
    skip(`Roster ${AGENT_ROSTER_REL} field "types" is not a list`, 'REQ-AGT-001');
    return { diagnostics, warnings };
  }
  types.forEach((item, index) => {
    if (typeof item !== 'object' || item === null || !Object.hasOwn(item, 'rfc')) return;
    const entry = item as { name?: unknown; rfc?: unknown };
    const label = typeof entry.name === 'string' ? `Roster entry ${JSON.stringify(entry.name)}` : `Roster entry at index ${index}`;
    const rfc = entry.rfc;
    if (typeof rfc !== 'string') {
      skip(`${label} has an rfc value that is not a string`, 'REQ-AGT-001');
      return;
    }
    if (!/^rfcs\/[^/\\]+\.md$/.test(rfc)) {
      skip(`${label} names rfc ${JSON.stringify(rfc)} outside rfcs/<file>.md`, 'REQ-AGT-008');
      return;
    }
    const rfcFile = path.join(rootReal, ...rfc.split('/'));
    if (!fs.existsSync(rfcFile)) {
      skip(`${label} names agent RFC ${JSON.stringify(rfc)}, which is missing from the tree`, 'REQ-AGT-008');
      return;
    }
    const found = headingLinesOutsideFences(fs.readFileSync(rfcFile, 'utf8'));
    for (const heading of wanted) {
      if (found.includes(heading)) continue;
      diagnostics.push({
        code: 'agent-rfc-skeleton-heading',
        file: rfc,
        line: null,
        message: `Agent RFC lacks the skeleton heading "${heading}" of REF-0044-01 (REQ-AGT-009).`,
        fix: `RFC author adds the section "${heading}" to ${rfc} and reruns npm run governance:sync -- --check.`,
      });
    }
  });
  return { diagnostics, warnings };
}

function formatDiagnosticsText(diagnostics: readonly GovernanceSyncDiagnostic[]): string {
  return diagnostics
    .map((d) => {
      const loc = d.line === null ? d.file : `${d.file}:${d.line}`;
      return `Found: ${loc} [${d.code}] ${d.message}\nFix: ${d.fix}\n`;
    })
    .join('');
}

function formatWarningsText(warnings: readonly GovernanceSyncWarning[]): string {
  return warnings.map((w) => `Warning: ${w.file} [${w.code}] ${w.message}\n`).join('');
}

const GOVERNANCE_INDEX = 'docs/engineering/governance-index.json';
const RFC_SUMMARY = 'docs/engineering/rfc-summary.md';
const OVERFLOW_FIX = `Author of the change runs npm run governance:sync, commits ${GOVERNANCE_INDEX}, and reruns npm run governance:sync -- --check.`;

type OverflowSubject = { subject: string; size: number; limit: number };
type OverflowEntry = { excess: number; limit: number; since: string; size: number; subject: string };

/** A part of the index on disk that readOverflowsOnDisk could not use (REQ-HRN-071); `at` is the position in `overflows`. */
type OverflowSkip =
  | { reason: 'unparsable' }
  | { reason: 'not-array' }
  | { reason: 'not-object'; at: number }
  | { reason: 'no-subject'; at: number }
  | { reason: 'repeat'; at: number; subject: string };

/**
 * The `overflows` entries of the index on disk by subject, and every skip with its reason; no
 * entries when the index is absent (its drift check reports it), the index does not parse or
 * `overflows` is missing or not a list.
 */
function readOverflowsOnDisk(buf: Buffer | null): { entries: Map<string, Record<string, unknown>>; skips: OverflowSkip[] } {
  const entries = new Map<string, Record<string, unknown>>();
  const skips: OverflowSkip[] = [];
  if (buf === null) return { entries, skips };
  let parsed: unknown;
  try {
    parsed = JSON.parse(buf.toString('utf8'));
  } catch {
    return { entries, skips: [{ reason: 'unparsable' }] };
  }
  const list = typeof parsed === 'object' && parsed !== null ? (parsed as { overflows?: unknown }).overflows : undefined;
  if (list === undefined) return { entries, skips };
  if (!Array.isArray(list)) return { entries, skips: [{ reason: 'not-array' }] };
  list.forEach((item: unknown, at) => {
    const e = typeof item === 'object' && item !== null && !Array.isArray(item) ? (item as Record<string, unknown>) : undefined;
    if (e === undefined) skips.push({ reason: 'not-object', at });
    else if (typeof e.subject !== 'string') skips.push({ reason: 'no-subject', at });
    else if (entries.has(e.subject)) skips.push({ reason: 'repeat', at, subject: e.subject });
    else entries.set(e.subject, e);
  });
  return { entries, skips };
}

/** REQ-HRN-071: the one-line `overflow-entry-skipped` message of a skip in a write run, naming known subjects only (no raw entry text). */
function overflowSkipMessage(skip: OverflowSkip, known: ReadonlySet<string>, rewritten: readonly string[], since: string): string {
  const anew = rewritten.length === 0 ? 'no since was rewritten from HEAD' : `this run wrote the since of ${rewritten.join(', ')} anew from HEAD as ${since}`;
  const keep = `Commit ${GOVERNANCE_INDEX} to keep it (owner: the author of the change).`;
  switch (skip.reason) {
    case 'unparsable':
      return `${GOVERNANCE_INDEX} does not parse as JSON, so its overflows entries were not read; ${anew}. ${keep}`;
    case 'not-array':
      return `The overflows value of ${GOVERNANCE_INDEX} is not an array, so its entries were not read; ${anew}. ${keep}`;
    case 'not-object':
      return `Entry overflows[${skip.at}] of ${GOVERNANCE_INDEX} is not an object and was skipped; this run wrote the index without it. ${keep}`;
    case 'no-subject':
      return `Entry overflows[${skip.at}] of ${GOVERNANCE_INDEX} has no string subject and was skipped; this run wrote the index without it. ${keep}`;
    case 'repeat': {
      const name = known.has(skip.subject) ? ` ${skip.subject}` : '';
      return `Entry overflows[${skip.at}] of ${GOVERNANCE_INDEX} repeats the subject${name} of an earlier entry and was skipped; the earlier entry was kept and this run wrote the index without the repeat. ${keep}`;
    }
  }
}

/**
 * REQ-GOV-078: the `overflows` array of governance-index.json. A write run carries a valid `since`
 * forward and writes a missing or malformed one anew from HEAD with one `overflow-since-rewritten`
 * warning (REQ-HRN-071); --check keeps the value on disk, never consults HEAD, and returns drift.
 */
function reconcileOverflows(
  subjects: readonly OverflowSubject[],
  read: { entries: ReadonlyMap<string, Record<string, unknown>>; skips: readonly OverflowSkip[] },
  mode: 'write' | 'check',
  headSince: () => string,
  warnings: GovernanceSyncWarning[],
): { entries: OverflowEntry[]; drift: GovernanceSyncDiagnostic[] } {
  const onDisk = read.entries;
  const rewritten: string[] = [];
  const drift: GovernanceSyncDiagnostic[] = [];
  const driftOf = (code: string, message: string): GovernanceSyncDiagnostic => ({ code, file: GOVERNANCE_INDEX, line: null, message, fix: OVERFLOW_FIX });
  const sorted = [...subjects].sort((a, b) => compareByteOrder(a.subject, b.subject));
  const entries = sorted.map(({ subject, size, limit }): OverflowEntry => {
    const excess = size - limit;
    const disk = onDisk.get(subject);
    const diskSince = disk?.since;
    let since: string;
    if (mode === 'check') {
      since = typeof diskSince === 'string' ? diskSince : 'none';
      if (disk === undefined) {
        drift.push(driftOf('overflow-missing', `overflows has no entry for ${subject}, which is over its cap (${size} > ${limit}).`));
      } else {
        if (disk.size !== size || disk.limit !== limit || disk.excess !== excess)
          drift.push(driftOf('overflow-stale', `overflows entry for ${subject} is stale; this run measures size ${size}, limit ${limit}, excess ${excess}.`));
        if (!isValidSince(diskSince))
          drift.push(driftOf('overflow-since-invalid', `overflows entry for ${subject} has a since that is ${sinceDefect(diskSince)}.`));
      }
    } else if (isValidSince(diskSince)) {
      since = diskSince;
    } else {
      since = headSince();
      if (disk === undefined) rewritten.push(subject);
      else
        warnings.push({
          code: 'overflow-since-rewritten',
          file: GOVERNANCE_INDEX,
          message: `The since of the overflows entry for ${subject} was ${sinceDefect(diskSince)}; this run wrote it anew from HEAD as ${since}. Commit ${GOVERNANCE_INDEX} to keep it (owner: the author of the change).`,
        });
    }
    return { excess, limit, since, size, subject };
  });
  if (mode === 'write') {
    const known = new Set(sorted.map((s) => s.subject));
    const since = rewritten.length === 0 ? '' : headSince();
    for (const skip of read.skips)
      warnings.push({ code: 'overflow-entry-skipped', file: GOVERNANCE_INDEX, message: overflowSkipMessage(skip, known, rewritten, since) });
  }
  if (mode === 'check') {
    const expected = new Set(sorted.map((s) => s.subject));
    for (const subject of [...onDisk.keys()].filter((s) => !expected.has(s)).sort(compareByteOrder))
      drift.push(driftOf('overflow-kept', `overflows holds an entry for ${subject}, which is within its cap.`));
  }
  return { entries, drift };
}

export function runGovernanceSync(options: GovernanceSyncOptions): GovernanceSyncResult {
  const mode: 'write' | 'check' = options.check ? 'check' : 'write';
  const redactPaths: string[] = [options.root, path.resolve(options.root)];
  const warnings: GovernanceSyncWarning[] = [];
  const diagnostics: GovernanceSyncDiagnostic[] = [];

  const finalize = (
    exitCode: 0 | 1 | 2 | 3,
    outputs: GovernanceSyncOutputRecord[],
    compiled: GovernanceSyncResult['compiled'],
    extraStderr?: string,
  ): GovernanceSyncResult => {
    const cleanWarnings: GovernanceSyncWarning[] = warnings.map((w) => ({
      code: w.code,
      file: sanitizeP11(w.file, redactPaths),
      message: sanitizeP11(w.message, redactPaths),
    }));
    const cleanDiagnostics: GovernanceSyncDiagnostic[] = diagnostics.map((d) => ({
      code: d.code,
      file: sanitizeP11(d.file, redactPaths),
      fix: sanitizeP11(d.fix, redactPaths),
      line: d.line,
      message: sanitizeP11(d.message, redactPaths),
    }));
    const cleanOutputs: GovernanceSyncOutputRecord[] = [...outputs].sort((a, b) => compareByteOrder(a.file, b.file));

    const envelope: GovernanceSyncJsonEnvelope = sortObjectDeep({
      command: 'governance:sync' as const,
      diagnostics: cleanDiagnostics,
      exitCode,
      mode,
      ok: exitCode === 0,
      outputs: cleanOutputs,
      schemaVersion: 1 as const,
      warnings: cleanWarnings,
    });

    let stdout = '';
    let stderr = '';
    if (options.json) {
      stdout = toCanonicalJson(envelope);
      if (exitCode === 3) {
        stderr = sanitizeP11(extraStderr ?? formatDiagnosticsText(cleanDiagnostics), redactPaths);
      }
    } else if (exitCode === 0) {
      stdout = `governance:sync: ok (${mode}; ${cleanOutputs.length} outputs)\n${formatWarningsText(cleanWarnings)}`;
    } else if (exitCode === 3) {
      stderr = sanitizeP11(extraStderr ?? formatDiagnosticsText(cleanDiagnostics), redactPaths);
    } else {
      stderr = sanitizeP11(formatDiagnosticsText(cleanDiagnostics), redactPaths);
    }

    return { envelope, exitCode, stdout, stderr, compiled };
  };

  try {
    const rootReal = resolveSafeRoot(options.root);
    redactPaths.push(rootReal);

    // 1. Fail-closed containment and regular-file checks across ALL canonical inputs and output destinations.
    const gitattributesText = readSafeUtf8(rootReal, [], '.gitattributes');
    const principlesText = readSafeUtf8(rootReal, ['docs'], 'design-principles.md');
    const decisionsText = readSafeUtf8(rootReal, ['docs'], 'decisions.md');
    const featuresText = readSafeUtf8(rootReal, ['docs'], 'features.json');
    const rfcsReadmeText = readSafeUtf8(rootReal, ['rfcs'], 'README.md');

    const rfcsDirAbs = assertSafeDir(rootReal, ['rfcs'], false);
    if (rfcsDirAbs === null) {
      throw new GovernanceIoError(
        'missing-directory',
        'rfcs',
        'Required directory rfcs/ is missing.',
        'Repository maintainer restores rfcs/ and reruns npm run governance:sync.',
      );
    }
    const rfcEntries = fs
      .readdirSync(rfcsDirAbs, { withFileTypes: true })
      .filter((entry) => !isMacosMetadata(entry.name) && RFC_FILE_RE.test(entry.name))
      .sort((a, b) => compareByteOrder(a.name, b.name));

    const rfcRawBuffers: Array<{ fileName: string; file: string; buf: Buffer }> = [];
    for (const entry of rfcEntries) {
      const buf = readSafeFileBuffer(rootReal, ['rfcs'], entry.name);
      rfcRawBuffers.push({ fileName: entry.name, file: `rfcs/${entry.name}`, buf });
    }

    const supplementsByStem = loadSupplements(rootReal);

    // Check output directory & destination containment before touching disk (in both write and --check modes).
    assertSafeDir(rootReal, ['docs', 'engineering'], true);
    const existingOutputBufs = new Map<string, Buffer | null>();
    for (const rel of OUTPUT_FILES) {
      const safeOut = assertSafeRegularFile(rootReal, ['docs', 'engineering'], path.posix.basename(rel), true);
      existingOutputBufs.set(rel, safeOut === null ? null : fs.readFileSync(safeOut.abs));
    }

    // 2. Validate .gitattributes markers (REQ-GOV-075).
    diagnostics.push(...validateGitattributes(gitattributesText));

    // 3. Parse and validate docs/decisions.md (REQ-GOV-051, REQ-GOV-074).
    const decisionsRes = parseDecisions(decisionsText, 'docs/decisions.md');
    for (const d of decisionsRes.diagnostics) {
      diagnostics.push({
        code: d.code,
        file: d.file,
        line: d.line,
        message: d.message,
        fix: `${d.owner}: ${d.fix}`,
      });
    }
    const decisionById = new Map<string, DecisionRow>();
    const decisionActiveMap = new Map<string, { active: boolean }>();
    for (const row of decisionsRes.rows) {
      if (row.id !== '' && !decisionById.has(row.id)) {
        decisionById.set(row.id, row);
        decisionActiveMap.set(row.id, { active: row.supersededBy === '' });
      }
    }

    // 4. Parse docs/design-principles.md.
    const principles = parsePrinciples(principlesText);

    // 5. Parse and validate rfcs/NNNN-*.md and cross-RFC invariants (REQ-GOV-060 to REQ-GOV-062).
    const validRfcs: ValidatedRfc[] = [];
    for (const item of rfcRawBuffers) {
      const res = validateRfcFile(item.buf, item.file);
      for (const w of res.warnings) {
        warnings.push({ code: w.code, file: w.file, message: w.message });
      }
      if (!res.ok) {
        for (const d of res.diagnostics) {
          diagnostics.push({
            code: d.code,
            file: d.file,
            line: d.line,
            message: d.message,
            fix: `${d.owner}: ${d.fix}`,
          });
        }
        continue;
      }
      validRfcs.push({
        file: res.file,
        fileName: item.fileName,
        stem: item.fileName.slice(0, -3),
        title: res.title,
        rawText: item.buf.toString('utf8'),
        frontmatter: res.frontmatter,
        reqs: res.reqs,
        openQuestions: res.openQuestions,
      });
    }

    validRfcs.sort((a, b) => Number.parseInt(a.frontmatter.rfc, 10) - Number.parseInt(b.frontmatter.rfc, 10) || compareByteOrder(a.file, b.file));

    const crossInputs: CrossRfcInput[] = validRfcs.map((r) => ({ file: r.file, frontmatter: r.frontmatter }));
    const crossRes = validateCrossRfcs(crossInputs);
    for (const w of crossRes.warnings) {
      warnings.push({ code: w.code, file: w.file, message: w.message });
    }
    for (const d of crossRes.diagnostics) {
      diagnostics.push({
        code: d.code,
        file: d.file,
        line: null,
        message: d.message,
        fix: `${d.owner}: ${d.fix}`,
      });
    }

    // 6. Validate rfcs/README.md parity (REQ-GOV-076).
    if (validRfcs.length === rfcRawBuffers.length) {
      diagnostics.push(...validateRfcsReadme(rfcsReadmeText, validRfcs));
    }

    // 6b. --check: each agent RFC the roster names holds every skeleton heading of REF-0044-01 (RFC-0044 REQ-AGT-009).
    if (mode === 'check') {
      const agentRfcs = validateAgentRfcSkeletons(rootReal);
      diagnostics.push(...agentRfcs.diagnostics);
      warnings.push(...agentRfcs.warnings);
    }

    // 7. Build requirement registry and check duplicate IDs + REQ -> D upward links (REQ-GOV-052).
    const reqById = new Map<string, { req: ReqDef; rfc: ValidatedRfc; decisions: string[] }>();
    for (const rfc of validRfcs) {
      if (rfc.frontmatter.accepted_by !== undefined && !decisionById.has(rfc.frontmatter.accepted_by)) {
        diagnostics.push({
          code: 'undefined-decision-link',
          file: rfc.file,
          line: rfc.frontmatter.keyLines.get('accepted_by') ?? null,
          message: `RFC-${rfc.frontmatter.rfc} accepted_by cites undefined decision ${rfc.frontmatter.accepted_by}.`,
          fix: `RFC author records ${rfc.frontmatter.accepted_by} in docs/decisions.md or fixes accepted_by in ${rfc.file}, runs npm run governance:sync, and reruns checks.`,
        });
      }
      for (const req of rfc.reqs) {
        const existing = reqById.get(req.id);
        if (existing !== undefined) {
          diagnostics.push({
            code: 'duplicate-requirement-id',
            file: req.file,
            line: req.line,
            message: `Duplicate requirement ID ${req.id} defined in ${existing.req.file}:${existing.req.line} and ${req.file}:${req.line}.`,
            fix: `RFC author removes or renumbers duplicate ${req.id}, runs npm run governance:sync, and reruns checks.`,
          });
          continue;
        }
        const reqDecisions = extractDecisionIds(req.text);
        for (const decId of reqDecisions) {
          if (!decisionById.has(decId)) {
            diagnostics.push({
              code: 'undefined-decision-link',
              file: req.file,
              line: req.line,
              message: `Requirement ${req.id} in ${req.file} cites undefined decision ${decId}.`,
              fix: `RFC author defines ${decId} in docs/decisions.md or updates ${req.id} in ${req.file}, runs npm run governance:sync, and reruns checks.`,
            });
          }
        }
        reqById.set(req.id, { req, rfc, decisions: reqDecisions });
      }
    }

    // 8. Parse and validate docs/features.json (REQ-GOV-053 + REQ-GOV-052).
    let featureEntries: FeatureEntry[] = [];
    let parsedFeaturesRaw: unknown;
    let featuresJsonValid = true;
    try {
      parsedFeaturesRaw = JSON.parse(featuresText);
    } catch {
      featuresJsonValid = false;
      diagnostics.push({
        code: 'invalid-features-json',
        file: 'docs/features.json',
        line: null,
        message: 'docs/features.json is not valid JSON.',
        fix: 'Feature owner repairs JSON syntax in docs/features.json, runs npm run governance:sync, and reruns checks.',
      });
    }

    if (featuresJsonValid) {
      const obj =
        typeof parsedFeaturesRaw === 'object' && parsedFeaturesRaw !== null && !Array.isArray(parsedFeaturesRaw)
          ? (parsedFeaturesRaw as Record<string, unknown>)
          : null;
      if (obj === null || !Array.isArray(obj.features)) {
        diagnostics.push({
          code: 'invalid-features-json',
          file: 'docs/features.json',
          line: null,
          message: 'docs/features.json must contain a top-level "features" array.',
          fix: 'Feature owner restores the "features" array in docs/features.json, runs npm run governance:sync, and reruns checks.',
        });
      } else {
        const reqMeta = new Map<string, { rfcStatus: RfcStatus; superseded: boolean }>();
        for (const [reqId, info] of reqById.entries()) {
          reqMeta.set(reqId, { rfcStatus: info.rfc.frontmatter.status, superseded: info.req.superseded });
        }
        const ctx: FeatureSchemaContext = { requirements: reqMeta, decisions: decisionActiveMap };
        const schemaRes = validateFeaturesSchema(obj.features, ctx);
        featureEntries = schemaRes.entries;
        for (const d of schemaRes.diagnostics) {
          diagnostics.push({
            code: d.req === 'REQ-GOV-053' ? 'feature-schema-violation' : 'invalid-feature-entry',
            file: d.path,
            line: null,
            message: d.message,
            fix: `${d.owner}: ${d.fix}`,
          });
        }
      }
    }

    const allFeaturesByReq = new Map<string, FeatureEntry[]>();
    const activeFeaturesByReq = new Map<string, FeatureEntry[]>();
    for (const feat of featureEntries) {
      for (const reqId of new Set(feat.requirements)) {
        if (!reqById.has(reqId)) {
          diagnostics.push({
            code: 'undefined-requirement-link',
            file: 'docs/features.json',
            line: null,
            message: `Feature ${feat.id} references undefined requirement ${reqId}.`,
            fix: `Feature owner restores ${reqId} in its owning RFC or removes ${reqId} from ${feat.id} in docs/features.json, runs npm run governance:sync, and reruns checks.`,
          });
          continue;
        }
        const list = allFeaturesByReq.get(reqId) ?? [];
        list.push(feat);
        allFeaturesByReq.set(reqId, list);
        if (feat.status === 'passing' || feat.status === 'failing') {
          const activeList = activeFeaturesByReq.get(reqId) ?? [];
          activeList.push(feat);
          activeFeaturesByReq.set(reqId, activeList);
        }
      }
    }

    // Active Accepted/Implemented requirements must map to at least one active (passing/failing) feature (REQ-GOV-052).
    for (const [reqId, info] of reqById.entries()) {
      const status = info.rfc.frontmatter.status;
      if (!info.req.superseded && (status === 'Accepted' || status === 'Implemented')) {
        const activeMapped = activeFeaturesByReq.get(reqId) ?? [];
        if (activeMapped.length === 0) {
          diagnostics.push({
            code: 'unmapped-accepted-requirement',
            file: info.req.file,
            line: info.req.line,
            message: `Active ${status} requirement ${reqId} lacks an active (passing or failing) feature mapping in docs/features.json.`,
            fix: `Feature owner maps ${reqId} to an active feature in docs/features.json, runs npm run governance:sync, and reruns npm run governance:sync -- --check.`,
          });
        }
      }
    }

    // If canonical source validation produced blocking diagnostics, fail before compiling/writing.
    if (diagnostics.length > 0) {
      const skipped: GovernanceSyncOutputRecord[] = OUTPUT_FILES.map((file) => ({ bytes: 0, file, status: 'skipped' }));
      return finalize(1, skipped, null);
    }

    // 9. Discover and scan test files for D2882-019 testExistence/proof stages.
    const testFilesByReq = new Map<string, Set<string>>();
    const testKindsByReq = new Map<string, Set<ProofKind>>();
    for (const relTest of discoverSafeTestFiles(rootReal, featureEntries)) {
      const parts = relTest.split('/');
      const filename = parts.pop();
      if (filename === undefined) continue;
      const source = readSafeUtf8(rootReal, parts, filename);
      for (const m of scanTestFile(source, relTest)) {
        const files = testFilesByReq.get(m.id) ?? new Set<string>();
        files.add(m.file);
        testFilesByReq.set(m.id, files);
        const kinds = testKindsByReq.get(m.id) ?? new Set<ProofKind>();
        kinds.add(m.kind);
        testKindsByReq.set(m.id, kinds);
      }
    }

    // 10. Compile derived RFC graph, rfc-summary.md, rfc-index.json, governance-index.json, active-decisions.md.
    const knownRfcNums = new Set<string>(validRfcs.map((r) => r.frontmatter.rfc));
    const outLinksByRfc = new Map<string, string[]>();
    const inLinksByRfc = new Map<string, Set<string>>();
    const requiredByRfc = new Map<string, Set<string>>();
    for (const rfc of validRfcs) {
      inLinksByRfc.set(rfc.frontmatter.rfc, new Set());
      requiredByRfc.set(rfc.frontmatter.rfc, new Set());
    }
    for (const rfc of validRfcs) {
      const num = rfc.frontmatter.rfc;
      const outs = extractOutLinks(rfc, knownRfcNums);
      outLinksByRfc.set(num, outs);
      for (const target of outs) inLinksByRfc.get(target)?.add(num);
      for (const reqTarget of rfc.frontmatter.requires) requiredByRfc.get(reqTarget)?.add(num);
    }

    const rfcSummaryRows: string[] = [];
    const overflowSubjects: OverflowSubject[] = [];
    const rfcIndexEntries: Record<string, unknown>[] = [];
    const govRfcsObj: Record<string, unknown> = {};

    for (const rfc of validRfcs) {
      const fm = rfc.frontmatter;
      const byDomain = buildDomainStats(rfc.reqs);
      const reqsCell = formatSummaryRequirementsCell(byDomain);
      const descCell = `**${escapeMdCell(rfc.title)}** — ${escapeMdCell(fm.description)}`;
      const row = `| [${fm.rfc}](../../${rfc.file}) | ${fm.status} | v${fm.version} | ${reqsCell} | ${descCell} |`;
      // REQ-GOV-077: a soft cap; an overflow is a warning and an overflows entry (REQ-GOV-078), never a diagnostic.
      if (row.length > RFC_SUMMARY_MAX_ROW_CHARS) {
        warnings.push({
          code: 'rfc-summary-row-cap',
          file: RFC_SUMMARY,
          message: `RFC-${fm.rfc} row is ${row.length} UTF-16 code units, over its ${RFC_SUMMARY_MAX_ROW_CHARS}-unit soft cap by ${row.length - RFC_SUMMARY_MAX_ROW_CHARS}; the author of the change tightens the title or description in ${rfc.file}. The overflows entry in ${GOVERNANCE_INDEX} tracks it meanwhile.`,
        });
        overflowSubjects.push({ subject: `${RFC_SUMMARY}#RFC-${fm.rfc}`, size: row.length, limit: RFC_SUMMARY_MAX_ROW_CHARS });
      }
      rfcSummaryRows.push(row);

      const activeDecisions = new Set<string>();
      let activeReqCount = 0;
      let supersededReqCount = 0;
      for (const req of rfc.reqs) {
        if (req.superseded) {
          supersededReqCount += 1;
        } else {
          activeReqCount += 1;
          for (const decId of reqById.get(req.id)?.decisions ?? []) activeDecisions.add(decId);
        }
      }

      rfcIndexEntries.push({
        accepted_by: fm.accepted_by ?? null,
        accepted_date: fm.accepted_date ?? null,
        authors: [...fm.authors],
        chars: rfc.rawText.length,
        created: fm.created,
        decisions: uniqueSorted(activeDecisions),
        description: fm.description,
        file: rfc.file,
        in_links: uniqueSorted(inLinksByRfc.get(fm.rfc) ?? []),
        open_questions: rfc.openQuestions,
        out_links: outLinksByRfc.get(fm.rfc) ?? [],
        required_by: uniqueSorted(requiredByRfc.get(fm.rfc) ?? []),
        requirements_by_domain: byDomain,
        requires: uniqueSorted(fm.requires),
        rfc: fm.rfc,
        status: fm.status,
        superseded_by: uniqueSorted(fm.superseded_by),
        supersedes: uniqueSorted(fm.supersedes),
        supplements: supplementsByStem.get(rfc.stem) ?? [],
        target: uniqueSorted(fm.target),
        title: rfc.title,
        version: fm.version,
      });

      govRfcsObj[fm.rfc] = {
        active_requirements: activeReqCount,
        file: rfc.file,
        rfc: fm.rfc,
        status: fm.status,
        superseded_requirements: supersededReqCount,
        version: fm.version,
      };
    }

    const rfcSummaryMd = `${RFC_SUMMARY_HEADER}${rfcSummaryRows.join('\n')}${rfcSummaryRows.length > 0 ? '\n' : ''}`;
    if (rfcSummaryMd.length > RFC_SUMMARY_MAX_CHARS) {
      warnings.push({
        code: 'rfc-summary-total-cap',
        file: RFC_SUMMARY,
        message: `${RFC_SUMMARY} is ${rfcSummaryMd.length} UTF-16 code units, over its ${RFC_SUMMARY_MAX_CHARS}-unit soft cap by ${rfcSummaryMd.length - RFC_SUMMARY_MAX_CHARS}; the author of the change tightens RFC titles or descriptions. The overflows entry in ${GOVERNANCE_INDEX} tracks it meanwhile.`,
      });
      overflowSubjects.push({ subject: RFC_SUMMARY, size: rfcSummaryMd.length, limit: RFC_SUMMARY_MAX_CHARS });
    }
    const overflows = reconcileOverflows(
      overflowSubjects,
      readOverflowsOnDisk(existingOutputBufs.get(GOVERNANCE_INDEX) ?? null),
      mode,
      lazyHeadSince(rootReal),
      warnings,
    );

    const rfcIndexJson = toCanonicalJson({ rfcs: rfcIndexEntries, schemaVersion: 1 });

    // Build governance-index.json collections (REQ-GOV-078).
    const linkedReqsByDecision = new Map<string, Set<string>>();
    for (const [reqId, info] of reqById.entries()) {
      for (const decId of info.decisions) {
        const set = linkedReqsByDecision.get(decId) ?? new Set<string>();
        set.add(reqId);
        linkedReqsByDecision.set(decId, set);
      }
    }

    const supersedesBackByDecision = new Map<string, Set<string>>();
    for (const row of decisionsRes.rows) {
      if (row.supersededBy !== '') {
        const set = supersedesBackByDecision.get(row.supersededBy) ?? new Set<string>();
        set.add(row.id);
        supersedesBackByDecision.set(row.supersededBy, set);
      }
    }

    const govDecisionsObj: Record<string, unknown> = {};
    for (const row of decisionsRes.rows) {
      const issues = uniqueSorted([...extractIssueRefs(row.decision), ...extractIssueRefs(row.source), ...extractIssueRefs(row.rationale)]);
      govDecisionsObj[row.id] = {
        active: row.supersededBy === '',
        by: row.by,
        date: row.date,
        id: row.id,
        linked_issues: issues,
        linked_requirements: uniqueSorted(linkedReqsByDecision.get(row.id) ?? []),
        rationale: row.rationale === '' ? null : row.rationale,
        superseded_by: row.supersededBy === '' ? null : row.supersededBy,
        supersedes_back: uniqueSorted(supersedesBackByDecision.get(row.id) ?? []),
      };
    }

    const govPrinciplesObj: Record<string, unknown> = {};
    for (const p of principles) {
      govPrinciplesObj[p.id] = {
        anchor: p.anchor,
        id: p.id,
        section: p.section,
        title: p.title,
      };
    }

    const govFeaturesObj: Record<string, unknown> = {};
    for (const feat of featureEntries) {
      const featDecisions = new Set<string>();
      for (const reqId of feat.requirements) {
        for (const decId of reqById.get(reqId)?.decisions ?? []) featDecisions.add(decId);
      }
      govFeaturesObj[feat.id] = {
        decisions: uniqueSorted(featDecisions),
        id: feat.id,
        requirements: uniqueSorted(feat.requirements),
        retiredReason: feat.status === 'retired' ? (feat.retiredReason ?? null) : null,
        status: feat.status,
        supersededBy: feat.status === 'superseded' && feat.supersededBy !== undefined ? uniqueSorted(feat.supersededBy) : null,
        tests: uniqueSorted(feat.tests.map(toPosix)),
      };
    }

    const govRequirementsObj: Record<string, unknown> = {};
    for (const [reqId, info] of reqById.entries()) {
      const fm = info.rfc.frontmatter;
      const linkedFeats = allFeaturesByReq.get(reqId) ?? [];
      const featureIds = uniqueSorted(linkedFeats.map((f) => f.id));
      const hasPassingFeature = linkedFeats.some((f) => f.status === 'passing');
      const testFiles = uniqueSorted(testFilesByReq.get(reqId) ?? []);
      const testKinds = uniqueSorted(testKindsByReq.get(reqId) ?? []) as ProofKind[];
      const testKindSet = new Set<ProofKind>(testKinds);
      const proofTags = extractProofTags(info.req.text);
      const tagsSatisfied =
        hasPassingFeature && proofTags.length > 0 && proofTags.every((tag) => (tag === 'example' ? testKindSet.size > 0 : testKindSet.has(tag)));

      const trackingIssues = uniqueSorted(linkedFeats.flatMap((f) => (f.note !== undefined ? extractIssueRefs(f.note) : [])));
      const notApplicable = info.req.superseded || fm.status === 'Rejected' || fm.status === 'Superseded';
      const opStatus: 'tracked' | 'untracked' | 'not-applicable' = notApplicable ? 'not-applicable' : trackingIssues.length > 0 ? 'tracked' : 'untracked';

      govRequirementsObj[reqId] = {
        active: !info.req.superseded,
        decisions: info.decisions,
        evidence: {
          acceptance: {
            accepted: fm.status === 'Accepted' || fm.status === 'Implemented',
            date: fm.accepted_date ?? null,
            decision: fm.accepted_by ?? null,
          },
          execution: {
            verifiedBy: hasPassingFeature ? 'features:check' : 'unverified',
          },
          implementation: {
            featureIds,
            hasPassingFeature,
          },
          operationalVerification: {
            status: opStatus,
            trackingIssues,
          },
          proof: {
            tagsRequired: proofTags,
            tagsSatisfied,
          },
          specification: {
            line: info.req.line,
            rfc: info.req.rfcNum,
            status: fm.status,
          },
          testExistence: {
            files: testFiles,
            kinds: testKinds,
          },
        },
        features: featureIds,
        id: reqId,
        proof_tags: proofTags,
        rfc: info.req.rfcNum,
        superseded_by: info.req.superseded ? extractSupersededByReqs(info.req.text, reqId) : [],
      };
    }

    const governanceIndexJson = toCanonicalJson({
      decisions: govDecisionsObj,
      features: govFeaturesObj,
      overflows: overflows.entries,
      principles: govPrinciplesObj,
      requirements: govRequirementsObj,
      rfcs: govRfcsObj,
      schemaVersion: 1,
    });

    const activeDecisionsMd = compileActiveDecisionsMd(decisionsRes.rows);
    const activeDecisionsBytes = Buffer.byteLength(activeDecisionsMd, 'utf8');
    if (activeDecisionsBytes > ACTIVE_DECISIONS_WARN_BYTES) {
      warnings.push({
        code: 'active-decisions-size-advisory',
        file: 'docs/engineering/active-decisions.md',
        message: `Compiled docs/engineering/active-decisions.md (${activeDecisionsBytes} bytes) exceeds ${ACTIVE_DECISIONS_WARN_BYTES}-byte (200 KiB) advisory threshold; owner: session commander — consider splitting active decisions by governance area or sharding historical rulings.`,
      });
    }

    const compiled = {
      activeDecisionsMd,
      governanceIndexJson,
      rfcIndexJson,
      rfcSummaryMd,
    };

    const outputSpecs: ReadonlyArray<{ file: (typeof OUTPUT_FILES)[number]; content: string; bytes: number }> = [
      { file: 'docs/engineering/active-decisions.md', content: activeDecisionsMd, bytes: activeDecisionsBytes },
      { file: 'docs/engineering/governance-index.json', content: governanceIndexJson, bytes: Buffer.byteLength(governanceIndexJson, 'utf8') },
      { file: 'docs/engineering/rfc-index.json', content: rfcIndexJson, bytes: Buffer.byteLength(rfcIndexJson, 'utf8') },
      { file: 'docs/engineering/rfc-summary.md', content: rfcSummaryMd, bytes: Buffer.byteLength(rfcSummaryMd, 'utf8') },
    ];

    if (diagnostics.length > 0) {
      const skipped: GovernanceSyncOutputRecord[] = outputSpecs.map((o) => ({ bytes: o.bytes, file: o.file, status: 'skipped' }));
      return finalize(1, skipped, compiled);
    }

    // 11. --check mode: zero disk writes, zero directory creation, report missing/drifted/unchanged.
    if (mode === 'check') {
      const records: GovernanceSyncOutputRecord[] = [];
      for (const spec of outputSpecs) {
        const existingBuf = existingOutputBufs.get(spec.file) ?? null;
        const expectedBuf = Buffer.from(spec.content, 'utf8');
        if (existingBuf === null) {
          records.push({ bytes: spec.bytes, file: spec.file, status: 'missing' });
          diagnostics.push({
            code: 'output-missing',
            file: spec.file,
            line: null,
            message: `Generated governance output ${spec.file} is missing.`,
            fix: 'Repository author runs npm run governance:sync, reviews the generated diff, and reruns npm run governance:sync -- --check.',
          });
        } else if (!existingBuf.equals(expectedBuf)) {
          records.push({ bytes: spec.bytes, file: spec.file, status: 'drifted' });
          diagnostics.push({
            code: 'output-drifted',
            file: spec.file,
            line: null,
            message: `Generated governance output ${spec.file} is stale and differs from compiled sources.`,
            fix: 'Repository author runs npm run governance:sync, reviews the generated diff, and reruns npm run governance:sync -- --check.',
          });
        } else {
          records.push({ bytes: spec.bytes, file: spec.file, status: 'unchanged' });
        }
      }
      // REQ-GOV-078: name each missing, stale or kept overflows entry and each invalid since.
      diagnostics.push(...overflows.drift);
      return finalize(diagnostics.length === 0 ? 0 : 1, records, compiled);
    }

    // 12. Write mode: stage all changed outputs via exclusive wx temps BEFORE renaming, with retry, finally cleanup, and rollback.
    const changedSpecs = outputSpecs.filter((spec) => {
      const existingBuf = existingOutputBufs.get(spec.file) ?? null;
      return existingBuf === null || !existingBuf.equals(Buffer.from(spec.content, 'utf8'));
    });

    if (changedSpecs.length === 0) {
      const unchanged: GovernanceSyncOutputRecord[] = outputSpecs.map((o) => ({ bytes: o.bytes, file: o.file, status: 'unchanged' }));
      return finalize(0, unchanged, compiled);
    }

    const engDirTarget = path.join(rootReal, 'docs', 'engineering');
    try {
      fs.mkdirSync(engDirTarget, { recursive: true });
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code;
      throw new GovernanceIoError(
        'mkdir-failed',
        'docs/engineering',
        `Cannot create docs/engineering/${code ? ` (${code})` : ''}.`,
        'Repository maintainer checks directory permissions for docs/engineering/ and reruns npm run governance:sync.',
      );
    }
    const engDirReal = assertSafeDir(rootReal, ['docs', 'engineering'], false);
    if (engDirReal === null) {
      throw new GovernanceIoError(
        'mkdir-failed',
        'docs/engineering',
        'Directory docs/engineering/ is unavailable after creation.',
        'Repository maintainer checks directory permissions for docs/engineering/ and reruns npm run governance:sync.',
      );
    }

    const writeExclusive =
      options.fsOps?.writeExclusive ??
      ((filePath: string, content: string) => {
        fs.writeFileSync(filePath, content, { encoding: 'utf8', flag: 'wx' });
      });
    const rename =
      options.fsOps?.rename ??
      ((oldPath: string, newPath: string) => {
        fs.renameSync(oldPath, newPath);
      });
    const unlink =
      options.fsOps?.unlink ??
      ((filePath: string) => {
        fs.unlinkSync(filePath);
      });
    const sleepSync =
      options.fsOps?.sleepSync ??
      ((ms: number) => {
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
      });

    const renameWithRetry = (oldPath: string, newPath: string): void => {
      for (let attempt = 0; ; attempt += 1) {
        try {
          rename(oldPath, newPath);
          return;
        } catch (err) {
          const code = (err as NodeJS.ErrnoException)?.code;
          if ((code === 'EPERM' || code === 'EBUSY') && attempt < RENAME_RETRY_DELAYS_MS.length) {
            sleepSync(RENAME_RETRY_DELAYS_MS[attempt]);
            continue;
          }
          throw err;
        }
      }
    };

    const runNonce = randomBytes(8).toString('hex');
    type StagedOutput = {
      file: (typeof OUTPUT_FILES)[number];
      targetAbs: string;
      tempAbs: string;
      content: string;
      preWriteBuf: Buffer | null;
      staged: boolean;
      renamed: boolean;
    };

    const stagedItems: StagedOutput[] = changedSpecs.map((spec, idx) => {
      const baseName = path.posix.basename(spec.file);
      return {
        file: spec.file,
        targetAbs: path.join(engDirReal, baseName),
        tempAbs: path.join(engDirReal, `.${baseName}.governance-sync-${process.pid}-${runNonce}-${idx}.tmp`),
        content: spec.content,
        preWriteBuf: existingOutputBufs.get(spec.file) ?? null,
        staged: false,
        renamed: false,
      };
    });

    try {
      for (const item of stagedItems) {
        try {
          writeExclusive(item.tempAbs, item.content);
          item.staged = true;
        } catch (err) {
          const code = (err as NodeJS.ErrnoException)?.code ?? 'IO_ERROR';
          throw new GovernanceIoError(
            'stage-failed',
            item.file,
            `Failed to stage temporary file for ${item.file} (${code}). Prior committed files remain unchanged.`,
            'Repository maintainer checks disk space and permissions for docs/engineering/ and reruns npm run governance:sync.',
          );
        }
      }

      for (const item of stagedItems) {
        try {
          renameWithRetry(item.tempAbs, item.targetAbs);
          item.renamed = true;
        } catch (err) {
          const code = (err as NodeJS.ErrnoException)?.code ?? 'IO_ERROR';
          const rollbackErrors: string[] = [];
          for (let i = stagedItems.length - 1; i >= 0; i -= 1) {
            const prev = stagedItems[i];
            if (!prev.renamed) continue;
            try {
              if (prev.preWriteBuf === null) {
                unlink(prev.targetAbs);
              } else {
                fs.writeFileSync(prev.targetAbs, prev.preWriteBuf);
              }
            } catch (rbErr) {
              const rbCode = (rbErr as NodeJS.ErrnoException)?.code ?? 'IO_ERROR';
              rollbackErrors.push(`${prev.file} (${rbCode})`);
            }
          }
          const rbSummary =
            rollbackErrors.length === 0
              ? 'Best-effort rollback restored prior outputs.'
              : `Best-effort rollback encountered errors on ${rollbackErrors.join(', ')}.`;
          throw new GovernanceIoError(
            'rename-failed',
            item.file,
            `Failed to commit staged output ${item.file} (${code}). ${rbSummary}`,
            `Repository maintainer inspects file locks or permissions on ${item.file} and recovers with npm run governance:sync or git checkout -- docs/engineering/.`,
          );
        }
      }
    } finally {
      for (const item of stagedItems) {
        if (item.staged && !item.renamed) {
          try {
            unlink(item.tempAbs);
          } catch {
            // Best-effort cleanup of unrenamed temp files.
          }
        }
      }
    }

    const changedSet = new Set<string>(changedSpecs.map((s) => s.file));
    const writtenRecords: GovernanceSyncOutputRecord[] = outputSpecs.map((o) => ({
      bytes: o.bytes,
      file: o.file,
      status: changedSet.has(o.file) ? 'written' : 'unchanged',
    }));
    return finalize(0, writtenRecords, compiled);
  } catch (err) {
    if (err instanceof GovernanceIoError) {
      diagnostics.push({
        code: err.code,
        file: err.file,
        line: null,
        message: err.message,
        fix: err.fix,
      });
      const stderr = `governance:sync: ${err.file} [${err.code}] ${err.message}\nFix: ${err.fix}\n`;
      const skipped: GovernanceSyncOutputRecord[] = OUTPUT_FILES.map((file) => ({ bytes: 0, file, status: 'skipped' }));
      return finalize(3, skipped, null, stderr);
    }
    const code = (err as NodeJS.ErrnoException)?.code ?? 'INTERNAL_ERROR';
    const message = `Unexpected internal I/O error (${code}).`;
    const fix =
      'Repository maintainer checks file permissions and repository state, then recovers via npm run governance:sync or git checkout -- docs/engineering/.';
    diagnostics.push({ code: 'internal-error', file: '.', line: null, message, fix });
    const stderr = `governance:sync: . [internal-error] ${message}\nFix: ${fix}\n`;
    const skipped: GovernanceSyncOutputRecord[] = OUTPUT_FILES.map((file) => ({ bytes: 0, file, status: 'skipped' }));
    return finalize(3, skipped, null, stderr);
  }
}

function defaultRootDir(): string {
  const cwd = process.cwd();
  try {
    const st = fs.lstatSync(path.join(cwd, 'rfcs'));
    if (st.isDirectory() || st.isSymbolicLink()) return cwd;
  } catch {
    // Fall back to repository root derived from module location.
  }
  return REPO_ROOT;
}

export function runCli(argv: readonly string[], io?: CliIo, fsOps?: GovernanceSyncFsOps): number {
  const out = io?.stdout ?? ((text: string) => process.stdout.write(text));
  const err = io?.stderr ?? ((text: string) => process.stderr.write(text));

  let help = false;
  let check = false;
  let json = false;
  let root: string | undefined;

  const usageFail = (message: string): number => {
    err(`governance:sync: ${message}\n`);
    return 2;
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      help = true;
    } else if (arg === '--check') {
      check = true;
    } else if (arg === '--json') {
      json = true;
    } else if (arg === '--root') {
      if (root !== undefined) {
        return usageFail('duplicate --root option. Owner: CLI caller — pass --root <dir> at most once or run --help for usage.');
      }
      const next = argv[i + 1];
      if (next === undefined || next === '' || next.startsWith('-')) {
        return usageFail('--root requires a directory path. Owner: CLI caller — pass --root <dir> or run --help for usage.');
      }
      root = next;
      i += 1;
    } else if (arg.startsWith('--root=')) {
      if (root !== undefined) {
        return usageFail('duplicate --root option. Owner: CLI caller — pass --root <dir> at most once or run --help for usage.');
      }
      const val = arg.slice('--root='.length);
      if (val === '') {
        return usageFail('--root requires a non-empty directory path. Owner: CLI caller — pass --root <dir> or run --help for usage.');
      }
      root = val;
    } else if (arg.startsWith('-')) {
      return usageFail('unrecognized option. Owner: CLI caller — remove the unsupported option and run --help for usage.');
    } else {
      return usageFail('unexpected positional argument. Owner: CLI caller — remove positional arguments and run --help for usage.');
    }
  }

  if (help) {
    if (check || json || root !== undefined) {
      return usageFail('--help cannot be combined with other options. Owner: CLI caller — run with --help alone for usage.');
    }
    out(USAGE);
    return 0;
  }

  const res = runGovernanceSync({
    root: root ?? defaultRootDir(),
    check,
    json,
    fsOps,
  });
  if (res.stdout !== '') out(res.stdout);
  if (res.stderr !== '') err(res.stderr);
  return res.exitCode;
}

if (import.meta.main) {
  process.exitCode = runCli(process.argv.slice(2));
}
