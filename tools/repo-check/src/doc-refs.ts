// Reference integrity checker for check:refs and audit:refs (RFC-0040 REQ-GOV-050, REQ-GOV-055, REQ-GOV-080, REQ-GOV-085 to REQ-GOV-089, REQ-GOV-094).

import { isUtf8 } from 'node:buffer';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { type DecisionRow, isPlaceholderText, parseDecisions } from '../../governance/src/decisions.ts';
import { type FeatureEntry, type FeatureSchemaContext, validateFeaturesSchema } from '../../governance/src/features-schema.ts';
import {
  findDisallowedCodePoint,
  type ParsedFrontmatter,
  parseFrontmatter,
  type RfcStatus,
  stripDisallowedCodePoints,
} from '../../governance/src/frontmatter.ts';
import { isMacosMetadata } from '../../governance/src/macos-metadata.ts';
import { type CrossRfcInput, validateCrossRfcs } from '../../governance/src/rfcs.ts';
import { parseRfcs, type ReqDef, scanTestFile } from '../../governance/src/trace.ts';
import { isObject, trackedFiles } from './repo.ts';

export type DocRefSeverity = 'error' | 'warning';

export type DocRefActiveWaiver = {
  file: string;
  line: number;
  reason: string;
  token: string;
};

export type DocRefFinding = {
  file: string;
  fix: string;
  found: string;
  line: number;
  retest: string;
  rule: string;
  severity: DocRefSeverity;
  token: string;
};

export type DocRefsJsonEnvelope = {
  activeWaivers: DocRefActiveWaiver[];
  blockingCount: number;
  command: 'check:refs' | 'audit:refs';
  filesScanned: number;
  filesSkippedBinary: number;
  findings: DocRefFinding[];
  schemaVersion: 1;
  strict: boolean;
  warningCount: number;
};

export type DocRefsOptions = {
  root: string;
  all?: boolean;
  files?: readonly string[];
  staged?: boolean;
  diff?: string;
  strict?: boolean;
  json?: boolean;
};

export type DocRefsResult = {
  envelope: DocRefsJsonEnvelope;
  exitCode: 0 | 1 | 2 | 3;
  stdout: string;
  stderr: string;
};

export type CliIo = {
  stdout?: (text: string) => void;
  stderr?: (text: string) => void;
};

export const ACTIVE_TEXT_MAX_BYTES = 1_048_576; // 1 MiB
export const DECISIONS_MAX_BYTES = 4_194_304; // 4 MiB
export const DECISIONS_WARN_BYTES = 768_000; // 750 KiB

const BINARY_PROBE_BYTES = 8_192;
const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const ALLOWED_EMAILS: ReadonlySet<string> = new Set(['info@nobul.tech', 'jose@nobul.tech']);
const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const UNIX_HOME_RE = /(?:\/Users|\/home)\/[^\s"'<>|:,;)\]]+/g;
const WIN_HOME_RE = /[A-Za-z]:[\\/]Users[\\/][^\s"'<>|:,;)\]]+/gi;

const DECISION_ID_RE = /(?<![A-Za-z0-9_-])D[0-9a-f]{4}-\d{3}(?![A-Za-z0-9_])/g;
const PRINCIPLE_ID_RE = /(?<![A-Za-z0-9_-])P([1-9]\d*)(?![A-Za-z0-9_-])/g;
const REQ_ID_RE = /(?:(?<![A-Za-z0-9_-])|(?<=REQ-[A-Z]+-\d+-))REQ-[A-Z]+-\d+(?![A-Za-z0-9_])/g;
const REQ_RANGE_MAX_SPAN = 200;
const REQ_RANGE_RE = /(?<![A-Za-z0-9_-])`?(REQ-[A-Z]+)-(\d+)`?(?:\s+[Tt][Oo]\s+|\s*(?:[\u2013-]|\.\.)\s*)`?(?:(REQ-[A-Z]+)-)?(\d+)`?(?![A-Za-z0-9_-])/g;
const FEATURE_ID_RE = /(?<![A-Za-z0-9_-])F-[A-Z]+-\d+(?![A-Za-z0-9_])/g;
const RFC_ID_RE = /(?<![A-Za-z0-9_-])RFC-(\d{4})(?![A-Za-z0-9_])/g;
const RFI_CITATION_RE = /\bRFIs?\s+(?:[0-9a-f]{4}-\d+(?:-\d+)?|\d+)\b/g;

const RESERVED_RANGE_TAIL_RE = /^`?(?:\s+and\s+up\b|\s+to\s+`?(?:REQ-[A-Z]+-)?\d+`?|\s*[\u2013-]\s*`?(?:REQ-[A-Z]+-)?\d+`?)/i;
const RESERVED_RANGE_HEAD_RE = /(?<![A-Za-z0-9_-])(REQ-[A-Z]+-\d+)`?(?:\s+[Tt][Oo]\s+|\s*[\u2013-]\s*)`?$/;
const LINEAGE_PREFIX_RE =
  /\b(?:supersede|supersedes|superseding|superseded(?:\s+by)?|replaces|replacing|replaced|retires|retiring|retired|rejected|folded\s+into)\s+(?:(?:`?\[?`?RFC-\d{4}`?\]?(?:\([^)\s]*\))?`?)\s+)?[[`]*$/i;
const SUPERSESSIONS_PAREN_PREFIX_RE = /\bsupersessions?\s*\(\s*(?:(?:`?\[?`?RFC-\d{4}`?\]?(?:\([^)\s]*\))?`?)\s+)?[[`]*$/i;
const MARKING_PREFIX_RE = /\bmarking\s+(?:(?:`?\[?`?RFC-\d{4}`?\]?(?:\([^)\s]*\))?`?)\s+)?(?:(?:feature|requirement|decision|row)\s+)?[[`]*$/i;
const MARKING_SUFFIX_RE = /^[`\]"]*(?:\([^)\s]*\))?`?\s+(?:as\s+)?`?"?superseded\b"?`?/i;
const COMPOUND_REJECTED_PREFIX_RE =
  /\brejected\s+`?\[?`?(?:RFC-\d{4}|REQ-[A-Z]+-\d+|F-[A-Z]+-\d+|D[0-9a-f]{4}-\d{3})`?\]?(?:\([^)\s]*\))?`?(?:\s+per\s+`?D[0-9a-f]{4}-\d{3}`?)?\s+and\s+[[`]*$/i;

const SHORTHAND_PATTERNS: readonly RegExp[] = [
  /\bOption\s+(?:[A-D]\b|\([a-d]\)(?!\w))/g,
  /\bWave\s+(?:[A-D]|[0-9]+[A-Z]?-[A-Za-z0-9-]+|\d+)\b/g,
  /\b[Tt]urn\s+\d+\b/g,
  /\bsession\s+[0-9a-f]{4}\s+step\s+\d+\b/g,
  /\bPhase\s+(?:[13-9]|[1-9]\d+)\b/g,
  /\b(?:R\d{3}|A\d{4})\b/g,
  /\b(?:TBD|TODO)\b/g,
];

const WAIVABLE_RULES: ReadonlySet<string> = new Set([
  'superseded-decision',
  'superseded-req',
  'superseded-feature',
  'retired-feature',
  'superseded-rfc',
  'rejected-rfc',
  'session-shorthand',
]);

const RETIRED_CSV_PATH_RE = /^docs\/engineering\/357-[^/]+\.csv$/;
const PRE_ARCHIVE_PLAN_PATH = 'docs/plans/357-rfc-consolidation.md';
const PERMANENT_H2_ID_RE = /^((?:FIG|EX|REF|TC)-\d{4}-\d{2})\b/;
const CHANGELOG_PARA_RE = /^v\d+\.\d+\s+\(\d{4}-\d{2}-\d{2}\b/;

const TS_REGEX_KW: ReadonlySet<string> = new Set([
  'return',
  'throw',
  'case',
  'delete',
  'void',
  'typeof',
  'in',
  'instanceof',
  'new',
  'of',
  'await',
  'yield',
  'else',
  'do',
]);
const TS_REGEX_PUNCT: ReadonlySet<string> = new Set(['(', '[', '{', ',', ';', ':', '?', '!', '=', '+', '-', '*', '/', '%', '&', '|', '^', '~', '<', '>', '=>']);

const USAGE = [
  'Usage: node tools/repo-check/src/doc-refs.ts [options] [<file...>]',
  '  --all           Audit all active tracked Markdown, features.json, and source/test files (audit:refs).',
  '  --staged        Check git staged files and added lines (check:refs).',
  '  --diff <range>  Check files and added lines across <base>..<head> or <base>...<head>.',
  '  --strict        Promote session-relative shorthand warnings to blocking errors.',
  '  --json          Emit deterministic UTF-8 JSON envelope (schemaVersion: 1) on stdout.',
  '  --root <dir>    Repository root directory (defaults to this repository).',
  '  --help, -h      Print this usage text.',
  '  --              End option parsing; remaining arguments are file paths.',
  'Exit codes: 0 clean/advisory, 1 blocking findings, 2 usage error, 3 I/O or Git error.',
  '',
].join('\n');

class DocRefsError extends Error {
  readonly exitCode: 2 | 3;
  readonly rule: string;
  readonly file: string;
  readonly fix: string;
  readonly retest: string;

  constructor(exitCode: 2 | 3, rule: string, file: string, message: string, fix: string, retest: string) {
    super(message);
    this.exitCode = exitCode;
    this.rule = rule;
    this.file = file;
    this.fix = fix;
    this.retest = retest;
  }
}

type DiffEndpoints = {
  base: string;
  head: string;
};

type RfcMeta = {
  num: string;
  file: string;
  stem: string;
  status: RfcStatus;
  supersededBy: string[];
};

type ReqMeta = {
  def: ReqDef;
  rfcStatus: RfcStatus;
  superseded: boolean;
  activeSuccessors: string[];
};

type GovernanceRegistry = {
  decisionsById: Map<string, DecisionRow>;
  decisionActiveSuccessor: Map<string, string | null>;
  decisionSchemaFindings: DocRefFinding[];
  definedPrinciples: Set<string>;
  rfcsByNum: Map<string, RfcMeta>;
  rfcActiveSuccessors: Map<string, string[]>;
  reservedRfcs: Set<string>;
  reservedReqRangeStarts: Set<string>;
  reservedReqEndToStarts: Map<string, Set<string>>;
  reqsById: Map<string, ReqMeta>;
  exemptSupplementFiles: Set<string>;
  crossRfcFindingsByFile: Map<string, DocRefFinding[]>;
  featuresById: Map<string, FeatureEntry>;
  featureActiveSuccessors: Map<string, string[]>;
  featureSchemaFindings: DocRefFinding[];
};

type WaiverDirective = {
  line: number;
  rawBody: string;
  valid: boolean;
  token: string;
  reason: string;
  errorDetail?: string;
};

type BlockLine = {
  line: number;
  rawProse: string;
  noCodeProse: string;
};

type ProseBlock = {
  lines: BlockLine[];
  textRaw: string;
  textNoCode: string;
  lineOffsetsRaw: Array<{ offset: number; line: number }>;
  lineOffsetsNoCode: Array<{ offset: number; line: number }>;
  inDesignPrincipleBody: boolean;
  isChangelogParagraph: boolean;
};

type TsComment = {
  line: number;
  text: string;
  isBlock: boolean;
};

type ContainmentResult =
  | { status: 'ok'; abs: string; rel: string; stat: fs.Stats; isDir: boolean }
  | { status: 'missing'; rel: string; reason: string }
  | { status: 'symlink-escape'; rel: string; reason: string };

type AnchorLookupResult = { status: 'ok'; anchors: Set<string> } | { status: 'too-large'; size: number; maxCap: number };

type BaseDecisionRow = {
  decision: string;
  rationale: string;
  supersededBy: string;
};

type FsCaches = {
  rootReal: string;
  dirEntries: Map<string, Set<string> | null>;
  dirContainment: Map<string, { ok: true; real: string } | { ok: false; status: 'missing' | 'symlink-escape'; reason: string }>;
  anchors: Map<string, AnchorLookupResult>;
};

function compareByteOrder(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function toPosix(p: string): string {
  return p.replaceAll('\\', '/');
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

function gitEnv(): Record<string, string | undefined> {
  const env: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (!/^GIT_/i.test(key)) env[key] = value;
  }
  return env;
}

function runGit(root: string, args: readonly string[], allowFailure = false): { ok: boolean; stdout: string; stderr: string; status: number | null } {
  const res = spawnSync('git', args, {
    cwd: root,
    env: gitEnv(),
    encoding: 'utf8',
    shell: false,
    maxBuffer: 64 * 1024 * 1024,
  });
  if (res.error !== undefined || res.status !== 0) {
    if (allowFailure) {
      return { ok: false, stdout: res.stdout ?? '', stderr: res.stderr ?? res.error?.message ?? '', status: res.status };
    }
    const why = res.error?.message ?? (res.stderr ?? '').trim();
    throw new DocRefsError(
      3,
      'git-error',
      '.',
      `Git command failed (${args[0] ?? 'git'}): ${why || 'non-zero exit'}.`,
      'CLI caller verifies the git repository and revision arguments and reruns npm run check:refs.',
      'npm run check:refs -- --help',
    );
  }
  return { ok: true, stdout: res.stdout ?? '', stderr: res.stderr ?? '', status: res.status };
}

/** Redacts home paths, custom paths, personal emails, and disallowed code points per P11 and REQ-GOV-086. */
export function sanitizeDiagnosticText(text: string, redactPaths?: readonly string[]): string {
  let out = text
    .split('\n')
    .map((line) => stripDisallowedCodePoints(line))
    .join('\n');

  const candidates = new Set<string>();
  const home = os.homedir();
  if (home !== '') {
    candidates.add(home);
    candidates.add(toPosix(home));
  }
  if (redactPaths !== undefined) {
    for (const rawPath of redactPaths) {
      if (rawPath !== '') {
        candidates.add(rawPath);
        candidates.add(toPosix(rawPath));
      }
    }
  }
  const ordered = [...candidates].filter((c) => c.length >= 2).sort((a, b) => b.length - a.length);
  for (const candidate of ordered) {
    out = out.replaceAll(candidate, '<path>');
  }

  out = out.replace(UNIX_HOME_RE, '<path>');
  out = out.replace(WIN_HOME_RE, '<path>');
  out = out.replace(EMAIL_RE, (match) => (ALLOWED_EMAILS.has(match.toLowerCase()) ? match : '<email>'));

  return out
    .split('\n')
    .map((line) => stripDisallowedCodePoints(line))
    .join('\n');
}

function sanitizeSingleLine(text: string, redactPaths?: readonly string[]): string {
  const collapsed = text.replace(/\r?\n/g, ' ');
  return sanitizeDiagnosticText(collapsed, redactPaths);
}

/** Formats one finding into the actionable Found / Fix / Retest diagnostic block (REQ-GOV-086, D40ff-008). */
export function formatFindingText(finding: DocRefFinding): string {
  const file = sanitizeSingleLine(toPosix(finding.file));
  const rule = sanitizeSingleLine(finding.rule);
  const found = sanitizeSingleLine(finding.found);
  const fix = sanitizeSingleLine(finding.fix);
  const retest = sanitizeSingleLine(finding.retest);
  return `Found: ${file}:${finding.line} [${rule}] ${found}\nFix: ${fix}\nRetest: ${retest}`;
}

function formatErrorBlock(file: string, line: number, rule: string, found: string, fix: string, retest: string, redactPaths: readonly string[]): string {
  return formatFindingText({
    file: sanitizeSingleLine(toPosix(file), redactPaths),
    line,
    severity: 'error',
    rule: sanitizeSingleLine(rule, redactPaths),
    token: '',
    found: sanitizeSingleLine(found, redactPaths),
    fix: sanitizeSingleLine(fix, redactPaths),
    retest: sanitizeSingleLine(retest, redactPaths),
  });
}

function hasWhitespaceOrControl(text: string): boolean {
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code <= 0x20 || code === 0x7f) return true;
  }
  return /\s/.test(text);
}

function validateDiffRange(range: string): DiffEndpoints | null {
  if (range === '' || hasWhitespaceOrControl(range)) return null;
  let runStart = -1;
  let runLen = 0;
  let runCount = 0;
  for (let i = 0; i < range.length; ) {
    if (range[i] === '.') {
      const start = i;
      while (i < range.length && range[i] === '.') i += 1;
      const len = i - start;
      if (len >= 2) {
        runCount += 1;
        runStart = start;
        runLen = len;
      }
    } else {
      i += 1;
    }
  }
  if (runCount !== 1 || (runLen !== 2 && runLen !== 3)) return null;
  const base = range.slice(0, runStart);
  const head = range.slice(runStart + runLen);
  if (base === '' || head === '') return null;
  if (base.startsWith('-') || head.startsWith('-')) return null;
  if (base.includes('..') || head.includes('..')) return null;
  return { base, head };
}

function isContained(rootReal: string, candidateReal: string): boolean {
  const rel = path.relative(rootReal, candidateReal);
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}

function resolveSafeRoot(rootPath: string): string {
  const resolved = path.resolve(rootPath);
  let real: string;
  try {
    real = fs.realpathSync(resolved);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    throw new DocRefsError(
      3,
      'invalid-root',
      '.',
      `Cannot resolve repository root${code ? ` (${code})` : ''}.`,
      'CLI caller passes a valid existing repository directory via --root <dir> and reruns npm run check:refs.',
      'npm run check:refs -- --help',
    );
  }
  let stat: fs.Stats;
  try {
    stat = fs.statSync(real);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    throw new DocRefsError(
      3,
      'invalid-root',
      '.',
      `Cannot inspect repository root${code ? ` (${code})` : ''}.`,
      'CLI caller checks directory permissions on --root <dir> and reruns npm run check:refs.',
      'npm run check:refs -- --help',
    );
  }
  if (!stat.isDirectory()) {
    throw new DocRefsError(
      3,
      'invalid-root',
      '.',
      'Repository root path is not a directory.',
      'CLI caller passes a directory path to --root <dir> and reruns npm run check:refs.',
      'npm run check:refs -- --help',
    );
  }
  return real;
}

function createFsCaches(rootReal: string): FsCaches {
  return {
    rootReal,
    dirEntries: new Map(),
    dirContainment: new Map(),
    anchors: new Map(),
  };
}

function getDirEntrySet(caches: FsCaches, absDir: string): Set<string> | null {
  if (caches.dirEntries.has(absDir)) return caches.dirEntries.get(absDir) ?? null;
  try {
    const set = new Set(fs.readdirSync(absDir));
    caches.dirEntries.set(absDir, set);
    return set;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'ENOENT' || code === 'ENOTDIR') {
      caches.dirEntries.set(absDir, null);
      return null;
    }
    throw err;
  }
}

function normalizeTargetRel(rootReal: string, rawPath: string): { ok: true; rel: string; segments: string[] } | { ok: false; rel: string; reason: string } {
  const posixRaw = toPosix(rawPath.trim());
  let candidate = posixRaw;
  if (path.isAbsolute(rawPath) || /^[A-Za-z]:\//.test(posixRaw)) {
    const resolved = path.resolve(rawPath);
    const relFromRoot = toPosix(path.relative(rootReal, resolved));
    if (relFromRoot === '' || relFromRoot.startsWith('../') || relFromRoot === '..' || path.isAbsolute(relFromRoot)) {
      return { ok: false, rel: toPosix(rawPath), reason: 'path resolves outside repository root' };
    }
    candidate = relFromRoot;
  }
  const rawSegs = candidate.split('/');
  const segments: string[] = [];
  for (const seg of rawSegs) {
    if (seg === '' || seg === '.') continue;
    if (seg === '..') {
      if (segments.length === 0) {
        return { ok: false, rel: posixRaw, reason: 'relative path traverses outside repository root' };
      }
      segments.pop();
    } else {
      segments.push(seg);
    }
  }
  if (segments.length === 0) {
    return { ok: false, rel: posixRaw || '.', reason: 'empty target path' };
  }
  return { ok: true, rel: segments.join('/'), segments };
}

function checkContainedPath(caches: FsCaches, rawPath: string, opts: { caseSensitive: boolean; allowDirectory: boolean }): ContainmentResult {
  const normalized = normalizeTargetRel(caches.rootReal, rawPath);
  if (!normalized.ok) {
    return { status: 'symlink-escape', rel: normalized.rel, reason: normalized.reason };
  }
  const { rel, segments } = normalized;
  let currentAbs = caches.rootReal;

  // Validate intermediate directories with per-directory caching
  for (let i = 0; i < segments.length - 1; i += 1) {
    const seg = segments[i];
    const dirRel = segments.slice(0, i + 1).join('/');
    if (opts.caseSensitive) {
      const entries = getDirEntrySet(caches, currentAbs);
      if (entries === null || !entries.has(seg)) {
        return { status: 'missing', rel, reason: `directory segment "${seg}" not found with exact case` };
      }
    }
    const cached = caches.dirContainment.get(dirRel);
    if (cached !== undefined) {
      if (!cached.ok) {
        return cached.status === 'missing' ? { status: 'missing', rel, reason: cached.reason } : { status: 'symlink-escape', rel, reason: cached.reason };
      }
      currentAbs = cached.real;
      continue;
    }

    const nextAbs = path.join(currentAbs, seg);
    let st: fs.Stats;
    try {
      st = fs.lstatSync(nextAbs);
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code;
      if (code === 'ENOENT' || code === 'ENOTDIR') {
        caches.dirContainment.set(dirRel, { ok: false, status: 'missing', reason: `directory ${dirRel} does not exist` });
        return { status: 'missing', rel, reason: `directory ${dirRel} does not exist` };
      }
      throw new DocRefsError(
        3,
        'io-error',
        dirRel,
        `Cannot inspect directory ${dirRel}${code ? ` (${code})` : ''}.`,
        `Repository maintainer restores read permissions on ${dirRel} and reruns npm run check:refs.`,
        `npm run check:refs -- ${rel}`,
      );
    }

    if (st.isSymbolicLink()) {
      const reason = `intermediate symlink directory at ${dirRel}`;
      caches.dirContainment.set(dirRel, { ok: false, status: 'symlink-escape', reason });
      return { status: 'symlink-escape', rel, reason };
    }
    if (!st.isDirectory()) {
      const reason = `intermediate non-directory entry at ${dirRel}`;
      caches.dirContainment.set(dirRel, { ok: false, status: 'missing', reason });
      return { status: 'missing', rel, reason };
    }
    let realNext: string;
    try {
      realNext = fs.realpathSync(nextAbs);
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code;
      throw new DocRefsError(
        3,
        'io-error',
        dirRel,
        `Cannot resolve directory ${dirRel}${code ? ` (${code})` : ''}.`,
        `Repository maintainer restores directory readability on ${dirRel} and reruns npm run check:refs.`,
        `npm run check:refs -- ${rel}`,
      );
    }
    if (!isContained(caches.rootReal, realNext)) {
      const reason = `intermediate directory ${dirRel} resolves outside repository root`;
      caches.dirContainment.set(dirRel, { ok: false, status: 'symlink-escape', reason });
      return { status: 'symlink-escape', rel, reason };
    }
    caches.dirContainment.set(dirRel, { ok: true, real: realNext });
    currentAbs = realNext;
  }

  // Validate leaf component
  const leaf = segments[segments.length - 1];
  if (opts.caseSensitive) {
    const entries = getDirEntrySet(caches, currentAbs);
    if (entries === null || !entries.has(leaf)) {
      return { status: 'missing', rel, reason: `target "${leaf}" not found with exact case` };
    }
  }
  const leafAbs = path.join(currentAbs, leaf);
  let leafStat: fs.Stats;
  try {
    leafStat = fs.lstatSync(leafAbs);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'ENOENT' || code === 'ENOTDIR') {
      return { status: 'missing', rel, reason: `target ${rel} does not exist` };
    }
    throw new DocRefsError(
      3,
      'io-error',
      rel,
      `Cannot inspect file ${rel}${code ? ` (${code})` : ''}.`,
      `Repository maintainer restores read permissions on ${rel} and reruns npm run check:refs.`,
      `npm run check:refs -- ${rel}`,
    );
  }

  if (leafStat.isSymbolicLink()) {
    return { status: 'symlink-escape', rel, reason: `symbolic link at ${rel}` };
  }
  const isDir = leafStat.isDirectory();
  if (isDir) {
    if (!opts.allowDirectory) {
      return { status: 'symlink-escape', rel, reason: `non-regular directory entry at ${rel}` };
    }
  } else if (!leafStat.isFile()) {
    return { status: 'symlink-escape', rel, reason: `non-regular file entry at ${rel}` };
  }

  let realLeaf: string;
  try {
    realLeaf = fs.realpathSync(leafAbs);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    throw new DocRefsError(
      3,
      'io-error',
      rel,
      `Cannot resolve path ${rel}${code ? ` (${code})` : ''}.`,
      `Repository maintainer restores readability on ${rel} and reruns npm run check:refs.`,
      `npm run check:refs -- ${rel}`,
    );
  }
  if (!isContained(caches.rootReal, realLeaf)) {
    return { status: 'symlink-escape', rel, reason: `${rel} resolves outside repository root` };
  }
  return { status: 'ok', abs: realLeaf, rel, stat: leafStat, isDir };
}

/**
 * Compares an explicit check:refs target with actual directory entries (`caseSensitive: true`, REQ-GOV-087). Returns
 * the normalized target and its exact on-disk path(s) when at least one segment differs only by ASCII case, so macOS
 * APFS and Windows NTFS cannot resolve `readme.md` to an active `README.md` and bypass its checks. Returns null when
 * every segment matches exactly or no case-insensitive match exists; checkContainedPath then reports containment,
 * symlink and missing-file outcomes.
 */
function findTargetCaseMismatch(caches: FsCaches, rawPath: string): { rel: string; onDisk: string[] } | null {
  const normalized = normalizeTargetRel(caches.rootReal, rawPath);
  if (!normalized.ok) return null;
  const { rel, segments } = normalized;
  const actual: string[] = [];
  let leafMatches: string[] = [];
  let mismatched = false;
  let currentAbs = caches.rootReal;

  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i];
    const isLeaf = i === segments.length - 1;
    const entries = getDirEntrySet(caches, currentAbs);
    if (entries === null) return null;
    let matches: string[];
    if (entries.has(seg)) {
      matches = [seg];
    } else {
      const wanted = asciiLower(seg);
      matches = [...entries].filter((entry) => asciiLower(entry) === wanted).sort(compareByteOrder);
      if (matches.length === 0) return null;
      mismatched = true;
    }
    if (isLeaf) {
      leafMatches = matches;
      break;
    }
    actual.push(matches[0]);

    // Descend only through real directories; symlinked or non-directory components are left to checkContainedPath.
    const nextAbs = path.join(currentAbs, matches[0]);
    let st: fs.Stats;
    try {
      st = fs.lstatSync(nextAbs);
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code;
      if (code === 'ENOENT' || code === 'ENOTDIR') return null;
      const dirRel = actual.join('/');
      throw new DocRefsError(
        3,
        'io-error',
        dirRel,
        `Cannot inspect directory ${dirRel}${code ? ` (${code})` : ''}.`,
        `Repository maintainer restores read permissions on ${dirRel} and reruns npm run check:refs.`,
        `npm run check:refs -- ${rel}`,
      );
    }
    if (!st.isDirectory()) {
      if (!mismatched) return null;
      leafMatches = [segments.slice(i + 1).join('/')];
      break;
    }
    currentAbs = nextAbs;
  }

  if (!mismatched) return null;
  return { rel, onDisk: leafMatches.map((leaf) => [...actual, leaf].join('/')) };
}

function isBinaryFile(absPath: string, rel: string): boolean {
  let fd: number | undefined;
  try {
    fd = fs.openSync(absPath, 'r');
    const probe = Buffer.allocUnsafe(BINARY_PROBE_BYTES);
    const bytesRead = fs.readSync(fd, probe, 0, BINARY_PROBE_BYTES, 0);
    for (let i = 0; i < bytesRead; i += 1) {
      if (probe[i] === 0) return true;
    }
    return false;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    throw new DocRefsError(
      3,
      'io-error',
      rel,
      `Cannot read file ${rel}${code ? ` (${code})` : ''}.`,
      `Repository maintainer restores read permissions on ${rel} and reruns npm run check:refs.`,
      `npm run check:refs -- ${rel}`,
    );
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}

function readUtf8Safe(absPath: string, rel: string): string {
  let buf: Buffer;
  try {
    buf = fs.readFileSync(absPath);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    throw new DocRefsError(
      3,
      'io-error',
      rel,
      `Cannot read file ${rel}${code ? ` (${code})` : ''}.`,
      `Repository maintainer restores read permissions on ${rel} and reruns npm run check:refs.`,
      `npm run check:refs -- ${rel}`,
    );
  }
  if (!isUtf8(buf)) {
    throw new DocRefsError(
      3,
      'invalid-utf8',
      rel,
      `File ${rel} contains invalid UTF-8 byte sequences.`,
      `Repository maintainer re-encodes ${rel} as valid UTF-8 and reruns npm run check:refs -- ${rel}.`,
      `npm run check:refs -- ${rel}`,
    );
  }
  return buf.toString('utf8');
}

// ============================================================================
// .gitattributes linguist-generated=true matcher
// ============================================================================

type GitAttrRule = {
  pattern: string;
  generated: boolean;
};

function loadGeneratedRules(caches: FsCaches): GitAttrRule[] {
  const check = checkContainedPath(caches, '.gitattributes', { caseSensitive: false, allowDirectory: false });
  if (check.status === 'missing') return [];
  if (check.status === 'symlink-escape') {
    throw new DocRefsError(
      3,
      'symlink-escape',
      '.gitattributes',
      `Refusing uncontained or symlinked .gitattributes (${check.reason}).`,
      'Repository maintainer replaces symlinked or non-regular .gitattributes with a regular file inside the repository root and reruns npm run check:refs.',
      'npm run check:refs -- .gitattributes',
    );
  }
  const text = readUtf8Safe(check.abs, '.gitattributes');
  const rules: GitAttrRule[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (trimmed === '' || trimmed.startsWith('#')) continue;
    const parts = trimmed.split(/\s+/);
    if (parts.length < 2) continue;
    const pattern = parts[0].startsWith('/') ? parts[0].slice(1) : parts[0];
    let state: boolean | undefined;
    for (const attr of parts.slice(1)) {
      if (attr === 'linguist-generated=true' || attr === 'linguist-generated') state = true;
      else if (attr === '-linguist-generated' || attr === 'linguist-generated=false' || attr === '!linguist-generated') state = false;
    }
    if (state !== undefined) rules.push({ pattern, generated: state });
  }
  return rules;
}

function matchSimpleGlob(pattern: string, target: string): boolean {
  if (pattern === target) return true;
  if (!pattern.includes('*')) return false;
  if (pattern.endsWith('/**')) {
    const prefix = pattern.slice(0, -3);
    return target.startsWith(`${prefix}/`);
  }
  const hasSlash = pattern.includes('/');
  const subject = hasSlash ? target : target.slice(target.lastIndexOf('/') + 1);
  // Linear wildcard matcher for `*` (no regex backtracking)
  let p = 0;
  let s = 0;
  let starIdx = -1;
  let matchIdx = 0;
  while (s < subject.length) {
    if (p < pattern.length && pattern[p] === '*') {
      starIdx = p;
      matchIdx = s;
      p += 1;
    } else if (p < pattern.length && pattern[p] === subject[s]) {
      p += 1;
      s += 1;
    } else if (starIdx !== -1) {
      p = starIdx + 1;
      matchIdx += 1;
      s = matchIdx;
    } else {
      return false;
    }
  }
  while (p < pattern.length && pattern[p] === '*') p += 1;
  return p === pattern.length;
}

function isLinguistGenerated(rel: string, rules: readonly GitAttrRule[]): boolean {
  let generated = false;
  for (const rule of rules) {
    if (matchSimpleGlob(rule.pattern, rel)) generated = rule.generated;
  }
  return generated;
}

// ============================================================================
// Single-pass O(n) inline code span masker and table row splitter
// ============================================================================

function findInlineCodeSpans(text: string): Array<[number, number]> {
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
  if (runsByLen.size === 0) return [];

  const cursorByLen = new Map<number, number>();
  const spans: Array<[number, number]> = [];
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
        spans.push([start, closeStart + len]);
        i = closeStart + len;
      }
    } else {
      i += 1;
    }
  }
  return spans;
}

function maskInlineCodeSpans(text: string): string {
  const spans = findInlineCodeSpans(text);
  if (spans.length === 0) return text;
  let out = '';
  let pos = 0;
  for (const [start, end] of spans) {
    out += text.slice(pos, start);
    out += ' '.repeat(end - start);
    pos = end;
  }
  out += text.slice(pos);
  return out;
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

// ============================================================================
// Exemption predicates (REQ-GOV-087, REQ-GOV-088, REQ-GOV-089, REQ-GOV-094)
// ============================================================================

// Active index and directory-guide basenames that stay checked inside archive trees, matched ASCII case-insensitively
// (REQ-GOV-087, D1062-008, P17).
const ACTIVE_ARCHIVE_TREE_BASENAMES: ReadonlySet<string> = new Set(['readme.md', 'agents.md', 'claude.md']);

// Flat single-level tool-evaluation snapshots with a case-sensitive `.md` extension (REQ-GOV-087, D1062-008).
const FLAT_TOOL_EVALUATION_RE = /^docs\/engineering\/tool-evaluations\/[^/]+\.md$/;

function asciiLower(text: string): string {
  return text.replace(/[A-Z]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) + 32));
}

function isActiveArchiveTreeBasename(rel: string): boolean {
  return ACTIVE_ARCHIVE_TREE_BASENAMES.has(asciiLower(rel.slice(rel.lastIndexOf('/') + 1)));
}

function isImmutableArchive(rel: string): boolean {
  if (/^docs\/engineering\/rfcs\/[^/]+-history\.md$/.test(rel)) return true;
  if (/^docs\/[^/]+-history\.md$/.test(rel)) return true;
  if (rel === 'docs/research/README-history.md') return true;
  if (rel === 'docs/engineering/tool-evaluations/README-history.md') return true;
  if (rel.startsWith('docs/progress-history/')) return true;
  if (rel.startsWith('docs/plans/completed/')) return true;
  if (rel === 'docs/engineering/357-baseline.md' || rel === 'docs/engineering/357-consolidation-report.md') return true;
  if (rel.startsWith('docs/engineering/reviews/')) return true;
  // Nested docs/engineering/tool-evaluations/<subdir>/... paths stay active.
  if (FLAT_TOOL_EVALUATION_RE.test(rel) && !isActiveArchiveTreeBasename(rel)) return true;
  if (rel.startsWith('docs/research/') && !isActiveArchiveTreeBasename(rel)) return true;
  return false;
}

function isNonRfcChangelogFile(rel: string): boolean {
  if (rel === 'docs/decisions.md') return true;
  if (rel === 'docs/research/README.md') return true;
  if (rel === 'docs/engineering/tool-evaluations/README.md') return true;
  if (/^docs\/plans\/[^/]+\.md$/.test(rel)) return true;
  if (/^agents\/prompts\/[^/]+\.md$/.test(rel)) return true;
  return false;
}

function isShorthandExemptPath(rel: string): boolean {
  return rel.startsWith('docs/plans/') || rel.startsWith('docs/research/');
}

function isFullClosedExemptFile(rel: string, registry: GovernanceRegistry): boolean {
  if (rel === 'rfcs/TEMPLATE.md') return true;
  if (registry.exemptSupplementFiles.has(rel)) return true;
  const rfcMatch = /^rfcs\/(\d{4})-.*\.md$/.exec(rel);
  if (rfcMatch) {
    const meta = registry.rfcsByNum.get(rfcMatch[1]);
    if (meta !== undefined && (meta.status === 'Rejected' || meta.status === 'Superseded')) return true;
  }
  return false;
}

function isCodeTreePath(rel: string): boolean {
  return rel.startsWith('packages/') || rel.startsWith('apps/') || rel.startsWith('tools/') || rel.startsWith('fixtures/synthetic/generators/');
}

function isGuideMarkdown(rel: string): boolean {
  return rel === 'AGENTS.md' || rel === 'CLAUDE.md' || rel.endsWith('/AGENTS.md') || rel.endsWith('/CLAUDE.md');
}

function isActiveAuditCandidate(rel: string): boolean {
  if (RETIRED_CSV_PATH_RE.test(rel)) return true;
  if (rel === 'docs/features.json') return true;
  if (rel === 'README.md' || isGuideMarkdown(rel)) return true;
  if (rel.startsWith('rfcs/') || rel.startsWith('docs/') || rel.startsWith('agents/')) return true;
  if (isCodeTreePath(rel)) return isTsFile(rel);
  return false;
}

function isTsFile(rel: string): boolean {
  return rel.endsWith('.ts') || rel.endsWith('.tsx') || rel.endsWith('.mts') || rel.endsWith('.cts');
}

function isTestFile(rel: string): boolean {
  return rel.endsWith('.test.ts') || rel.endsWith('.test.tsx');
}

function isMarkdownFile(rel: string): boolean {
  return rel.endsWith('.md');
}

// ============================================================================
// Canonical registry loader (loaded once per run)
// ============================================================================

function parseReservedReadmeEntries(readmeText: string): {
  reservedRfcs: Set<string>;
  reservedReqRangeStarts: Set<string>;
  reservedReqEndToStarts: Map<string, Set<string>>;
} {
  const reservedRfcs = new Set<string>();
  const reservedReqRangeStarts = new Set<string>();
  const reservedReqEndToStarts = new Map<string, Set<string>>();
  const addBoundedRange = (startId: string, endId: string): void => {
    reservedReqRangeStarts.add(startId);
    const starts = reservedReqEndToStarts.get(endId);
    if (starts === undefined) reservedReqEndToStarts.set(endId, new Set([startId]));
    else starts.add(startId);
  };
  const lines = readmeText.split(/\r?\n/);

  let fence: [string, number] | null = null;
  let state: 'seek' | 'section' | 'table' = 'seek';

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
    if (/^##\s+requirement\s+id\s+ranges\b/i.test(trimmed)) {
      state = 'section';
      continue;
    }
    if (state !== 'seek' && /^##\s+/.test(trimmed)) break;
    if (state === 'seek') continue;

    // Collect any RFC-NNNN cited inside the Requirement ID ranges section
    for (const rm of line.matchAll(/\bRFC-(\d{4})\b/g)) {
      reservedRfcs.add(rm[1]);
    }

    if (state === 'section' && trimmed.startsWith('|')) {
      const hdr = splitTableRow(line).map((c) => c.toLowerCase());
      const nextLine = (lines[i + 1] ?? '').trim();
      if (hdr.length >= 2 && hdr[0] === 'range' && hdr[1] === 'rfc' && /^\|\s*:?-{3,}/.test(nextLine)) {
        state = 'table';
        i += 1;
      }
      continue;
    }
    if (state === 'table' && !trimmed.startsWith('|')) {
      state = 'section';
      continue;
    }
    if (state === 'table') {
      const cells = splitTableRow(line);
      if (cells.length < 2) continue;
      const rfcNumMatch = /^(\d{4})\b/.exec(cells[1]);
      if (rfcNumMatch) reservedRfcs.add(rfcNumMatch[1]);

      let area = '';
      const rawParts = cells[0].replaceAll('`', '').split(',');
      for (const rawPart of rawParts) {
        const part = rawPart.trim();
        const mTo = /^REQ-([A-Z]+)-(\d+)\s+to\s+(?:REQ-([A-Z]+)-)?(\d+)$/i.exec(part);
        const mAndUp = /^REQ-([A-Z]+)-(\d+)\s+and\s+up$/i.exec(part);
        const mDash = /^REQ-([A-Z]+)-(\d+)\s*[\u2013-]\s*(?:REQ-([A-Z]+)-)?(\d+)$/i.exec(part);
        const mCont = /^(\d+)(?:\s+to\s+|\s*[\u2013-]\s*)(\d+)$/i.exec(part);
        if (mTo) {
          area = mTo[1].toUpperCase();
          const startId = `REQ-${area}-${mTo[2]}`;
          const endArea = (mTo[3] ?? area).toUpperCase();
          if (endArea === area) addBoundedRange(startId, `REQ-${endArea}-${mTo[4]}`);
          else reservedReqRangeStarts.add(startId);
        } else if (mAndUp) {
          area = mAndUp[1].toUpperCase();
          reservedReqRangeStarts.add(`REQ-${area}-${mAndUp[2]}`);
        } else if (mDash) {
          area = mDash[1].toUpperCase();
          const startId = `REQ-${area}-${mDash[2]}`;
          const endArea = (mDash[3] ?? area).toUpperCase();
          if (endArea === area) addBoundedRange(startId, `REQ-${endArea}-${mDash[4]}`);
          else reservedReqRangeStarts.add(startId);
        } else if (mCont && area !== '') {
          addBoundedRange(`REQ-${area}-${mCont[1]}`, `REQ-${area}-${mCont[2]}`);
        }
      }
    }
  }

  return { reservedRfcs, reservedReqRangeStarts, reservedReqEndToStarts };
}

function parseDefinedPrinciples(markdown: string): Set<string> {
  const defined = new Set<string>();
  const lines = markdown.split(/\r?\n/);
  let fence: [string, number] | null = null;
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
    const pm = /^-\s+\*\*(P[1-9]\d*)\b/.exec(line);
    if (pm) defined.add(pm[1]);
  }
  return defined;
}

function extractDirectReqSuccessors(reqText: string): string[] {
  const m = /^Superseded by\b([^.(\n]*)/i.exec(reqText.trim());
  const slice = m ? m[1] : reqText;
  const ids: string[] = [];
  const add = (id: string): void => {
    if (!ids.includes(id)) ids.push(id);
  };
  for (const hit of slice.matchAll(/\bREQ-[A-Z]+-\d+\b/g)) {
    add(hit[0]);
    // #477: bare three-digit numbers continuing the comma or `and` list name IDs of the same area, as
    // governance-sync.ts extractSupersededByReqs resolves them. Range tails are stepped over (their interiors and ends
    // are not direct successors); a tail carrying its own `REQ-<AREA>-` end hands the following numbers to that area.
    let area = hit[0].slice(0, hit[0].lastIndexOf('-'));
    let rest = slice.slice((hit.index ?? 0) + hit[0].length);
    const stepOverRange = (): void => {
      const tail = REQ_ANCHOR_RANGE_TAIL_RE.exec(rest);
      if (tail === null) return;
      if (tail[1] !== undefined) area = tail[1];
      rest = rest.slice(tail[0].length);
    };
    stepOverRange();
    for (let c = REQ_CONTINUATION_RE.exec(rest); c !== null; c = REQ_CONTINUATION_RE.exec(rest)) {
      add(`${area}-${c[1]}`);
      rest = rest.slice(c[0].length);
      stepOverRange();
    }
  }
  return ids;
}

function loadGovernanceRegistry(caches: FsCaches, redactPaths: readonly string[]): GovernanceRegistry {
  const decisionsById = new Map<string, DecisionRow>();
  const decisionActiveSuccessor = new Map<string, string | null>();
  const decisionSchemaFindings: DocRefFinding[] = [];
  const definedPrinciples = new Set<string>();
  const rfcsByNum = new Map<string, RfcMeta>();
  const rfcActiveSuccessors = new Map<string, string[]>();
  const reservedRfcs = new Set<string>();
  const reservedReqRangeStarts = new Set<string>();
  const reservedReqEndToStarts = new Map<string, Set<string>>();
  const reqsById = new Map<string, ReqMeta>();
  const exemptSupplementFiles = new Set<string>();
  const crossRfcFindingsByFile = new Map<string, DocRefFinding[]>();
  const featuresById = new Map<string, FeatureEntry>();
  const featureActiveSuccessors = new Map<string, string[]>();
  const featureSchemaFindings: DocRefFinding[] = [];

  // 1. Decisions (docs/decisions.md)
  const decCheck = checkContainedPath(caches, 'docs/decisions.md', { caseSensitive: false, allowDirectory: false });
  if (decCheck.status === 'ok' && decCheck.stat.size <= DECISIONS_MAX_BYTES) {
    const decText = readUtf8Safe(decCheck.abs, 'docs/decisions.md');
    const parsedDec = parseDecisions(decText, 'docs/decisions.md');
    for (const row of parsedDec.rows) {
      if (row.id !== '' && !decisionsById.has(row.id)) decisionsById.set(row.id, row);
    }
    for (const d of parsedDec.diagnostics) {
      decisionSchemaFindings.push({
        file: 'docs/decisions.md',
        line: d.line,
        severity: 'error',
        rule: 'decision-schema',
        token: d.rowId,
        found: sanitizeSingleLine(d.message, redactPaths),
        fix: sanitizeSingleLine(`${d.owner}: ${d.fix}`, redactPaths),
        retest: 'npm run check:refs -- docs/decisions.md',
      });
    }
    for (const row of parsedDec.rows) {
      if (row.supersededBy === '') {
        decisionActiveSuccessor.set(row.id, null);
        continue;
      }
      const seen = new Set<string>([row.id]);
      let cur = decisionsById.get(row.supersededBy);
      let active: string | null = null;
      while (cur !== undefined && !seen.has(cur.id)) {
        seen.add(cur.id);
        if (cur.supersededBy === '') {
          active = cur.id;
          break;
        }
        cur = decisionsById.get(cur.supersededBy);
      }
      decisionActiveSuccessor.set(row.id, active);
    }
  }

  // 2. Principles (docs/design-principles.md)
  const dpCheck = checkContainedPath(caches, 'docs/design-principles.md', { caseSensitive: false, allowDirectory: false });
  if (dpCheck.status === 'ok' && dpCheck.stat.size <= ACTIVE_TEXT_MAX_BYTES) {
    const dpText = readUtf8Safe(dpCheck.abs, 'docs/design-principles.md');
    for (const p of parseDefinedPrinciples(dpText)) definedPrinciples.add(p);
  }

  // 3. Reserved RFCs and REQ-* range starts (rfcs/README.md)
  const readmeCheck = checkContainedPath(caches, 'rfcs/README.md', { caseSensitive: false, allowDirectory: false });
  if (readmeCheck.status === 'ok' && readmeCheck.stat.size <= ACTIVE_TEXT_MAX_BYTES) {
    const readmeText = readUtf8Safe(readmeCheck.abs, 'rfcs/README.md');
    const parsedReadme = parseReservedReadmeEntries(readmeText);
    for (const r of parsedReadme.reservedRfcs) reservedRfcs.add(r);
    for (const s of parsedReadme.reservedReqRangeStarts) reservedReqRangeStarts.add(s);
    for (const [endId, starts] of parsedReadme.reservedReqEndToStarts.entries()) {
      const existing = reservedReqEndToStarts.get(endId);
      if (existing === undefined) {
        reservedReqEndToStarts.set(endId, new Set(starts));
      } else {
        for (const s of starts) existing.add(s);
      }
    }
  }

  // 4. RFCs and requirements (rfcs/NNNN-*.md via trace.ts parseRfcs + frontmatter.ts + rfcs.ts)
  const rfcsDirCheck = checkContainedPath(caches, 'rfcs', { caseSensitive: false, allowDirectory: true });
  if (rfcsDirCheck.status === 'ok' && rfcsDirCheck.isDir) {
    const rfcDocs = parseRfcs(caches.rootReal);
    const crossInputs: CrossRfcInput[] = [];
    const fmByNum = new Map<string, ParsedFrontmatter>();

    for (const doc of rfcDocs) {
      const rfcCheck = checkContainedPath(caches, doc.file, { caseSensitive: false, allowDirectory: false });
      const stem = path.posix.basename(doc.file, '.md');
      let supersededBy: string[] = [];

      if (rfcCheck.status === 'ok' && rfcCheck.stat.size <= ACTIVE_TEXT_MAX_BYTES) {
        const rawBuf = fs.readFileSync(rfcCheck.abs);
        const rawText = isUtf8(rawBuf) ? rawBuf.toString('utf8') : '';
        if (rawText.startsWith('---\n') || rawText.startsWith('---\r\n')) {
          const fmRes = parseFrontmatter(rawBuf, { file: doc.file, filenameRfc: doc.num });
          if (fmRes.ok) {
            fmByNum.set(doc.num, fmRes.frontmatter);
            supersededBy = [...fmRes.frontmatter.superseded_by];
            crossInputs.push({ file: doc.file, filenameRfc: doc.num, frontmatter: fmRes.frontmatter, warnings: fmRes.warnings });
          }
        } else {
          const legacySup = /^-\s+Superseded\s+by:\s*(.+)$/im.exec(rawText);
          if (legacySup) {
            for (const m of legacySup[1].matchAll(/\bRFC-(\d{4})\b/g)) {
              if (!supersededBy.includes(m[1])) supersededBy.push(m[1]);
            }
          }
        }
      }

      rfcsByNum.set(doc.num, { num: doc.num, file: doc.file, stem, status: doc.status, supersededBy });
      for (const req of doc.reqs) {
        const isSup = req.superseded || doc.status === 'Rejected' || doc.status === 'Superseded';
        if (!reqsById.has(req.id)) {
          reqsById.set(req.id, {
            def: req,
            rfcStatus: doc.status,
            superseded: isSup,
            activeSuccessors: [],
          });
        }
      }
    }

    // Resolve transitive active RFC successors
    for (const [num, meta] of rfcsByNum.entries()) {
      if (meta.status !== 'Superseded') continue;
      const visited = new Set<string>([num]);
      const queue = [...meta.supersededBy];
      const active: string[] = [];
      while (queue.length > 0) {
        const nextNum = queue.shift();
        if (nextNum === undefined || visited.has(nextNum)) continue;
        visited.add(nextNum);
        const target = rfcsByNum.get(nextNum);
        if (target === undefined) continue;
        if (target.status === 'Superseded') {
          for (const s of target.supersededBy) queue.push(s);
        } else if (target.status !== 'Rejected') {
          active.push(`RFC-${target.num}`);
        }
      }
      rfcActiveSuccessors.set(num, active.sort(compareByteOrder));
    }

    // Resolve transitive active REQ-* successors
    const directReqSucc = new Map<string, string[]>();
    for (const [id, meta] of reqsById.entries()) {
      if (meta.def.superseded) {
        directReqSucc.set(id, extractDirectReqSuccessors(meta.def.text));
      }
    }
    for (const [id, meta] of reqsById.entries()) {
      if (!meta.superseded) continue;
      const visited = new Set<string>([id]);
      const queue = [...(directReqSucc.get(id) ?? [])];
      const active: string[] = [];
      while (queue.length > 0) {
        const nextId = queue.shift();
        if (nextId === undefined || visited.has(nextId)) continue;
        visited.add(nextId);
        const target = reqsById.get(nextId);
        if (target === undefined) continue;
        if (target.superseded) {
          for (const s of directReqSucc.get(nextId) ?? []) queue.push(s);
        } else {
          active.push(target.def.id);
        }
      }
      meta.activeSuccessors = active.sort(compareByteOrder);
    }

    // Cross-RFC structural checks (REQ-GOV-062, REQ-GOV-089(c))
    if (crossInputs.length > 0) {
      const crossRes = validateCrossRfcs(crossInputs);
      for (const d of crossRes.diagnostics) {
        const list = crossRfcFindingsByFile.get(d.file) ?? [];
        list.push({
          file: d.file,
          line: fmByNum.get(d.rfc)?.keyLines.get('requires') ?? 1,
          severity: 'error',
          rule: 'rfc-requires-retired',
          token: d.targetRfc !== undefined ? `RFC-${d.targetRfc}` : `RFC-${d.rfc}`,
          found: sanitizeSingleLine(d.message, redactPaths),
          fix: sanitizeSingleLine(`${d.owner}: ${d.fix}`, redactPaths),
          retest: `npm run check:refs -- ${d.file}`,
        });
        crossRfcFindingsByFile.set(d.file, list);
      }
    }

    // Collect companion supplements belonging to Rejected or Superseded RFCs
    const supDirCheck = checkContainedPath(caches, 'docs/engineering/rfcs', { caseSensitive: false, allowDirectory: true });
    if (supDirCheck.status === 'ok' && supDirCheck.isDir) {
      const retiredStems = new Set<string>();
      for (const meta of rfcsByNum.values()) {
        if (meta.status === 'Rejected' || meta.status === 'Superseded') {
          retiredStems.add(`${meta.stem}-`);
        }
      }
      if (retiredStems.size > 0) {
        const entries = getDirEntrySet(caches, supDirCheck.abs);
        if (entries !== null) {
          for (const name of entries) {
            if (!name.endsWith('.md') || isMacosMetadata(name)) continue;
            for (const prefix of retiredStems) {
              if (name.startsWith(prefix)) {
                exemptSupplementFiles.add(`docs/engineering/rfcs/${name}`);
                break;
              }
            }
          }
        }
      }
    }
  }

  // 5. Features (docs/features.json)
  const featCheck = checkContainedPath(caches, 'docs/features.json', { caseSensitive: false, allowDirectory: false });
  if (featCheck.status === 'ok' && featCheck.stat.size <= ACTIVE_TEXT_MAX_BYTES) {
    const featText = readUtf8Safe(featCheck.abs, 'docs/features.json');
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(featText);
    } catch {
      featureSchemaFindings.push({
        file: 'docs/features.json',
        line: 1,
        severity: 'error',
        rule: 'feature-schema',
        token: 'docs/features.json',
        found: 'docs/features.json is not valid JSON.',
        fix: 'Feature owner repairs JSON syntax in docs/features.json and reruns npm run check:refs -- docs/features.json.',
        retest: 'npm run check:refs -- docs/features.json',
      });
    }
    if (parsedJson !== undefined) {
      const rawFeatures = isObject(parsedJson) && Array.isArray(parsedJson.features) ? parsedJson.features : null;
      if (rawFeatures === null) {
        featureSchemaFindings.push({
          file: 'docs/features.json',
          line: 1,
          severity: 'error',
          rule: 'feature-schema',
          token: 'features',
          found: 'docs/features.json must contain a top-level "features" array.',
          fix: 'Feature owner restores the top-level "features" array in docs/features.json and reruns npm run check:refs -- docs/features.json.',
          retest: 'npm run check:refs -- docs/features.json',
        });
      } else {
        const reqCtx = new Map<string, { rfcStatus: RfcStatus; superseded: boolean }>();
        for (const [id, meta] of reqsById.entries()) {
          reqCtx.set(id, { rfcStatus: meta.rfcStatus, superseded: meta.def.superseded });
        }
        const decCtx = new Map<string, { active: boolean }>();
        for (const [id, row] of decisionsById.entries()) {
          decCtx.set(id, { active: row.supersededBy === '' });
        }
        const schemaCtx: FeatureSchemaContext = { requirements: reqCtx, decisions: decCtx };
        const validated = validateFeaturesSchema(rawFeatures, schemaCtx);
        for (const entry of validated.entries) {
          featuresById.set(entry.id, entry);
        }
        for (const d of validated.diagnostics) {
          const line = d.featureId !== undefined ? findFeatureLine(featText, d.featureId) : 1;
          featureSchemaFindings.push({
            file: 'docs/features.json',
            line,
            severity: 'error',
            rule: 'feature-schema',
            token: d.featureId ?? d.field ?? 'docs/features.json',
            found: sanitizeSingleLine(d.message, redactPaths),
            fix: sanitizeSingleLine(`${d.owner}: ${d.fix}`, redactPaths),
            retest: 'npm run check:refs -- docs/features.json',
          });
        }
        // Resolve transitive active feature successors
        for (const entry of validated.entries) {
          if (entry.status !== 'superseded' || entry.supersededBy === undefined) continue;
          const visited = new Set<string>([entry.id]);
          const queue = [...entry.supersededBy];
          const active: string[] = [];
          while (queue.length > 0) {
            const nextId = queue.shift();
            if (nextId === undefined || visited.has(nextId)) continue;
            visited.add(nextId);
            const target = featuresById.get(nextId);
            if (target === undefined) continue;
            if (target.status === 'superseded' && target.supersededBy !== undefined) {
              for (const s of target.supersededBy) queue.push(s);
            } else if (target.status === 'passing' || target.status === 'failing') {
              active.push(target.id);
            }
          }
          featureActiveSuccessors.set(entry.id, active.sort(compareByteOrder));
        }
      }
    }
  }

  return {
    decisionsById,
    decisionActiveSuccessor,
    decisionSchemaFindings,
    definedPrinciples,
    rfcsByNum,
    rfcActiveSuccessors,
    reservedRfcs,
    reservedReqRangeStarts,
    reservedReqEndToStarts,
    reqsById,
    exemptSupplementFiles,
    crossRfcFindingsByFile,
    featuresById,
    featureActiveSuccessors,
    featureSchemaFindings,
  };
}

function findFeatureLine(jsonText: string, featureId: string): number {
  const lines = jsonText.split(/\r?\n/);
  const needle = `"${featureId}"`;
  for (let i = 0; i < lines.length; i += 1) {
    if (lines[i].includes('"id"') && lines[i].includes(needle)) return i + 1;
  }
  return 1;
}

// ============================================================================
// Waiver directive parser and matcher (REQ-GOV-085)
// ============================================================================

function parseWaiverBody(line: number, rawBody: string, redactPaths: readonly string[]): WaiverDirective | null {
  const trimmed = rawBody.trim();
  const idx = trimmed.indexOf('check-refs-allow:');
  if (idx === -1) return null;
  if (idx !== 0) {
    return {
      line,
      rawBody,
      valid: false,
      token: 'check-refs-allow',
      reason: '',
      errorDetail: 'malformed check-refs-allow directive (must start the comment body)',
    };
  }
  const rest = trimmed.slice('check-refs-allow:'.length).trim();
  const sepMatch = /\s+(?:\u2014|--)\s+/.exec(rest);
  if (sepMatch === null) {
    return {
      line,
      rawBody,
      valid: false,
      token: rest || 'check-refs-allow',
      reason: '',
      errorDetail: 'malformed check-refs-allow syntax (expected "check-refs-allow: <token> \u2014 <reason>")',
    };
  }
  const rawToken = rest.slice(0, sepMatch.index).trim();
  const rawReason = rest.slice(sepMatch.index + sepMatch[0].length).trim();

  // Fail closed on any REQ-HRN-108 disallowed code point before empty, wildcard, placeholder, or length checks (REQ-GOV-085, P10).
  const badTokenCp = findDisallowedCodePoint(rawToken);
  if (badTokenCp !== undefined) {
    return {
      line,
      rawBody,
      valid: false,
      token: sanitizeSingleLine(rawToken, redactPaths) || 'check-refs-allow',
      reason: '',
      errorDetail: `waiver token contains disallowed RFC-0007 REQ-HRN-108 code point ${badTokenCp.hex}`,
    };
  }
  const badReasonCp = findDisallowedCodePoint(rawReason);
  if (badReasonCp !== undefined) {
    return {
      line,
      rawBody,
      valid: false,
      token: sanitizeSingleLine(rawToken, redactPaths) || 'check-refs-allow',
      reason: '',
      errorDetail: `waiver reason contains disallowed RFC-0007 REQ-HRN-108 code point ${badReasonCp.hex}`,
    };
  }

  const token = stripDisallowedCodePoints(rawToken).trim();
  const reason = stripDisallowedCodePoints(rawReason).trim();
  if (token === '') {
    return {
      line,
      rawBody,
      valid: false,
      token: 'check-refs-allow',
      reason: '',
      errorDetail: 'missing concrete token in check-refs-allow directive',
    };
  }
  if (token.includes('*')) {
    return {
      line,
      rawBody,
      valid: false,
      token: sanitizeSingleLine(token, redactPaths),
      reason: sanitizeSingleLine(reason, redactPaths),
      errorDetail: `wildcard waiver target "${token}" is disallowed`,
    };
  }
  if (isPlaceholderText(reason)) {
    return {
      line,
      rawBody,
      valid: false,
      token: sanitizeSingleLine(token, redactPaths),
      reason: sanitizeSingleLine(reason, redactPaths),
      errorDetail: 'waiver reason cannot be blank or a placeholder token',
    };
  }
  const nonWsLen = reason.replace(/\s+/g, '').length;
  if (nonWsLen < 10) {
    return {
      line,
      rawBody,
      valid: false,
      token: sanitizeSingleLine(token, redactPaths),
      reason: sanitizeSingleLine(reason, redactPaths),
      errorDetail: `waiver reason has ${nonWsLen} non-whitespace characters (minimum 10)`,
    };
  }
  return {
    line,
    rawBody,
    valid: true,
    token: sanitizeSingleLine(token, redactPaths),
    reason: sanitizeSingleLine(reason, redactPaths),
  };
}

function tokenMatchesFinding(waiverToken: string, finding: DocRefFinding): boolean {
  if (finding.token === waiverToken) return true;
  if (finding.rule === 'retired-csv-link' || finding.rule === 'broken-link' || finding.rule === 'broken-anchor') {
    if (finding.token.endsWith(`/${waiverToken}`) || finding.token.split('#')[0] === waiverToken) return true;
  }
  return false;
}

function applyWaivers(
  file: string,
  waivers: readonly WaiverDirective[],
  findings: DocRefFinding[],
  activeWaivers: DocRefActiveWaiver[],
  redactPaths: readonly string[],
): DocRefFinding[] {
  if (waivers.length === 0) return findings;
  const suppressedIndices = new Set<number>();
  const waiverErrors: DocRefFinding[] = [];
  const retest = `npm run check:refs -- ${file}`;

  for (const w of waivers) {
    if (!w.valid) {
      waiverErrors.push({
        file,
        line: w.line,
        severity: 'error',
        rule: 'invalid-waiver',
        token: sanitizeSingleLine(w.token, redactPaths),
        found: sanitizeSingleLine(w.errorDetail ?? 'invalid check-refs-allow waiver.', redactPaths),
        fix: `Document author repairs or removes the check-refs-allow comment on line ${w.line} of ${file} (concrete non-wildcard token and >= 10-char non-placeholder reason).`,
        retest,
      });
      continue;
    }

    // Check explicit non-waivable token patterns or matching non-waivable findings on line or line + 1
    let hitNonWaivableRule: string | null = null;
    const matchedWaivableIndices: number[] = [];

    for (let idx = 0; idx < findings.length; idx += 1) {
      const f = findings[idx];
      if (f.line !== w.line && f.line !== w.line + 1) continue;
      if (!tokenMatchesFinding(w.token, f)) continue;
      if (WAIVABLE_RULES.has(f.rule)) {
        matchedWaivableIndices.push(idx);
      } else {
        hitNonWaivableRule = f.rule;
      }
    }

    if (hitNonWaivableRule !== null || /^RFIs?\s+/.test(w.token) || /357-[^/]+\.csv$/.test(w.token)) {
      const targetRule = hitNonWaivableRule ?? (/^RFIs?\s+/.test(w.token) ? 'rfi-citation' : 'retired-csv-link');
      waiverErrors.push({
        file,
        line: w.line,
        severity: 'error',
        rule: 'invalid-waiver',
        token: w.token,
        found: `waiver targets non-waivable rule "${targetRule}" for "${w.token}".`,
        fix: `Document author removes the check-refs-allow comment on line ${w.line} of ${file} and resolves the underlying ${targetRule} defect directly.`,
        retest,
      });
      continue;
    }

    if (matchedWaivableIndices.length === 0) {
      waiverErrors.push({
        file,
        line: w.line,
        severity: 'error',
        rule: 'stale-waiver',
        token: w.token,
        found: `stale waiver for "${w.token}" matches zero waivable findings on lines ${w.line}–${w.line + 1}.`,
        fix: `Document author removes the stale check-refs-allow comment on line ${w.line} of ${file}.`,
        retest,
      });
      continue;
    }

    for (const idx of matchedWaivableIndices) suppressedIndices.add(idx);
    activeWaivers.push({
      file,
      line: w.line,
      reason: w.reason,
      token: w.token,
    });
  }

  const remaining = findings.filter((_, idx) => !suppressedIndices.has(idx));
  return [...remaining, ...waiverErrors];
}

// ============================================================================
// Anchor extraction & offline relative link checking (REQ-GOV-089(a), REQ-GOV-055)
// ============================================================================

function githubSlug(heading: string): string {
  return heading
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-');
}

function getMarkdownAnchors(caches: FsCaches, targetRel: string, targetAbs: string): AnchorLookupResult {
  const cached = caches.anchors.get(targetRel);
  if (cached !== undefined) return cached;

  const maxCap = targetRel === 'docs/decisions.md' ? DECISIONS_MAX_BYTES : ACTIVE_TEXT_MAX_BYTES;
  let statSize: number;
  try {
    statSize = fs.statSync(targetAbs).size;
  } catch {
    const empty: AnchorLookupResult = { status: 'ok', anchors: new Set<string>() };
    caches.anchors.set(targetRel, empty);
    return empty;
  }
  if (statSize > maxCap) {
    const tooLarge: AnchorLookupResult = { status: 'too-large', size: statSize, maxCap };
    caches.anchors.set(targetRel, tooLarge);
    return tooLarge;
  }

  const anchors = new Set<string>();
  const slugCounts = new Map<string, number>();
  let text = '';
  try {
    const buf = fs.readFileSync(targetAbs);
    if (buf.length > maxCap) {
      const tooLarge: AnchorLookupResult = { status: 'too-large', size: buf.length, maxCap };
      caches.anchors.set(targetRel, tooLarge);
      return tooLarge;
    }
    if (isUtf8(buf)) text = buf.toString('utf8');
  } catch {
    const empty: AnchorLookupResult = { status: 'ok', anchors };
    caches.anchors.set(targetRel, empty);
    return empty;
  }

  const lines = text.split(/\r?\n/);
  let fence: [string, number] | null = null;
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
    const hm = /^ {0,3}#{1,6}[ \t]+(.+?)(?:[ \t]+#+[ \t]*)?$/.exec(line);
    if (hm) {
      const headingText = hm[1].trim();
      const baseSlug = githubSlug(headingText);
      if (baseSlug !== '') {
        const prev = slugCounts.get(baseSlug) ?? 0;
        anchors.add(prev === 0 ? baseSlug : `${baseSlug}-${prev}`);
        slugCounts.set(baseSlug, prev + 1);
      }
      const perm = PERMANENT_H2_ID_RE.exec(headingText);
      if (perm) anchors.add(perm[1].toLowerCase());
    }
    for (const am of line.matchAll(/<a\s+[^>]*(?:id|name)=["']([^"']+)["']/gi)) {
      anchors.add(am[1].toLowerCase());
    }
  }

  const result: AnchorLookupResult = { status: 'ok', anchors };
  caches.anchors.set(targetRel, result);
  return result;
}

/** Single-pass O(n) inline and reference-definition Markdown link href extractor. */
function extractMarkdownHrefs(noCodeLine: string): string[] {
  const hrefs: string[] = [];
  const refDef = /^\s{0,3}\[[^\]]+\]:\s*(?:<([^>]+)>|(\S+))/.exec(noCodeLine);
  if (refDef) {
    const href = (refDef[1] ?? refDef[2] ?? '').trim();
    if (href !== '') hrefs.push(href);
    return hrefs;
  }

  if (!noCodeLine.includes('](')) return hrefs;
  for (let i = 0; i < noCodeLine.length; i += 1) {
    if (noCodeLine[i] === '\\' && i + 1 < noCodeLine.length) {
      i += 1;
      continue;
    }
    if (noCodeLine[i] === ']' && noCodeLine[i + 1] === '(') {
      let j = i + 2;
      while (j < noCodeLine.length && noCodeLine[j] === ' ') j += 1;
      if (j >= noCodeLine.length) break;
      if (noCodeLine[j] === '<') {
        const closeAngle = noCodeLine.indexOf('>', j + 1);
        if (closeAngle !== -1) {
          const href = noCodeLine.slice(j + 1, closeAngle).trim();
          if (href !== '') hrefs.push(href);
          i = closeAngle;
        }
        continue;
      }
      let depth = 1;
      const start = j;
      let end = -1;
      while (j < noCodeLine.length) {
        const ch = noCodeLine[j];
        if (ch === '\\' && j + 1 < noCodeLine.length) {
          j += 2;
          continue;
        }
        if (ch === '(') depth += 1;
        else if (ch === ')') {
          depth -= 1;
          if (depth === 0) {
            end = j;
            break;
          }
        }
        j += 1;
      }
      if (end !== -1) {
        const rawInner = noCodeLine.slice(start, end).trim();
        const spaceIdx = rawInner.search(/\s/);
        const href = spaceIdx === -1 ? rawInner : rawInner.slice(0, spaceIdx);
        if (href !== '') hrefs.push(href);
        i = end;
      }
    }
  }
  return hrefs;
}

function checkRelativeHref(
  caches: FsCaches,
  sourceRel: string,
  line: number,
  rawHref: string,
  isArchive: boolean,
  findings: DocRefFinding[],
  redactPaths: readonly string[],
): void {
  const trimmed = rawHref.trim();
  if (trimmed === '' || /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) return;

  const hashIdx = trimmed.indexOf('#');
  const rawFilePart = hashIdx === -1 ? trimmed : trimmed.slice(0, hashIdx);
  const rawFrag = hashIdx === -1 ? undefined : trimmed.slice(hashIdx + 1);
  const queryIdx = rawFilePart.indexOf('?');
  const filePartEncoded = queryIdx === -1 ? rawFilePart : rawFilePart.slice(0, queryIdx);

  let filePart = filePartEncoded;
  let fragment = rawFrag;
  try {
    filePart = decodeURIComponent(filePartEncoded);
  } catch {
    // keep raw segment when percent-encoding is malformed
  }
  if (rawFrag !== undefined) {
    try {
      fragment = decodeURIComponent(rawFrag);
    } catch {
      fragment = rawFrag;
    }
  }

  const retest = `npm run check:refs -- ${sourceRel}`;
  let targetRel: string;
  if (filePart === '') {
    targetRel = sourceRel;
  } else {
    const posixPart = toPosix(filePart);
    if (posixPart.startsWith('/')) {
      findings.push({
        file: sourceRel,
        line,
        severity: 'error',
        rule: 'broken-link',
        token: sanitizeSingleLine(trimmed, redactPaths),
        found: `relative link "${trimmed}" uses a root-absolute path instead of a repo-relative path.`,
        fix: `Document author replaces "${trimmed}" on line ${line} of ${sourceRel} with a valid repo-relative path.`,
        retest,
      });
      return;
    }
    const baseDir = path.posix.dirname(sourceRel);
    targetRel = path.posix.normalize(baseDir === '.' ? posixPart : path.posix.join(baseDir, posixPart));
  }

  // Retired 357-*.csv link check (REQ-GOV-055)
  if (RETIRED_CSV_PATH_RE.test(targetRel)) {
    if (isArchive) return;
    findings.push({
      file: sourceRel,
      line,
      severity: 'error',
      rule: 'retired-csv-link',
      token: sanitizeSingleLine(trimmed, redactPaths),
      found: `active non-archive link targets retired shadow ledger ${targetRel}.`,
      fix: `Document author removes the link to retired ${targetRel} on line ${line} of ${sourceRel} and points to canonical inline sources or compiled governance indexes.`,
      retest,
    });
    return;
  }

  // Immutable archive exemption for pre-archive consolidation plan path (REQ-GOV-089(a))
  if (isArchive && targetRel === PRE_ARCHIVE_PLAN_PATH) return;

  // Escaping repo root check
  if (targetRel === '..' || targetRel.startsWith('../') || path.posix.isAbsolute(targetRel)) {
    findings.push({
      file: sourceRel,
      line,
      severity: 'error',
      rule: 'broken-link',
      token: sanitizeSingleLine(trimmed, redactPaths),
      found: `relative link "${trimmed}" escapes repository containment.`,
      fix: `Document author replaces "${trimmed}" on line ${line} of ${sourceRel} with a contained repo-relative link.`,
      retest,
    });
    return;
  }

  const check = checkContainedPath(caches, targetRel, {
    caseSensitive: true,
    allowDirectory: fragment === undefined || fragment === '',
  });
  if (check.status !== 'ok') {
    findings.push({
      file: sourceRel,
      line,
      severity: 'error',
      rule: 'broken-link',
      token: sanitizeSingleLine(trimmed, redactPaths),
      found: sanitizeSingleLine(`broken offline relative link "${trimmed}" (${check.reason}).`, redactPaths),
      fix: `Document author repairs or removes the broken link "${trimmed}" on line ${line} of ${sourceRel} using exact filename case and contained non-symlink targets.`,
      retest,
    });
    return;
  }

  if (fragment !== undefined && fragment !== '') {
    if (check.isDir) {
      findings.push({
        file: sourceRel,
        line,
        severity: 'error',
        rule: 'broken-anchor',
        token: sanitizeSingleLine(trimmed, redactPaths),
        found: `anchor "#${fragment}" targets directory ${targetRel} instead of a Markdown document.`,
        fix: `Document author removes the invalid anchor or points line ${line} of ${sourceRel} at a Markdown file heading.`,
        retest,
      });
      return;
    }
    const anchorLookup = getMarkdownAnchors(caches, check.rel, check.abs);
    if (anchorLookup.status === 'too-large') {
      findings.push({
        file: sourceRel,
        line,
        severity: 'error',
        rule: 'file-too-large',
        token: sanitizeSingleLine(trimmed, redactPaths),
        found: `anchor target ${check.rel} is ${anchorLookup.size} bytes, exceeding the ${anchorLookup.maxCap}-byte active text cap.`,
        fix: `Repository maintainer splits or archives ${check.rel} below ${anchorLookup.maxCap} bytes (or removes anchor link "${trimmed}" on line ${line} of ${sourceRel}) and reruns checks.`,
        retest,
      });
      return;
    }
    if (!anchorLookup.anchors.has(fragment.toLowerCase())) {
      findings.push({
        file: sourceRel,
        line,
        severity: 'error',
        rule: 'broken-anchor',
        token: sanitizeSingleLine(trimmed, redactPaths),
        found: `heading or permanent H2 anchor "#${fragment}" not found in ${check.rel}.`,
        fix: `Document author updates anchor "#${fragment}" on line ${line} of ${sourceRel} to an existing heading or FIG-/EX-/REF-/TC- ID in ${check.rel}.`,
        retest,
      });
    }
  }
}

// ============================================================================
// Core text checks over blocks (REQ-GOV-087, REQ-GOV-088, REQ-GOV-094)
// ============================================================================

function offsetToLine(lineOffsets: readonly { offset: number; line: number }[], offset: number): number {
  let lo = 0;
  let hi = lineOffsets.length - 1;
  let best = lineOffsets[0]?.line ?? 1;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    if (lineOffsets[mid].offset <= offset) {
      best = lineOffsets[mid].line;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best;
}

function hasLineageContext(blockText: string, matchStart: number, matchEnd: number): boolean {
  const windowStart = Math.max(0, matchStart - 160);
  const prefix = blockText.slice(windowStart, matchStart);
  if (LINEAGE_PREFIX_RE.test(prefix)) return true;
  if (SUPERSESSIONS_PAREN_PREFIX_RE.test(prefix)) return true;
  if (COMPOUND_REJECTED_PREFIX_RE.test(prefix)) return true;
  if (MARKING_PREFIX_RE.test(prefix)) {
    const suffix = blockText.slice(matchEnd, Math.min(blockText.length, matchEnd + 48));
    if (MARKING_SUFFIX_RE.test(suffix)) return true;
  }
  return false;
}

function isValidReservedRangeEnd(textRaw: string, idx: number, endToken: string, registry: GovernanceRegistry): boolean {
  const allowedStarts = registry.reservedReqEndToStarts.get(endToken);
  if (allowedStarts === undefined) return false;
  const prefix = textRaw.slice(Math.max(0, idx - 64), idx);
  const m = RESERVED_RANGE_HEAD_RE.exec(prefix);
  if (m === null) return false;
  return allowedStarts.has(m[1]);
}

// #477: after a full REQ-<AREA>-<NNN> (or its range end), bare three-digit numbers that continue the same comma or
// `and` list resolve to IDs of that area. A sentence end, a semicolon, an intervening word or the block end closes
// the list; one-, two- and four-digit numbers never resolve, and a number followed by a hyphen and a letter
// (`300-second`) is a count. A range end that carries its own area (`REQ-BLD-001 to REQ-HRN-005, 006`) hands the
// following numbers to that area.
const REQ_ANCHOR_RANGE_TAIL_RE = /^`?(?:\s+[Tt][Oo]\s+|\s*(?:[\u2013-]|\.\.)\s*)`?(?:(REQ-[A-Z]+)-)?\d+`?(?![A-Za-z0-9_])/;
const REQ_CONTINUATION_RE = /^`?(?:\s*,\s*(?:and\s+)?|\s+and\s+)`?(\d{3})(?![A-Za-z0-9_]|-[A-Za-z])`?/;
const REQ_CONTINUATION_RANGE_TAIL_RE = /^(?:\s+[Tt][Oo]\s+|\s*(?:[\u2013-]|\.\.)\s*)`?(\d+)(?![A-Za-z0-9_])`?/;

type ReqContinuation = {
  id: string;
  offset: number;
  length: number;
  /** When the continuation starts a range (`218 to 222`): the end number as written and the range text length. */
  range?: { endStr: string; length: number };
};

/** Bare continuation numbers after the full requirement ID at `idx`, as resolved IDs with their text offsets. */
function findReqContinuations(textRaw: string, idx: number, token: string): ReqContinuation[] {
  let area = token.slice(0, token.lastIndexOf('-'));
  let pos = idx + token.length;
  const rangeTail = REQ_ANCHOR_RANGE_TAIL_RE.exec(textRaw.slice(pos));
  if (rangeTail !== null) {
    pos += rangeTail[0].length;
    if (rangeTail[1] !== undefined) area = rangeTail[1];
  }
  const out: ReqContinuation[] = [];
  for (;;) {
    const rest = textRaw.slice(pos);
    const m = REQ_CONTINUATION_RE.exec(rest);
    if (m === null) break;
    const num = m[1];
    const entry: ReqContinuation = { id: `${area}-${num}`, offset: pos + m[0].lastIndexOf(num), length: num.length };
    out.push(entry);
    pos += m[0].length;
    // A continuation may itself start a range (`170` to `199`); the list goes on after its end.
    const contRange = REQ_CONTINUATION_RANGE_TAIL_RE.exec(textRaw.slice(pos));
    if (contRange !== null) {
      pos += contRange[0].length;
      entry.range = { endStr: contRange[1], length: pos - entry.offset };
    }
  }
  return out;
}

type BlockScanPolicy = {
  file: string;
  checkNonexistent: boolean;
  checkSuperseded: boolean;
  checkRfi: boolean;
  checkShorthand: boolean;
  strictShorthand: boolean;
  addedLines?: ReadonlySet<number>;
  fileIsAdded: boolean;
  retest: string;
};

function scanTextForIdsRfiShorthand(
  textRaw: string,
  lineOffsetsRaw: readonly { offset: number; line: number }[],
  textNoCode: string,
  lineOffsetsNoCode: readonly { offset: number; line: number }[],
  registry: GovernanceRegistry,
  policy: BlockScanPolicy,
  findings: DocRefFinding[],
): void {
  const { file, retest } = policy;

  // 1. REQ-GOV-087: Decision IDs (D<sid4>-<nnn>)
  if (policy.checkNonexistent || policy.checkSuperseded) {
    for (const m of textRaw.matchAll(DECISION_ID_RE)) {
      const token = m[0];
      const idx = m.index ?? 0;
      const line = offsetToLine(lineOffsetsRaw, idx);
      const row = registry.decisionsById.get(token);
      if (row === undefined) {
        if (policy.checkNonexistent) {
          findings.push({
            file,
            line,
            severity: 'error',
            rule: 'nonexistent-id',
            token,
            found: `cites undefined decision identifier ${token}.`,
            fix: `Document author replaces ${token} with a valid adopted D<sid4>-<nnn> row in docs/decisions.md.`,
            retest,
          });
        }
      } else if (row.supersededBy !== '' && policy.checkSuperseded && !hasLineageContext(textRaw, idx, idx + token.length)) {
        const succ = registry.decisionActiveSuccessor.get(token);
        const succHint = succ !== null && succ !== undefined ? `active successor ${succ}` : 'its active successor';
        findings.push({
          file,
          line,
          severity: 'error',
          rule: 'superseded-decision',
          token,
          found: `cites superseded decision ${token} (superseded by ${succ ?? row.supersededBy}).`,
          fix: `Document author replaces ${token} with ${succHint} (or uses explicit lineage syntax).`,
          retest,
        });
      }
    }

    // 2. REQ-GOV-087: Principle IDs (P<N>)
    if (policy.checkNonexistent && registry.definedPrinciples.size > 0) {
      for (const m of textRaw.matchAll(PRINCIPLE_ID_RE)) {
        const token = m[0];
        if (!registry.definedPrinciples.has(token)) {
          const line = offsetToLine(lineOffsetsRaw, m.index ?? 0);
          findings.push({
            file,
            line,
            severity: 'error',
            rule: 'nonexistent-id',
            token,
            found: `cites undefined design principle identifier ${token}.`,
            fix: `Document author replaces ${token} with a defined principle ID from docs/design-principles.md.`,
            retest,
          });
        }
      }
    }

    // 3. REQ-GOV-087: Requirement IDs (REQ-<AREA>-<NNN>) and bounded interior range checks (<= 200 span)
    const emittedSupersededReqs = new Set<string>();
    const anchors: Array<{ token: string; idx: number; len: number; continuation: boolean }> = [];
    const seenContinuationOffsets = new Set<number>();
    // Ranges that start with a bare continuation (`REQ-<AREA>-<NNN>, <NNN> to <NNN>`): area, start, end and text extent.
    const continuationRanges: Array<{ area: string; startStr: string; endStr: string; idx: number; len: number }> = [];
    for (const m of textRaw.matchAll(REQ_ID_RE)) {
      const idx = m.index ?? 0;
      anchors.push({ token: m[0], idx, len: m[0].length, continuation: false });
      for (const c of findReqContinuations(textRaw, idx, m[0])) {
        if (seenContinuationOffsets.has(c.offset)) continue;
        seenContinuationOffsets.add(c.offset);
        anchors.push({ token: c.id, idx: c.offset, len: c.length, continuation: true });
        if (c.range !== undefined) {
          const cut = c.id.lastIndexOf('-');
          continuationRanges.push({ area: c.id.slice(0, cut), startStr: c.id.slice(cut + 1), endStr: c.range.endStr, idx: c.offset, len: c.range.length });
        }
      }
    }
    for (const { token, idx, len, continuation } of anchors) {
      const line = offsetToLine(lineOffsetsRaw, idx);
      if (continuation && emittedSupersededReqs.has(`${line}:${token}`)) continue;
      const meta = registry.reqsById.get(token);
      if (meta === undefined) {
        if (policy.checkNonexistent) {
          const tail = textRaw.slice(idx + len);
          const isValidReservedStart = registry.reservedReqRangeStarts.has(token) && RESERVED_RANGE_TAIL_RE.test(tail);
          const isValidReservedEnd = isValidReservedRangeEnd(textRaw, idx, token, registry);
          if (!isValidReservedStart && !isValidReservedEnd) {
            findings.push({
              file,
              line,
              severity: 'error',
              rule: 'nonexistent-id',
              token,
              found: `cites undefined requirement identifier ${token}${continuation ? ` (written as list continuation "${token.slice(-3)}")` : ''}.`,
              fix: `Document author replaces ${token} with a defined requirement ID from rfcs/ (or pairs a reserved range start with range syntax).`,
              retest,
            });
          }
        }
      } else if (meta.superseded && policy.checkSuperseded && !hasLineageContext(textRaw, idx, idx + len)) {
        const succs = meta.activeSuccessors;
        const succText = succs.length > 0 ? `active successor ${succs.join(', ')}` : 'its active replacement';
        const reasonText =
          meta.def.superseded && succs.length > 0
            ? `superseded by ${succs.join(', ')}`
            : meta.rfcStatus === 'Rejected' || meta.rfcStatus === 'Superseded'
              ? `owned by ${meta.rfcStatus} RFC-${meta.def.rfcNum}`
              : 'superseded';
        emittedSupersededReqs.add(`${line}:${token}`);
        findings.push({
          file,
          line,
          severity: 'error',
          rule: 'superseded-req',
          token,
          found: `cites superseded requirement ${token} (${continuation ? `written as list continuation "${token.slice(-3)}"; ` : ''}${reasonText}).`,
          fix: `Document author replaces ${token} with ${succText} (or uses explicit lineage syntax).`,
          retest,
        });
      }
    }

    if (policy.checkSuperseded) {
      const ranges: Array<{ area: string; startStr: string; endStr: string; explicitEnd: boolean; idx: number; text: string }> = [];
      for (const m of textRaw.matchAll(REQ_RANGE_RE)) {
        const area = m[1];
        const explicitEndArea = m[3];
        if ((explicitEndArea ?? area) !== area) continue;
        ranges.push({ area, startStr: m[2], endStr: m[4], explicitEnd: explicitEndArea !== undefined, idx: m.index ?? 0, text: m[0] });
      }
      // #477: a range that starts with a bare continuation takes the same superseded-only interior and end check.
      for (const r of continuationRanges) {
        ranges.push({ area: r.area, startStr: r.startStr, endStr: r.endStr, explicitEnd: false, idx: r.idx, text: textRaw.slice(r.idx, r.idx + r.len) });
      }
      for (const { area, startStr, endStr, explicitEnd, idx, text } of ranges) {
        const startNum = Number.parseInt(startStr, 10);
        const endNum = Number.parseInt(endStr, 10);
        const span = endNum - startNum;
        if (span <= 0 || span > REQ_RANGE_MAX_SPAN) continue;

        if (hasLineageContext(textRaw, idx, idx + text.length)) continue;
        const line = offsetToLine(lineOffsetsRaw, idx);
        const width = Math.max(startStr.length, endStr.length);
        const upperBound = explicitEnd ? endNum - 1 : endNum;
        const rangeExpr = text.replace(/\s+/g, ' ');

        for (let k = startNum + 1; k <= upperBound; k += 1) {
          const interiorId = `${area}-${String(k).padStart(width, '0')}`;
          const meta = registry.reqsById.get(interiorId);
          if (meta === undefined || !meta.superseded) continue;
          const dedupKey = `${line}:${interiorId}`;
          if (emittedSupersededReqs.has(dedupKey)) continue;
          emittedSupersededReqs.add(dedupKey);

          const succs = meta.activeSuccessors;
          const succText = succs.length > 0 ? `active successor ${succs.join(', ')}` : 'its active replacement';
          const reasonText =
            meta.def.superseded && succs.length > 0
              ? `superseded by ${succs.join(', ')}`
              : meta.rfcStatus === 'Rejected' || meta.rfcStatus === 'Superseded'
                ? `owned by ${meta.rfcStatus} RFC-${meta.def.rfcNum}`
                : 'superseded';
          findings.push({
            file,
            line,
            severity: 'error',
            rule: 'superseded-req',
            token: interiorId,
            found: `range "${rangeExpr}" spans superseded requirement ${interiorId} (${reasonText}).`,
            fix: `Document author splits range "${rangeExpr}" to exclude ${interiorId} and cite ${succText} (or uses explicit lineage syntax).`,
            retest,
          });
        }
      }
    }

    // 4. REQ-GOV-087: Feature IDs (F-<AREA>-<NNN>)
    for (const m of textRaw.matchAll(FEATURE_ID_RE)) {
      const token = m[0];
      const idx = m.index ?? 0;
      const line = offsetToLine(lineOffsetsRaw, idx);
      const feat = registry.featuresById.get(token);
      if (feat === undefined) {
        if (policy.checkNonexistent) {
          findings.push({
            file,
            line,
            severity: 'error',
            rule: 'nonexistent-id',
            token,
            found: `cites undefined feature identifier ${token}.`,
            fix: `Document author replaces ${token} with a defined feature ID from docs/features.json.`,
            retest,
          });
        }
      } else if (feat.status === 'superseded' && policy.checkSuperseded && !hasLineageContext(textRaw, idx, idx + token.length)) {
        const succs = registry.featureActiveSuccessors.get(token) ?? feat.supersededBy ?? [];
        const succText = succs.length > 0 ? `active successor ${succs.join(', ')}` : 'its active replacement feature';
        findings.push({
          file,
          line,
          severity: 'error',
          rule: 'superseded-feature',
          token,
          found: `cites superseded feature ${token} (superseded by ${succs.join(', ') || 'replacement'}).`,
          fix: `Document author replaces ${token} with ${succText} (or uses explicit lineage syntax).`,
          retest,
        });
      } else if (feat.status === 'retired' && policy.checkSuperseded && !hasLineageContext(textRaw, idx, idx + token.length)) {
        findings.push({
          file,
          line,
          severity: 'error',
          rule: 'retired-feature',
          token,
          found: `cites retired feature ${token}.`,
          fix: `Document author removes the active reference to retired feature ${token} (or uses explicit lineage syntax).`,
          retest,
        });
      }
    }

    // 5. REQ-GOV-087: RFC IDs (RFC-<NNNN>)
    for (const m of textRaw.matchAll(RFC_ID_RE)) {
      const token = m[0];
      const num = m[1];
      const idx = m.index ?? 0;
      const line = offsetToLine(lineOffsetsRaw, idx);
      const rfc = registry.rfcsByNum.get(num);
      if (rfc === undefined) {
        if (policy.checkNonexistent && !registry.reservedRfcs.has(num)) {
          findings.push({
            file,
            line,
            severity: 'error',
            rule: 'nonexistent-id',
            token,
            found: `cites undefined RFC identifier ${token}.`,
            fix: `Document author replaces ${token} with an existing or reserved RFC number from rfcs/README.md.`,
            retest,
          });
        }
      } else if (rfc.status === 'Superseded' && policy.checkSuperseded && !hasLineageContext(textRaw, idx, idx + token.length)) {
        const succs = registry.rfcActiveSuccessors.get(num) ?? [];
        const succText = succs.length > 0 ? `active successor ${succs.join(', ')}` : 'its active successor RFC';
        findings.push({
          file,
          line,
          severity: 'error',
          rule: 'superseded-rfc',
          token,
          found: `cites Superseded ${token}${succs.length > 0 ? ` (superseded by ${succs.join(', ')})` : ''}.`,
          fix: `Document author replaces ${token} with ${succText} (or uses explicit lineage syntax).`,
          retest,
        });
      } else if (rfc.status === 'Rejected' && policy.checkSuperseded && !hasLineageContext(textRaw, idx, idx + token.length)) {
        findings.push({
          file,
          line,
          severity: 'error',
          rule: 'rejected-rfc',
          token,
          found: `cites Rejected ${token}.`,
          fix: `Document author removes the active reference to Rejected ${token} (or uses explicit lineage syntax).`,
          retest,
        });
      }
    }
  }

  // 6. REQ-GOV-088: Specific session-relative or numeric RFI citations (inline code preserved, cross-line within block)
  if (policy.checkRfi) {
    for (const m of textRaw.matchAll(RFI_CITATION_RE)) {
      const idx = m.index ?? 0;
      const line = offsetToLine(lineOffsetsRaw, idx);
      const normalizedTok = m[0].replace(/\s+/g, ' ');
      findings.push({
        file,
        line,
        severity: 'error',
        rule: 'rfi-citation',
        token: normalizedTok,
        found: `cites session-relative ${normalizedTok}.`,
        fix: `Document author replaces ${normalizedTok} with its governing permanent D* or #<n> identifier.`,
        retest,
      });
    }
  }

  // 7. REQ-GOV-094: Seven case-sensitive session-relative shorthand classes (outside inline code)
  if (policy.checkShorthand) {
    for (const pattern of SHORTHAND_PATTERNS) {
      for (const m of textNoCode.matchAll(pattern)) {
        const idx = m.index ?? 0;
        const line = offsetToLine(lineOffsetsNoCode, idx);
        const token = m[0];
        const isBlocking = policy.strictShorthand || policy.fileIsAdded || policy.addedLines?.has(line) === true;
        findings.push({
          file,
          line,
          severity: isBlocking ? 'error' : 'warning',
          rule: 'session-shorthand',
          token,
          found: `uses session-relative shorthand "${token}".`,
          fix: `Document author replaces "${token}" with a permanent identifier (D*, #<n>, RFC-NNNN, REQ-*, or F-*) and reruns checks.`,
          retest,
        });
      }
    }
  }
}

// ============================================================================
// REQ-GOV-050: Parenthetical (D*) citations inside docs/design-principles.md P1..P25
// ============================================================================

function checkDesignPrincipleParentheticalDecisions(text: string, lineOffsets: readonly { offset: number; line: number }[], findings: DocRefFinding[]): void {
  const openStack: number[] = [];
  const emittedOffsets = new Set<number>();
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] === '(') {
      openStack.push(i);
    } else if (text[i] === ')' && openStack.length > 0) {
      const start = openStack.pop();
      if (start !== undefined) {
        const inner = text.slice(start + 1, i);
        const normalizedInner = inner.replace(/\s+/g, ' ').trim();
        for (const hit of inner.matchAll(DECISION_ID_RE)) {
          const absOffset = start + 1 + (hit.index ?? 0);
          if (emittedOffsets.has(absOffset)) continue;
          emittedOffsets.add(absOffset);
          const line = offsetToLine(lineOffsets, absOffset);
          findings.push({
            file: 'docs/design-principles.md',
            line,
            severity: 'error',
            rule: 'design-principles-citation',
            token: hit[0],
            found: `parenthetical decision citation "(${normalizedInner})" inside principle body.`,
            fix: 'Document author removes parenthetical (D*) citations from P1–P25 bodies in docs/design-principles.md and keeps decision provenance in docs/decisions.md.',
            retest: 'npm run check:refs -- docs/design-principles.md',
          });
        }
      }
    }
  }
}

// ============================================================================
// Markdown document scanner
// ============================================================================

function stripHtmlCommentsOnLine(
  line: string,
  lineNum: number,
  inComment: boolean,
  waivers: WaiverDirective[],
  redactPaths: readonly string[],
): { cleaned: string; inComment: boolean } {
  const spans = findInlineCodeSpans(line);
  let spanIdx = 0;
  let out = '';
  let i = 0;
  let active = inComment;

  while (i < line.length) {
    if (active) {
      const closeIdx = line.indexOf('-->', i);
      if (closeIdx === -1) {
        const fragment = line.slice(i);
        if (fragment.includes('check-refs-allow:')) {
          waivers.push({
            line: lineNum,
            rawBody: fragment,
            valid: false,
            token: 'check-refs-allow',
            reason: '',
            errorDetail: 'multi-line check-refs-allow HTML comment is disallowed (must be one line)',
          });
        }
        out += ' '.repeat(line.length - i);
        return { cleaned: out, inComment: true };
      }
      const fragment = line.slice(i, closeIdx);
      if (fragment.includes('check-refs-allow:')) {
        waivers.push({
          line: lineNum,
          rawBody: fragment,
          valid: false,
          token: 'check-refs-allow',
          reason: '',
          errorDetail: 'multi-line check-refs-allow HTML comment is disallowed (must be one line)',
        });
      }
      out += ' '.repeat(closeIdx + 3 - i);
      i = closeIdx + 3;
      active = false;
    } else {
      while (spanIdx < spans.length && spans[spanIdx][1] <= i) spanIdx += 1;
      const openIdx = line.indexOf('<!--', i);
      if (spanIdx < spans.length && (openIdx === -1 || spans[spanIdx][0] < openIdx)) {
        out += line.slice(i, spans[spanIdx][1]);
        i = spans[spanIdx][1];
        spanIdx += 1;
        continue;
      }
      if (openIdx === -1) {
        out += line.slice(i);
        break;
      }
      out += line.slice(i, openIdx);
      const closeIdx = line.indexOf('-->', openIdx + 4);
      if (closeIdx === -1) {
        const fragment = line.slice(openIdx + 4);
        if (fragment.includes('check-refs-allow:')) {
          waivers.push({
            line: lineNum,
            rawBody: fragment,
            valid: false,
            token: 'check-refs-allow',
            reason: '',
            errorDetail: 'unclosed or multi-line check-refs-allow HTML comment is disallowed',
          });
        }
        out += ' '.repeat(line.length - openIdx);
        return { cleaned: out, inComment: true };
      }
      const body = line.slice(openIdx + 4, closeIdx);
      const parsed = parseWaiverBody(lineNum, body, redactPaths);
      if (parsed !== null) waivers.push(parsed);
      out += ' '.repeat(closeIdx + 3 - openIdx);
      i = closeIdx + 3;
    }
  }

  return { cleaned: out, inComment: active };
}

function finalizeBlock(lines: BlockLine[], inDesignPrincipleBody: boolean, isChangelogCandidate: boolean): ProseBlock {
  const lineOffsetsRaw: Array<{ offset: number; line: number }> = [];
  const lineOffsetsNoCode: Array<{ offset: number; line: number }> = [];
  const rawParts: string[] = [];
  const noCodeParts: string[] = [];
  let offRaw = 0;
  let offNoCode = 0;

  for (const item of lines) {
    lineOffsetsRaw.push({ offset: offRaw, line: item.line });
    lineOffsetsNoCode.push({ offset: offNoCode, line: item.line });
    rawParts.push(item.rawProse);
    noCodeParts.push(item.noCodeProse);
    offRaw += item.rawProse.length + 1;
    offNoCode += item.noCodeProse.length + 1;
  }

  const textRaw = rawParts.join('\n');
  const textNoCode = noCodeParts.join('\n');
  const isChangelogParagraph = isChangelogCandidate && CHANGELOG_PARA_RE.test(textRaw.trim());

  return {
    lines,
    textRaw,
    textNoCode,
    lineOffsetsRaw,
    lineOffsetsNoCode,
    inDesignPrincipleBody,
    isChangelogParagraph,
  };
}

type MarkdownScanOptions = {
  file: string;
  content: string;
  registry: GovernanceRegistry;
  caches: FsCaches;
  strict: boolean;
  addedLines?: ReadonlySet<number>;
  fileIsAdded: boolean;
  baseDecisions?: ReadonlyMap<string, BaseDecisionRow> | null;
  redactPaths: readonly string[];
  activeWaivers: DocRefActiveWaiver[];
};

function scanMarkdownFile(opts: MarkdownScanOptions): DocRefFinding[] {
  const { file, content, registry, caches, strict, addedLines, fileIsAdded, baseDecisions, redactPaths, activeWaivers } = opts;
  const findings: DocRefFinding[] = [];
  const waivers: WaiverDirective[] = [];

  const isArchive = isImmutableArchive(file);
  const isFullExempt = isArchive || isFullClosedExemptFile(file, registry);
  const isChangelogEligibleFile = isNonRfcChangelogFile(file);
  const isDesignPrinciples = file === 'docs/design-principles.md';
  const isDecisions = file === 'docs/decisions.md';
  const isRfcsReadme = file === 'rfcs/README.md';
  const isRfcFile = /^rfcs\/\d{4}-.*\.md$/.test(file);
  const isTestPlanSupplement = /^docs\/engineering\/rfcs\/[^/]+-test-plan\.md$/.test(file);
  const shorthandExemptFile = isFullExempt || isShorthandExemptPath(file);
  const retest = `npm run check:refs -- ${file}`;

  // Attach pre-computed decision-schema and cross-RFC findings for canonical files
  if (isDecisions) {
    for (const f of registry.decisionSchemaFindings) findings.push({ ...f });
  }
  const crossFindings = registry.crossRfcFindingsByFile.get(file);
  if (crossFindings !== undefined) {
    for (const f of crossFindings) findings.push({ ...f });
  }

  const lines = content.split(/\r?\n/);

  // Skip YAML frontmatter on RFC files (validated by frontmatter.ts / validateCrossRfcs)
  let startIdx = 0;
  if (isRfcFile && (content.startsWith('---\n') || content.startsWith('---\r\n'))) {
    const fmRes = parseFrontmatter(content, { file });
    if (fmRes.ok) {
      startIdx = fmRes.frontmatter.endLine;
    } else {
      for (let i = 1; i < lines.length; i += 1) {
        if (lines[i] === '---') {
          startIdx = i + 1;
          break;
        }
      }
    }
  }

  let fence: [string, number] | null = null;
  let inComment = false;
  let seenFirstH2 = false;
  let seenFirstTable = false;
  let inRfcVersions = false;
  let inRfcSources = false;
  let inReadmeRangesAndBelow = false;
  let inDesignPrincipleBullet = false;
  let inDecisionsTable = false;

  // Block accumulator
  let currentBlockKind: 'none' | 'para' | 'list' | 'quote' = 'none';
  let currentBlockLines: BlockLine[] = [];
  let currentBlockInPrinciple = false;
  let currentBlockChangelogCandidate = false;

  const blocks: ProseBlock[] = [];

  const flushBlock = (): void => {
    if (currentBlockLines.length === 0) return;
    blocks.push(finalizeBlock(currentBlockLines, currentBlockInPrinciple, currentBlockChangelogCandidate));
    currentBlockLines = [];
    currentBlockKind = 'none';
    currentBlockInPrinciple = false;
    currentBlockChangelogCandidate = false;
  };

  for (let i = startIdx; i < lines.length; i += 1) {
    const rawLine = lines[i];
    const lineNum = i + 1;

    const fm = /^\s{0,3}(`{3,}|~{3,})/.exec(rawLine);
    if (fence !== null) {
      if (fm && fm[1][0] === fence[0] && fm[1].length >= fence[1] && /^\s{0,3}(?:`{3,}|~{3,})\s*$/.test(rawLine)) {
        fence = null;
      }
      continue;
    }
    if (fm) {
      flushBlock();
      inDesignPrincipleBullet = false;
      fence = [fm[1][0], fm[1].length];
      continue;
    }

    const commentStripped = stripHtmlCommentsOnLine(rawLine, lineNum, inComment, waivers, redactPaths);
    inComment = commentStripped.inComment;
    const line = commentStripped.cleaned;
    const trimmed = line.trim();
    const noCode = maskInlineCodeSpans(line);

    // Offline relative links are ALWAYS checked outside fences & inline code (including archives with 357 exemptions)
    for (const href of extractMarkdownHrefs(noCode)) {
      checkRelativeHref(caches, file, lineNum, href, isArchive, findings, redactPaths);
    }

    // Track structural headings and section exemptions
    if (/^ {0,3}##\s+/.test(line)) {
      flushBlock();
      seenFirstH2 = true;
      inRfcVersions = false;
      inDesignPrincipleBullet = false;
      inDecisionsTable = false;
      const h2Title = line.replace(/^ {0,3}##\s+/, '').trim();
      if (isRfcFile) {
        inRfcSources = /^Sources\b/i.test(h2Title);
      }
      if (isRfcsReadme && /^Requirement\s+ID\s+ranges\b/i.test(h2Title)) {
        inReadmeRangesAndBelow = true;
      }
      if (!isFullExempt && !inRfcSources && !inReadmeRangesAndBelow) {
        blocks.push(finalizeBlock([{ line: lineNum, rawProse: line, noCodeProse: noCode }], false, false));
      }
      continue;
    }

    if (/^ {0,3}#{1,6}(?:\s|$)/.test(line)) {
      flushBlock();
      inDesignPrincipleBullet = false;
      inDecisionsTable = false;
      if (!isFullExempt && !inRfcSources && !inReadmeRangesAndBelow && !inRfcVersions) {
        blocks.push(finalizeBlock([{ line: lineNum, rawProse: line, noCodeProse: noCode }], false, false));
      }
      continue;
    }

    if (isRfcFile && !seenFirstH2 && /^Versions:\s*$/.test(trimmed)) {
      flushBlock();
      inRfcVersions = true;
      continue;
    }

    // Blank line breaks blocks
    if (trimmed === '') {
      flushBlock();
      inDesignPrincipleBullet = false;
      if (inDecisionsTable) inDecisionsTable = false;
      continue;
    }

    // Thematic break
    if (/^ {0,3}(?:(?:-\s*){3,}|(?:\*\s*){3,}|(?:_\s*){3,})$/.test(line)) {
      flushBlock();
      inDesignPrincipleBullet = false;
      continue;
    }

    // Table rows
    if (trimmed.startsWith('|')) {
      flushBlock();
      seenFirstTable = true;
      inDesignPrincipleBullet = false;

      // Handle docs/decisions.md canonical table rows with P25 keying
      if (isDecisions) {
        if (!inDecisionsTable) {
          const hdr = splitTableRow(line).map((c) => c.toLowerCase());
          const nextTrimmed = (lines[i + 1] ?? '').trim();
          if (hdr.length >= 7 && hdr[0] === 'id' && hdr[1] === 'decision' && hdr[2] === 'date' && /^\|\s*:?-{3,}/.test(nextTrimmed)) {
            inDecisionsTable = true;
            i += 1; // skip separator line
            continue;
          }
        } else {
          const cells = splitTableRow(line);
          const id = cells[0] ?? '';
          const decisionText = cells[1] ?? '';
          const rationaleText = cells[5] ?? '';
          const supersededBy = cells[6] ?? '';

          // Superseded rows (superseded_by !== '') stay fully exempt from REQ-GOV-087/088/094
          if (supersededBy !== '') continue;

          // Determine row/cell provenance under --staged/--diff (P25 keying by unique row ID)
          const hasBase = baseDecisions !== undefined;
          const baseRow = hasBase && baseDecisions !== null ? baseDecisions.get(id) : undefined;
          const isNewDecisionRow = hasBase && baseRow === undefined;
          const decisionIsNew = isNewDecisionRow || (baseRow !== undefined && decisionText !== baseRow.decision);
          const rationaleIsNew = isNewDecisionRow || (baseRow !== undefined && rationaleText !== baseRow.rationale && rationaleText !== '');

          const cellChecks: ReadonlyArray<{ text: string; isNew: boolean }> = [
            { text: decisionText, isNew: decisionIsNew },
            { text: rationaleText, isNew: rationaleIsNew },
          ];

          for (const { text: cellText, isNew } of cellChecks) {
            if (cellText === '') continue;
            const cellPolicy: BlockScanPolicy = {
              file,
              checkNonexistent: true,
              checkSuperseded: isNew,
              checkRfi: isNew,
              checkShorthand: true,
              strictShorthand: isNew || strict,
              addedLines: undefined,
              fileIsAdded: isNew,
              retest,
            };
            const cellNoCode = maskInlineCodeSpans(cellText);
            scanTextForIdsRfiShorthand(cellText, [{ offset: 0, line: lineNum }], cellNoCode, [{ offset: 0, line: lineNum }], registry, cellPolicy, findings);
          }
          continue;
        }
      }

      if (isFullExempt || inRfcVersions || inRfcSources || inReadmeRangesAndBelow) continue;

      // Exempt frozen Superseded by rows in RFC requirement tables and companion -test-plan.md tables
      const cells = splitTableRow(line);
      if (isRfcFile && cells.length >= 2) {
        const firstId = (cells[0] ?? '').replace(/^`|`$/g, '').trim();
        if (/^REQ-[A-Z]+-\d+$/.test(firstId) && /^Superseded by\b/i.test(cells[1] ?? '')) continue;
      }
      if (isTestPlanSupplement && cells.length >= 1) {
        const firstCell = (cells[0] ?? '').replace(/^`|`$/g, '').trim();
        if (/^Superseded by\b/i.test(firstCell)) continue;
      }

      // Skip table separator rows (| --- | --- |)
      if (/^\|\s*:?-{3,}/.test(trimmed)) continue;

      blocks.push(finalizeBlock([{ line: lineNum, rawProse: line, noCodeProse: noCode }], false, false));
      continue;
    }

    if (inDecisionsTable) inDecisionsTable = false;

    // Skip section-exempt lines for prose/ID/RFI/shorthand checks
    if (isFullExempt || inRfcVersions || inRfcSources || inReadmeRangesAndBelow) continue;

    // Track docs/design-principles.md P1..P25 principle bodies
    if (isDesignPrinciples && /^-\s+\*\*P[1-9]\d*\b/.test(line)) {
      inDesignPrincipleBullet = true;
    }

    // Blockquote lines
    if (/^ {0,3}>/.test(line)) {
      if (currentBlockKind !== 'quote') {
        flushBlock();
        currentBlockKind = 'quote';
      }
      const strippedRaw = line.replace(/^ {0,3}>\s?/, '');
      const strippedNoCode = noCode.replace(/^ {0,3}>\s?/, '');
      currentBlockLines.push({ line: lineNum, rawProse: strippedRaw, noCodeProse: strippedNoCode });
      continue;
    }

    // List item start
    if (/^ {0,3}(?:[-*+]|\d+[.)])\s+/.test(line)) {
      flushBlock();
      currentBlockKind = 'list';
      currentBlockInPrinciple = isDesignPrinciples && /^-\s+\*\*P[1-9]\d*\b/.test(line);
      currentBlockChangelogCandidate = false;
      currentBlockLines.push({ line: lineNum, rawProse: line, noCodeProse: noCode });
      continue;
    }

    // Continuation or plain paragraph line
    if (currentBlockKind === 'quote' || currentBlockKind === 'none') {
      flushBlock();
      currentBlockKind = 'para';
      currentBlockInPrinciple = false;
      currentBlockChangelogCandidate = isChangelogEligibleFile && !seenFirstH2 && !seenFirstTable;
    } else if (currentBlockKind === 'list' && isDesignPrinciples) {
      currentBlockInPrinciple = inDesignPrincipleBullet;
    }
    currentBlockLines.push({ line: lineNum, rawProse: line, noCodeProse: noCode });
  }

  flushBlock();

  // Scan every accumulated prose block
  for (const block of blocks) {
    if (block.inDesignPrincipleBody) {
      checkDesignPrincipleParentheticalDecisions(block.textRaw, block.lineOffsetsRaw, findings);
    }

    const policy: BlockScanPolicy = {
      file,
      checkNonexistent: !isFullExempt,
      checkSuperseded: !isFullExempt && !block.isChangelogParagraph,
      checkRfi: !isFullExempt,
      checkShorthand: !shorthandExemptFile,
      strictShorthand: strict,
      addedLines,
      fileIsAdded,
      retest,
    };

    scanTextForIdsRfiShorthand(block.textRaw, block.lineOffsetsRaw, block.textNoCode, block.lineOffsetsNoCode, registry, policy, findings);
  }

  return applyWaivers(file, waivers, findings, activeWaivers, redactPaths);
}

// ============================================================================
// docs/features.json structural scanner (REQ-GOV-053, REQ-GOV-080, REQ-GOV-085)
// ============================================================================

function scanFeaturesJsonFile(opts: {
  content: string;
  registry: GovernanceRegistry;
  strict: boolean;
  addedLines?: ReadonlySet<number>;
  fileIsAdded: boolean;
  redactPaths: readonly string[];
}): DocRefFinding[] {
  const { content, registry, strict, addedLines, fileIsAdded, redactPaths } = opts;
  const file = 'docs/features.json';
  const retest = 'npm run check:refs -- docs/features.json';
  const findings: DocRefFinding[] = [];

  for (const f of registry.featureSchemaFindings) findings.push({ ...f });

  // Disallow check-refs-allow waivers anywhere inside JSON (REQ-GOV-085)
  const lines = content.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    if (lines[i].includes('check-refs-allow:')) {
      findings.push({
        file,
        line: i + 1,
        severity: 'error',
        rule: 'invalid-waiver',
        token: 'check-refs-allow',
        found: 'check-refs-allow waivers are disallowed inside JSON files.',
        fix: `Feature owner removes check-refs-allow on line ${i + 1} of ${file} and fixes the underlying defect.`,
        retest,
      });
    }
  }

  // Validate active (passing/failing) feature requirements and notes; exempt superseded/retired objects
  for (const entry of registry.featuresById.values()) {
    if (entry.status === 'superseded' || entry.status === 'retired') continue;
    const baseLine = findFeatureLine(content, entry.id);

    for (const reqId of entry.requirements) {
      const meta = registry.reqsById.get(reqId);
      if (meta === undefined) {
        findings.push({
          file,
          line: baseLine,
          severity: 'error',
          rule: 'nonexistent-id',
          token: reqId,
          found: `active feature ${entry.id} references undefined requirement ${reqId}.`,
          fix: `Feature owner replaces ${reqId} on ${entry.id} in ${file} with a defined requirement ID.`,
          retest,
        });
      } else if (meta.superseded) {
        const succs = meta.activeSuccessors;
        const succText = succs.length > 0 ? `active successor ${succs.join(', ')}` : 'its active replacement';
        findings.push({
          file,
          line: baseLine,
          severity: 'error',
          rule: 'superseded-req',
          token: reqId,
          found: `active feature ${entry.id} references superseded requirement ${reqId}.`,
          fix: `Feature owner replaces ${reqId} on ${entry.id} in ${file} with ${succText}.`,
          retest,
        });
      }
    }

    if (entry.note !== undefined && entry.note.trim() !== '') {
      const noteNoCode = maskInlineCodeSpans(entry.note);
      const policy: BlockScanPolicy = {
        file,
        checkNonexistent: true,
        checkSuperseded: true,
        checkRfi: true,
        checkShorthand: true,
        strictShorthand: strict,
        addedLines,
        fileIsAdded,
        retest,
      };
      scanTextForIdsRfiShorthand(entry.note, [{ offset: 0, line: baseLine }], noteNoCode, [{ offset: 0, line: baseLine }], registry, policy, findings);
      if (/357-[^/\s]+\.csv/.test(entry.note)) {
        findings.push({
          file,
          line: baseLine,
          severity: 'error',
          rule: 'retired-csv-link',
          token: 'docs/engineering/357-*.csv',
          found: `active feature ${entry.id} note references retired 357-*.csv shadow ledger.`,
          fix: `Feature owner removes the retired CSV reference from ${entry.id} note in ${file}.`,
          retest,
        });
      }
    }
  }

  return findings.map((f) => ({
    ...f,
    found: sanitizeSingleLine(f.found, redactPaths),
    fix: sanitizeSingleLine(f.fix, redactPaths),
  }));
}

// ============================================================================
// Single-pass TypeScript comment extractor & scanner (REQ-GOV-080, REQ-GOV-085)
// ============================================================================

function extractTsComments(source: string): TsComment[] {
  const comments: TsComment[] = [];
  const tplBraces: number[] = [];
  let prevTokenKind: 'ident' | 'punct' | 'other' | 'none' = 'none';
  let prevTokenVal = '';
  let i = 0;
  let line = 1;

  const canRegex = (): boolean =>
    prevTokenKind === 'none' || (prevTokenKind === 'punct' ? TS_REGEX_PUNCT.has(prevTokenVal) : prevTokenKind === 'ident' && TS_REGEX_KW.has(prevTokenVal));

  const skipString = (stop: "'" | '"' | '`'): void => {
    while (i < source.length) {
      const ch = source[i];
      if (ch === stop) {
        i += 1;
        prevTokenKind = 'other';
        prevTokenVal = '';
        return;
      }
      if (stop === '`' && ch === '$' && source[i + 1] === '{') {
        i += 2;
        tplBraces.push(0);
        prevTokenKind = 'punct';
        prevTokenVal = '${';
        return;
      }
      if (ch === '\\') {
        if (source[i + 1] === '\n') line += 1;
        i += i + 1 < source.length ? 2 : 1;
      } else {
        if (ch === '\n') line += 1;
        i += 1;
      }
    }
  };

  const trySkipRegex = (): boolean => {
    let j = i + 1;
    let inClass = false;
    while (j < source.length && source[j] !== '\n') {
      const c = source[j];
      if (c === '\\') {
        if (source[j + 1] === '\n') return false;
        j += 2;
      } else if (c === '[' && !inClass) {
        inClass = true;
        j += 1;
      } else if (c === ']' && inClass) {
        inClass = false;
        j += 1;
      } else if (c === '/' && !inClass && j > i + 1) {
        j += 1;
        while (j < source.length && /[a-zA-Z]/.test(source[j])) j += 1;
        i = j;
        prevTokenKind = 'other';
        prevTokenVal = '/';
        return true;
      } else {
        j += 1;
      }
    }
    return false;
  };

  while (i < source.length) {
    const ch = source[i];
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
      if (ch === '\n') line += 1;
      i += 1;
      continue;
    }
    if (ch === '/' && source[i + 1] === '/') {
      const startLine = line;
      const end = source.indexOf('\n', i + 2);
      const stop = end === -1 ? source.length : end;
      comments.push({ line: startLine, text: source.slice(i + 2, stop), isBlock: false });
      i = stop;
      continue;
    }
    if (ch === '/' && source[i + 1] === '*') {
      const startLine = line;
      const end = source.indexOf('*/', i + 2);
      const bodyEnd = end === -1 ? source.length : end;
      const stop = end === -1 ? source.length : end + 2;
      const body = source.slice(i + 2, bodyEnd);
      comments.push({ line: startLine, text: body, isBlock: true });
      for (let k = i; k < stop; k += 1) {
        if (source[k] === '\n') line += 1;
      }
      i = stop;
      continue;
    }
    if (ch === '/' && canRegex() && trySkipRegex()) {
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      i += 1;
      skipString(ch);
    } else if (ch === '}' && tplBraces[tplBraces.length - 1] === 0) {
      tplBraces.pop();
      i += 1;
      skipString('`');
    } else if (ch === '{' || ch === '}') {
      if (tplBraces.length > 0) tplBraces[tplBraces.length - 1] += ch === '{' ? 1 : -1;
      prevTokenKind = 'punct';
      prevTokenVal = ch;
      i += 1;
    } else if (/[A-Za-z0-9_$]/.test(ch)) {
      const isId = !/[0-9]/.test(ch);
      const start = i;
      while (i < source.length && /[A-Za-z0-9_$]/.test(source[i])) i += 1;
      prevTokenKind = isId ? 'ident' : 'other';
      prevTokenVal = source.slice(start, i);
    } else {
      const two = source.slice(i, i + 2);
      if (two === '=>') {
        prevTokenKind = 'punct';
        prevTokenVal = two;
        i += 2;
      } else {
        prevTokenKind = 'punct';
        prevTokenVal = ch;
        i += 1;
      }
    }
  }

  return comments;
}

function scanTsFile(opts: {
  file: string;
  content: string;
  registry: GovernanceRegistry;
  strict: boolean;
  addedLines?: ReadonlySet<number>;
  fileIsAdded: boolean;
  redactPaths: readonly string[];
  activeWaivers: DocRefActiveWaiver[];
}): DocRefFinding[] {
  const { file, content, registry, strict, addedLines, fileIsAdded, redactPaths, activeWaivers } = opts;
  const findings: DocRefFinding[] = [];
  const waivers: WaiverDirective[] = [];
  const retest = `npm run check:refs -- ${file}`;

  // 1. Leading test-title requirement IDs via trace.ts lexer (REQ-GOV-080)
  if (isTestFile(file)) {
    const matches = scanTestFile(content, file);
    for (const m of matches) {
      const meta = registry.reqsById.get(m.id);
      if (meta === undefined) {
        findings.push({
          file,
          line: m.line,
          severity: 'error',
          rule: 'nonexistent-id',
          token: m.id,
          found: `test title leads with undefined requirement ID ${m.id}.`,
          fix: `Test author updates the leading requirement ID on line ${m.line} of ${file} to a defined RFC requirement.`,
          retest,
        });
      } else if (meta.superseded) {
        const succs = meta.activeSuccessors;
        const succText = succs.length > 0 ? `active successor ${succs.join(', ')}` : 'its active replacement';
        findings.push({
          file,
          line: m.line,
          severity: 'error',
          rule: 'superseded-req',
          token: m.id,
          found: `test title leads with superseded requirement ID ${m.id}.`,
          fix: `Test author updates ${m.id} on line ${m.line} of ${file} to ${succText}.`,
          retest,
        });
      }
    }
  }

  // 2. Non-string comments (waivers + IDs/RFI/shorthand/retired CSV)
  const comments = extractTsComments(content);
  for (const comment of comments) {
    const subLines = comment.text.split(/\r?\n/);
    for (let offset = 0; offset < subLines.length; offset += 1) {
      const lineNum = comment.line + offset;
      const cleanedLine = comment.isBlock ? subLines[offset].replace(/^\s*\*\s?/, '') : subLines[offset];
      if (cleanedLine.includes('check-refs-allow:')) {
        const parsed = parseWaiverBody(lineNum, cleanedLine, redactPaths);
        if (parsed !== null) waivers.push(parsed);
        continue;
      }

      const noCode = maskInlineCodeSpans(cleanedLine);
      const policy: BlockScanPolicy = {
        file,
        checkNonexistent: true,
        checkSuperseded: true,
        checkRfi: true,
        checkShorthand: true,
        strictShorthand: strict,
        addedLines,
        fileIsAdded,
        retest,
      };
      scanTextForIdsRfiShorthand(cleanedLine, [{ offset: 0, line: lineNum }], noCode, [{ offset: 0, line: lineNum }], registry, policy, findings);

      const csvHit = /\bdocs\/engineering\/357-[A-Za-z0-9_-]+\.csv\b/.exec(noCode);
      if (csvHit !== null) {
        findings.push({
          file,
          line: lineNum,
          severity: 'error',
          rule: 'retired-csv-link',
          token: csvHit[0],
          found: `source comment references retired shadow ledger ${csvHit[0]}.`,
          fix: `Code author removes the reference to retired ${csvHit[0]} on line ${lineNum} of ${file}.`,
          retest,
        });
      }
    }
  }

  return applyWaivers(file, waivers, findings, activeWaivers, redactPaths);
}

// ============================================================================
// Git diff / staged target discovery and added-line mapping
// ============================================================================

type ChangedFileInfo = {
  rel: string;
  status: 'A' | 'M' | 'T';
  addedLines: Set<number>;
};

function parseAddedLinesByFile(diffText: string): Map<string, Set<number>> {
  const result = new Map<string, Set<number>>();
  let currentFile: string | null = null;
  let newLine = 0;

  for (const rawLine of diffText.split(/\r?\n/)) {
    if (rawLine.startsWith('+++ ')) {
      const target = rawLine.slice(4).trim();
      if (target === '/dev/null') {
        currentFile = null;
      } else {
        currentFile = target.startsWith('b/') ? target.slice(2) : target;
        if (!result.has(currentFile)) result.set(currentFile, new Set());
      }
      continue;
    }
    if (rawLine.startsWith('@@ ')) {
      const hm = /\+(\d+)(?:,(\d+))?/.exec(rawLine);
      if (hm !== null) {
        newLine = Number.parseInt(hm[1], 10);
      }
      continue;
    }
    if (currentFile === null) continue;
    if (rawLine.startsWith('+') && !rawLine.startsWith('+++')) {
      result.get(currentFile)?.add(newLine);
      newLine += 1;
    } else if (rawLine.startsWith(' ')) {
      newLine += 1;
    }
  }

  return result;
}

function parseNameStatusZ(output: string): Array<{ status: 'A' | 'M' | 'T'; rel: string }> {
  const tokens = output.split('\0').filter((t) => t !== '');
  const out: Array<{ status: 'A' | 'M' | 'T'; rel: string }> = [];
  for (let i = 0; i + 1 < tokens.length; i += 2) {
    const code = tokens[i][0];
    const rel = toPosix(tokens[i + 1]);
    if (code === 'A' || code === 'M' || code === 'T') {
      out.push({ status: code, rel });
    }
  }
  return out;
}

function loadBaseDecisions(rootReal: string, baseSpec: string): Map<string, BaseDecisionRow> | null {
  const res = runGit(rootReal, ['show', `${baseSpec}:docs/decisions.md`], true);
  if (!res.ok) return null;
  const parsed = parseDecisions(res.stdout, 'docs/decisions.md');
  const rows = new Map<string, BaseDecisionRow>();
  for (const row of parsed.rows) {
    if (row.id !== '' && !rows.has(row.id)) {
      rows.set(row.id, {
        decision: row.decision,
        rationale: row.rationale,
        supersededBy: row.supersededBy,
      });
    }
  }
  return rows;
}

function collectStagedTargets(rootReal: string): { targets: ChangedFileInfo[]; baseDecisions: Map<string, BaseDecisionRow> | null } {
  const ns = runGit(rootReal, ['diff', '--cached', '--name-status', '--no-ext-diff', '--no-textconv', '--no-renames', '-z', '--diff-filter=AMT', '--']);
  const unified = runGit(rootReal, ['-c', 'core.quotePath=false', 'diff', '--cached', '--unified=0', '--no-ext-diff', '--no-textconv', '--no-renames', '--']);
  const addedByFile = parseAddedLinesByFile(unified.stdout);
  const targets: ChangedFileInfo[] = [];
  for (const item of parseNameStatusZ(ns.stdout)) {
    targets.push({
      rel: item.rel,
      status: item.status,
      addedLines: addedByFile.get(item.rel) ?? new Set(),
    });
  }
  const baseDecisions = loadBaseDecisions(rootReal, 'HEAD');
  return { targets, baseDecisions };
}

function collectDiffTargets(rootReal: string, range: string): { targets: ChangedFileInfo[]; baseDecisions: Map<string, BaseDecisionRow> | null } {
  const endpoints = validateDiffRange(range);
  if (endpoints === null) {
    throw new DocRefsError(
      2,
      'usage-error',
      '.',
      `Invalid --diff range "${range}" (expected <base>..<head> or <base>...<head> with valid non-dash endpoints).`,
      'CLI caller supplies valid <base>..<head> or <base>...<head> endpoints without leading dashes or whitespace.',
      'npm run check:refs -- --help',
    );
  }
  const mbRes = runGit(rootReal, ['merge-base', endpoints.base, endpoints.head]);
  const mergeBase = mbRes.stdout.trim();
  if (mergeBase === '') {
    throw new DocRefsError(
      3,
      'git-error',
      '.',
      'Could not resolve git merge-base for supplied --diff range.',
      'CLI caller ensures full git history is fetched (git fetch --unshallow) and valid refs are supplied.',
      'npm run check:refs -- --help',
    );
  }
  const ns = runGit(rootReal, [
    'diff',
    '--name-status',
    '--no-ext-diff',
    '--no-textconv',
    '--no-renames',
    '-z',
    '--diff-filter=AMT',
    mergeBase,
    endpoints.head,
    '--',
  ]);
  const unified = runGit(rootReal, [
    '-c',
    'core.quotePath=false',
    'diff',
    '--unified=0',
    '--no-ext-diff',
    '--no-textconv',
    '--no-renames',
    mergeBase,
    endpoints.head,
    '--',
  ]);
  const addedByFile = parseAddedLinesByFile(unified.stdout);
  const targets: ChangedFileInfo[] = [];
  for (const item of parseNameStatusZ(ns.stdout)) {
    targets.push({
      rel: item.rel,
      status: item.status,
      addedLines: addedByFile.get(item.rel) ?? new Set(),
    });
  }
  const baseDecisions = loadBaseDecisions(rootReal, mergeBase);
  return { targets, baseDecisions };
}

// ============================================================================
// Main engine: runDocRefs
// ============================================================================

function makeEmptyEnvelope(command: 'check:refs' | 'audit:refs', strict: boolean): DocRefsJsonEnvelope {
  return {
    activeWaivers: [],
    blockingCount: 0,
    command,
    filesScanned: 0,
    filesSkippedBinary: 0,
    findings: [],
    schemaVersion: 1,
    strict,
    warningCount: 0,
  };
}

export function runDocRefs(options: DocRefsOptions): DocRefsResult {
  const command: 'check:refs' | 'audit:refs' = options.all === true ? 'audit:refs' : 'check:refs';
  const strict = Boolean(options.strict);
  const rawRedactPaths = [options.root, path.resolve(options.root)];
  let redactPaths = rawRedactPaths;

  try {
    // Validate mutually exclusive target modes
    const modeCount =
      (options.all === true ? 1 : 0) +
      (options.staged === true ? 1 : 0) +
      (options.diff !== undefined ? 1 : 0) +
      (options.files !== undefined && options.files.length > 0 ? 1 : 0);

    if (modeCount === 0) {
      throw new DocRefsError(
        2,
        'usage-error',
        '.',
        'No target files or mode flag supplied (expected --all, --staged, --diff <range>, or <file...>).',
        'CLI caller passes one target mode (--all, --staged, --diff <range>, or explicit file paths).',
        'npm run check:refs -- --help',
      );
    }
    if (modeCount > 1) {
      throw new DocRefsError(
        2,
        'usage-error',
        '.',
        'Conflicting target modes supplied (--all, --staged, --diff, and positional <file...> are mutually exclusive).',
        'CLI caller specifies exactly one target mode and reruns.',
        'npm run check:refs -- --help',
      );
    }
    if (options.diff !== undefined && validateDiffRange(options.diff) === null) {
      throw new DocRefsError(
        2,
        'usage-error',
        '.',
        `Invalid --diff range "${options.diff}" (expected <base>..<head> or <base>...<head> with non-dash endpoints).`,
        'CLI caller supplies valid non-dash revision endpoints separated by .. or ... and reruns.',
        'npm run check:refs -- --help',
      );
    }

    const rootReal = resolveSafeRoot(options.root);
    redactPaths = [...rawRedactPaths, rootReal];
    const caches = createFsCaches(rootReal);
    const generatedRules = loadGeneratedRules(caches);
    const registry = loadGovernanceRegistry(caches, redactPaths);

    type TargetSpec = {
      rawPath: string;
      explicit: boolean;
      status?: 'A' | 'M' | 'T';
      addedLines?: Set<number>;
    };

    const targetSpecs: TargetSpec[] = [];
    let baseDecisions: ReadonlyMap<string, BaseDecisionRow> | null | undefined;

    if (options.all === true) {
      let tracked: string[];
      try {
        tracked = trackedFiles(rootReal);
      } catch (err) {
        throw new DocRefsError(
          3,
          'git-error',
          '.',
          `Failed to list tracked repository files: ${err instanceof Error ? err.message : String(err)}.`,
          'CLI caller runs audit:refs inside a valid git repository.',
          'npm run audit:refs',
        );
      }
      for (const rel of tracked) {
        const posixRel = toPosix(rel);
        if (isActiveAuditCandidate(posixRel)) {
          targetSpecs.push({ rawPath: posixRel, explicit: false });
        }
      }
    } else if (options.staged === true) {
      const staged = collectStagedTargets(rootReal);
      baseDecisions = staged.baseDecisions;
      for (const item of staged.targets) {
        targetSpecs.push({ rawPath: item.rel, explicit: false, status: item.status, addedLines: item.addedLines });
      }
    } else if (options.diff !== undefined) {
      const diffed = collectDiffTargets(rootReal, options.diff);
      baseDecisions = diffed.baseDecisions;
      for (const item of diffed.targets) {
        targetSpecs.push({ rawPath: item.rel, explicit: false, status: item.status, addedLines: item.addedLines });
      }
    } else if (options.files !== undefined) {
      for (const f of options.files) {
        targetSpecs.push({ rawPath: f, explicit: true });
      }
    }

    const allFindings: DocRefFinding[] = [];
    const activeWaivers: DocRefActiveWaiver[] = [];
    let filesScanned = 0;
    let filesSkippedBinary = 0;
    const seenRel = new Set<string>();

    for (const spec of targetSpecs) {
      const rawPosix = toPosix(spec.rawPath);
      if (!spec.explicit) {
        if (rawPosix === '.scratch' || rawPosix.startsWith('.scratch/') || rawPosix.startsWith('node_modules/') || isMacosMetadata(rawPosix)) {
          continue;
        }
        if (isLinguistGenerated(rawPosix, generatedRules)) continue;
      }

      // REQ-GOV-087, REQ-GOV-088, REQ-GOV-094: explicit targets must match on-disk path case exactly; a mismatch fails
      // closed before any content scan on case-insensitive file systems.
      if (spec.explicit) {
        const caseMismatch = findTargetCaseMismatch(caches, spec.rawPath);
        if (caseMismatch !== null) {
          const safeRel = sanitizeSingleLine(caseMismatch.rel, redactPaths);
          const onDisk = caseMismatch.onDisk.map((p) => sanitizeSingleLine(p, redactPaths));
          allFindings.push({
            file: safeRel,
            line: 1,
            severity: 'error',
            rule: 'path-case-mismatch',
            token: safeRel,
            found: `explicit target ${safeRel} differs in case from on-disk entry ${onDisk.join(' or ')}; refusing to scan it.`,
            fix:
              onDisk.length === 1
                ? `CLI caller reruns npm run check:refs with the exact on-disk path ${onDisk[0]}.`
                : `CLI caller reruns npm run check:refs with one exact on-disk path: ${onDisk.join(' or ')}.`,
            retest: `npm run check:refs -- ${onDisk[0]}`,
          });
          continue;
        }
      }

      const check = checkContainedPath(caches, spec.rawPath, { caseSensitive: false, allowDirectory: false });
      if (check.status === 'symlink-escape') {
        const safeRel = sanitizeSingleLine(toPosix(check.rel), redactPaths);
        allFindings.push({
          file: safeRel,
          line: 1,
          severity: 'error',
          rule: 'symlink-escape',
          token: safeRel,
          found: sanitizeSingleLine(`refusing uncontained or symlinked target (${check.reason}).`, redactPaths),
          fix: `Repository maintainer replaces symlinked or out-of-repo target ${safeRel} with a regular file inside the repository root.`,
          retest: command === 'audit:refs' ? 'npm run audit:refs' : `npm run check:refs -- ${safeRel}`,
        });
        continue;
      }
      if (check.status === 'missing') {
        if (spec.explicit) {
          throw new DocRefsError(
            3,
            'missing-file',
            check.rel,
            `Target file ${check.rel} does not exist.`,
            `CLI caller verifies the path ${check.rel} and reruns npm run check:refs -- ${check.rel}.`,
            `npm run check:refs -- ${check.rel}`,
          );
        }
        continue;
      }

      const rel = check.rel;
      if (seenRel.has(rel)) continue;
      seenRel.add(rel);

      const isScratch = rel === '.scratch' || rel.startsWith('.scratch/');
      const isNodeModules = rel === 'node_modules' || rel.startsWith('node_modules/');
      const isMacos = isMacosMetadata(rel);
      if (isScratch || isNodeModules || isMacos) {
        if (spec.explicit) {
          const reason = isScratch ? 'ignored .scratch path' : isNodeModules ? 'ignored node_modules path' : 'ignored macOS metadata file';
          allFindings.push({
            file: rel,
            line: 1,
            severity: 'warning',
            rule: 'skipped-explicit-target',
            token: rel,
            found: `skipped explicit target ${rel} (${reason}).`,
            fix: `CLI caller omits ignored target ${rel} and passes active repository files to npm run check:refs.`,
            retest: 'npm run audit:refs',
          });
        }
        continue;
      }
      if (isLinguistGenerated(rel, generatedRules)) {
        if (spec.explicit) {
          allFindings.push({
            file: rel,
            line: 1,
            severity: 'warning',
            rule: 'skipped-explicit-target',
            token: rel,
            found: `skipped explicit target ${rel} (linguist-generated=true file).`,
            fix: `CLI caller edits the canonical source instead of generated file ${rel} and omits ${rel} from npm run check:refs.`,
            retest: 'npm run audit:refs',
          });
        }
        continue;
      }

      // REQ-GOV-055: retired 357-*.csv file check
      if (RETIRED_CSV_PATH_RE.test(rel)) {
        filesScanned += 1;
        allFindings.push({
          file: rel,
          line: 1,
          severity: 'error',
          rule: 'retired-csv-file',
          token: rel,
          found: `retired shadow ledger file ${rel} is still present.`,
          fix: `Repository maintainer deletes retired shadow ledger ${rel} once lossless migration preconditions are complete.`,
          retest: 'npm run audit:refs',
        });
        continue;
      }

      // Binary detection via NUL byte in first 8 KiB (REQ-GOV-080, REQ-HRN-071)
      if (isBinaryFile(check.abs, rel)) {
        filesSkippedBinary += 1;
        continue;
      }

      // Skip non-text / unsupported extensions (and non-guide Markdown inside code trees)
      const isCodeTreeNonGuideMarkdown = isCodeTreePath(rel) && isMarkdownFile(rel) && !isGuideMarkdown(rel);
      const isSupported = (!isCodeTreeNonGuideMarkdown && isMarkdownFile(rel)) || rel === 'docs/features.json' || isTsFile(rel);
      if (!isSupported) {
        if (spec.explicit) {
          const reason = isCodeTreeNonGuideMarkdown
            ? 'unsupported non-guide Markdown inside code tree'
            : 'unsupported file type or extension (supported targets are Markdown, TypeScript, and docs/features.json)';
          allFindings.push({
            file: rel,
            line: 1,
            severity: 'warning',
            rule: 'skipped-explicit-target',
            token: rel,
            found: `skipped explicit target ${rel} (${reason}).`,
            fix: `CLI caller omits unsupported target ${rel} and passes supported Markdown, TypeScript, or docs/features.json files to npm run check:refs.`,
            retest: 'npm run audit:refs',
          });
        }
        continue;
      }

      // File size caps (REQ-GOV-080)
      const isDecisions = rel === 'docs/decisions.md';
      const maxCap = isDecisions ? DECISIONS_MAX_BYTES : ACTIVE_TEXT_MAX_BYTES;
      if (check.stat.size > maxCap) {
        filesScanned += 1;
        allFindings.push({
          file: rel,
          line: 1,
          severity: 'error',
          rule: 'file-too-large',
          token: `${check.stat.size} bytes`,
          found: `active text file ${rel} is ${check.stat.size} bytes, exceeding the ${maxCap}-byte cap.`,
          fix: `Repository maintainer splits or archives ${rel} below ${maxCap} bytes and reruns checks.`,
          retest: `npm run check:refs -- ${rel}`,
        });
        continue;
      }

      if (isDecisions && check.stat.size > DECISIONS_WARN_BYTES) {
        allFindings.push({
          file: rel,
          line: 1,
          severity: 'warning',
          rule: 'decisions-size-notice',
          token: `${check.stat.size} bytes`,
          found: `docs/decisions.md is ${check.stat.size} bytes (above the ${DECISIONS_WARN_BYTES}-byte advisory threshold).`,
          fix: 'Session commander files a decision-log sharding/archive issue before docs/decisions.md approaches the 4 MiB cap.',
          retest: 'npm run check:refs -- docs/decisions.md',
        });
      }

      const content = readUtf8Safe(check.abs, rel);
      filesScanned += 1;

      if (isMarkdownFile(rel)) {
        const fileFindings = scanMarkdownFile({
          file: rel,
          content,
          registry,
          caches,
          strict,
          addedLines: spec.addedLines,
          fileIsAdded: spec.status === 'A',
          baseDecisions: isDecisions ? baseDecisions : undefined,
          redactPaths,
          activeWaivers,
        });
        for (const f of fileFindings) allFindings.push(f);
      } else if (rel === 'docs/features.json') {
        const fileFindings = scanFeaturesJsonFile({
          content,
          registry,
          strict,
          addedLines: spec.addedLines,
          fileIsAdded: spec.status === 'A',
          redactPaths,
        });
        for (const f of fileFindings) allFindings.push(f);
      } else if (isTsFile(rel)) {
        const fileFindings = scanTsFile({
          file: rel,
          content,
          registry,
          strict,
          addedLines: spec.addedLines,
          fileIsAdded: spec.status === 'A',
          redactPaths,
          activeWaivers,
        });
        for (const f of fileFindings) allFindings.push(f);
      }
    }

    // Sanitize and deterministically sort every finding and active waiver
    const cleanFindings: DocRefFinding[] = allFindings
      .map((f) => ({
        file: sanitizeSingleLine(toPosix(f.file), redactPaths),
        fix: sanitizeSingleLine(f.fix, redactPaths),
        found: sanitizeSingleLine(f.found, redactPaths),
        line: f.line,
        retest: sanitizeSingleLine(f.retest, redactPaths),
        rule: sanitizeSingleLine(f.rule, redactPaths),
        severity: f.severity,
        token: sanitizeSingleLine(f.token, redactPaths),
      }))
      .sort(
        (a, b) =>
          compareByteOrder(a.file, b.file) ||
          a.line - b.line ||
          compareByteOrder(a.rule, b.rule) ||
          compareByteOrder(a.token, b.token) ||
          compareByteOrder(a.found, b.found),
      );

    const cleanWaivers: DocRefActiveWaiver[] = activeWaivers
      .map((w) => ({
        file: sanitizeSingleLine(toPosix(w.file), redactPaths),
        line: w.line,
        reason: sanitizeSingleLine(w.reason, redactPaths),
        token: sanitizeSingleLine(w.token, redactPaths),
      }))
      .sort((a, b) => compareByteOrder(a.file, b.file) || a.line - b.line || compareByteOrder(a.token, b.token) || compareByteOrder(a.reason, b.reason));

    const blockingFindings = cleanFindings.filter((f) => f.severity === 'error');
    const warningFindings = cleanFindings.filter((f) => f.severity === 'warning');
    const exitCode: 0 | 1 = blockingFindings.length > 0 ? 1 : 0;

    const envelope: DocRefsJsonEnvelope = {
      activeWaivers: cleanWaivers,
      blockingCount: blockingFindings.length,
      command,
      filesScanned,
      filesSkippedBinary,
      findings: cleanFindings,
      schemaVersion: 1,
      strict,
      warningCount: warningFindings.length,
    };

    if (options.json === true) {
      return {
        envelope,
        exitCode,
        stdout: toCanonicalJson(envelope),
        stderr: '',
      };
    }

    const outLines: string[] = [
      `${command}: scanned ${filesScanned} file(s) (${blockingFindings.length} blocking, ${warningFindings.length} warning, ${cleanWaivers.length} active waiver(s)).`,
    ];
    if (filesSkippedBinary > 0) {
      outLines.push(
        `Notice: skipped ${filesSkippedBinary} binary file(s) (NUL byte in first 8 KiB); confirm binary files belong outside active text documentation if unexpected.`,
      );
    }
    for (const w of cleanWaivers) {
      outLines.push(`Active waiver: ${w.file}:${w.line} [${w.token}] ${w.reason}`);
    }
    for (const f of warningFindings) {
      outLines.push('', formatFindingText(f));
    }

    const stdout = `${outLines.join('\n')}\n`;
    const stderr = blockingFindings.length > 0 ? `${blockingFindings.map((f) => formatFindingText(f)).join('\n\n')}\n` : '';

    return { envelope, exitCode, stdout, stderr };
  } catch (err) {
    const envelope = makeEmptyEnvelope(command, strict);
    if (err instanceof DocRefsError) {
      const block = formatErrorBlock(err.file, 1, err.rule, err.message, err.fix, err.retest, redactPaths);
      return {
        envelope,
        exitCode: err.exitCode,
        stdout: '',
        stderr: `${block}\n`,
      };
    }
    const detail = err instanceof Error ? err.message : String(err);
    const block = formatErrorBlock(
      '.',
      1,
      'internal-error',
      `Unexpected internal error: ${detail}`,
      'Tooling maintainer inspects repository permissions and environment and reruns npm run check:refs.',
      command === 'audit:refs' ? 'npm run audit:refs' : 'npm run check:refs -- --help',
      redactPaths,
    );
    return {
      envelope,
      exitCode: 3,
      stdout: '',
      stderr: `${block}\n`,
    };
  }
}

// ============================================================================
// CLI entrypoint
// ============================================================================

export function runCli(argv: readonly string[], io?: CliIo): number {
  const out = io?.stdout ?? ((text: string) => process.stdout.write(text));
  const err = io?.stderr ?? ((text: string) => process.stderr.write(text));

  let root = REPO_ROOT;
  let all = false;
  let staged = false;
  let diff: string | undefined;
  let strict = false;
  let json = false;
  const files: string[] = [];
  let afterDoubleDash = false;

  const usageFail = (detail: string, fix: string): number => {
    const block = formatErrorBlock('.', 1, 'usage-error', detail, fix, 'npm run check:refs -- --help', [root]);
    err(`${block}\n`);
    return 2;
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (afterDoubleDash) {
      files.push(arg);
      continue;
    }
    if (arg === '--') {
      afterDoubleDash = true;
      continue;
    }
    if (arg === '--help' || arg === '-h') {
      out(USAGE);
      return 0;
    }
    if (arg === '--all') {
      all = true;
      continue;
    }
    if (arg === '--staged') {
      staged = true;
      continue;
    }
    if (arg === '--strict') {
      strict = true;
      continue;
    }
    if (arg === '--json') {
      json = true;
      continue;
    }
    if (arg === '--diff') {
      const next = argv[i + 1];
      if (next === undefined) {
        return usageFail('Missing value for --diff.', 'CLI caller supplies --diff <base>..<head> or --diff <base>...<head>.');
      }
      diff = next;
      i += 1;
      continue;
    }
    if (arg.startsWith('--diff=')) {
      diff = arg.slice('--diff='.length);
      continue;
    }
    if (arg === '--root') {
      const next = argv[i + 1];
      if (next === undefined || next === '') {
        return usageFail('Missing directory path for --root.', 'CLI caller supplies --root <dir> pointing to a valid repository root.');
      }
      root = path.resolve(next);
      i += 1;
      continue;
    }
    if (arg.startsWith('--root=')) {
      const val = arg.slice('--root='.length);
      if (val === '') {
        return usageFail('Missing directory path for --root=.', 'CLI caller supplies --root=<dir> pointing to a valid repository root.');
      }
      root = path.resolve(val);
      continue;
    }
    if (arg.startsWith('-')) {
      return usageFail(`Unknown option "${arg}".`, 'CLI caller removes the unknown flag (or passes -- before leading-dash filenames).');
    }
    files.push(arg);
  }

  const res = runDocRefs({
    root,
    all,
    staged,
    diff,
    strict,
    json,
    files: files.length > 0 ? files : undefined,
  });

  if (res.stdout !== '') out(res.stdout);
  if (res.stderr !== '') err(res.stderr);
  return res.exitCode;
}

if (import.meta.main || (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))) {
  process.exitCode = runCli(process.argv.slice(2));
}
