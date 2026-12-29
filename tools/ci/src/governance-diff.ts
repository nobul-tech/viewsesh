// Diff-derived five-entity PR governance transition checker (RFC-0040 REQ-GOV-090 to REQ-GOV-092;
// RFC-0016 REQ-DLV-065; D2ffd-005, D65ce-063, D40ff-008).
// Validates governance transitions between `<mergeBase>` and `<headSha>` without introducing new
// always-required PR template headings (`## Decision rollout` is enforced conditionally when
// `docs/decisions.md` changes). Exit codes: 0 clean/help, 1 findings, 2 usage error, 3 internal error.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { type DecisionRow, isPlaceholderText, parseDecisions } from '../../governance/src/decisions.ts';
import { parseFrontmatter, type RfcStatus, stripDisallowedCodePoints } from '../../governance/src/frontmatter.ts';
import { OUTPUT_FILES, runGovernanceSync } from '../../governance/src/governance-sync.ts';
import { runTrace } from '../../governance/src/trace.ts';
import { runDocRefs } from '../../repo-check/src/doc-refs.ts';
import { BODY_FILE_OPTIONS, bodyFileFromArgs, parseDecisionRollout, parsePrBody } from './pr-body.ts';

export type ParsedGitRange = { base: string; head: string; dots: '..' | '...' };

export type GovernanceDiffFinding = {
  req: string;
  file: string;
  entity?: string;
  defect: string;
  owner: string;
  action: string;
};

export type GovernanceDiffAuditNotice = {
  req: string;
  file: string;
  decisionId: string;
  message: string;
};

export type GovernanceDiffOptions = {
  root: string;
  range: string;
  prBody: string;
  prAuthorLogin?: string;
  botAuthorsPath?: string;
  draft?: boolean;
};

export type GovernanceDiffResult = {
  ok: boolean;
  exitCode: 0 | 1 | 2 | 3;
  findings: GovernanceDiffFinding[];
  auditNotices: GovernanceDiffAuditNotice[];
  botExemptRevoked: boolean;
  governanceChanged: boolean;
  stdout: string;
  stderr: string;
};

export type RawDiffEntry = {
  oldMode: string;
  newMode: string;
  status: 'A' | 'D' | 'M' | 'T';
  path: string;
};

export type ResolvedRange = { ok: true; baseSha: string; headSha: string; mergeBase: string } | { ok: false; exitCode: 2 | 3; message: string };

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const DECISIONS_PATH = 'docs/decisions.md';
const PRINCIPLES_PATH = 'docs/design-principles.md';
const FEATURES_PATH = 'docs/features.json';
const BOT_AUTHORS_PATH = '.github/bot-authors.json';
const TRACEABILITY_PATH = 'docs/traceability.md';
const NUMBERED_RFC_RE = /^rfcs\/(\d{4})-[^/]+\.md$/;
const REQ_ID_RE = /^REQ-[A-Z]+-\d+$/;
const REQ_ID_GLOBAL_RE = /\bREQ-[A-Z]+-\d+\b/g;
const SPECIAL_MODES: ReadonlySet<string> = new Set(['120000', '160000']);
const DERIVED_INDEX_PATHS: ReadonlySet<string> = new Set<string>([...OUTPUT_FILES, TRACEABILITY_PATH]);
const ACCEPTANCE_BY_RE = /^(?:commander|session commander [0-9a-f]{4})$/i;
const CONDITIONAL_ACCEPT_RE = /\b(?:conditional(?:ly)?|once|subject to)\b/i;
const DECISION_ID_RE = /^D[0-9a-f]{4}-\d{3}$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ALLOWED_EMAILS: ReadonlySet<string> = new Set(['info@nobul.tech', 'jose@nobul.tech']);
const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const UNIX_HOST_PATH_RE = /(?:\/Users|\/home|\/private|\/var|\/tmp)\/[^\s"'<>|:,;)\]]+/g;
const WIN_HOST_PATH_RE = /[A-Za-z]:[\\/][^\s"'<>|:,;)\]]*/g;
const RFC_LIST_LEAD_RE = /^Accept(?:ed)?\s+((?:`?RFC-\d{4}`?(?:\s+\([^)]+\))?(?:\s+v\d+\.\d+)?(?:\s*(?:,|and|&)\s*)?)+)\b/i;
const RFC_PASSIVE_LIST_RE = /^((?:`?RFC-\d{4}`?(?:\s+\([^)]+\))?(?:\s+v\d+\.\d+)?(?:\s*(?:,|and|&)\s*)?)+)\s+(?:is|was|are|were)\s+accepted\b/i;

const USAGE = `Usage: node tools/ci/src/governance-diff.ts --range <base..head> [options]

Checks diff-derived five-entity governance transitions between <mergeBase> and <head>
(RFC-0040 REQ-GOV-090 to REQ-GOV-092, RFC-0016 REQ-DLV-065).

Options:
  --root <dir>          Repository root (default: this repository)
  --range <base..head>  Git range (<A>..<B> or <A>...<B>; required)
  --body-file <file>    Pull request body Markdown file
  --pr-body-file <file> Same as --body-file (together they must name the same file)
  --event <file>        GitHub pull_request event JSON
  --author <login>      Pull request author login
  --bot-authors <file>  Path to bot-authors.json (default: <mergeBase>:.github/bot-authors.json)
  --draft               Mark pull request as draft (identical checks apply)
  -h, --help            Print this usage text

Exit codes: 0 clean/help, 1 findings, 2 usage error, 3 internal error.
`;

function cleanGitEnv(): Record<string, string | undefined> {
  const env: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (!/^GIT_/i.test(k)) env[k] = v;
  }
  return env;
}

function runGit(root: string, args: readonly string[]): { status: number; stdout: string; stderr: string } {
  const r = spawnSync('git', ['-C', root, ...args], {
    encoding: 'utf8',
    env: cleanGitEnv(),
    maxBuffer: 32 * 1024 * 1024,
    shell: false,
  });
  if (r.error !== undefined) throw new Error(`git ${args[0] ?? ''} failed to start: ${r.error.message}`);
  if (r.status === null) throw new Error(`git ${args[0] ?? ''} terminated by signal`);
  return { status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

/** Sanitizes untrusted diagnostic strings by stripping REQ-HRN-108 code points and redacting host paths and non-allowlisted emails (P11). */
export function sanitizeText(value: string): string {
  const cleaned = stripDisallowedCodePoints(value)
    .replace(UNIX_HOST_PATH_RE, '[redacted-path]')
    .replace(WIN_HOST_PATH_RE, '[redacted-path]')
    .replace(EMAIL_RE, (m) => (ALLOWED_EMAILS.has(m.toLowerCase()) ? m : '[redacted-email]'));
  return cleaned.trim();
}

function isValidRefToken(ref: string): boolean {
  if (ref === '' || ref.startsWith('-')) return false;
  for (let i = 0; i < ref.length; i += 1) {
    const code = ref.charCodeAt(i);
    if (code <= 0x20 || code === 0x7f) return false;
  }
  return !/\s/.test(ref);
}

/** REQ-GOV-090: splits and validates `<base>..<head>` or `<base>...<head>`, rejecting invalid or leading-dash endpoints. */
export function parseGitRange(range: string): ParsedGitRange | null {
  if (range === '') return null;
  for (let i = 0; i < range.length; i += 1) {
    const code = range.charCodeAt(i);
    if (code <= 0x20 || code === 0x7f) return null;
  }
  if (/\s/.test(range)) return null;
  const runs = [...range.matchAll(/\.{2,}/g)];
  if (runs.length !== 1) return null;
  const run = runs[0];
  if (run === undefined || run.index === undefined) return null;
  const dots = run[0];
  if (dots !== '..' && dots !== '...') return null;
  const base = range.slice(0, run.index);
  const head = range.slice(run.index + dots.length);
  if (!isValidRefToken(base) || !isValidRefToken(head)) return null;
  return { base, head, dots };
}

function normalizePosix(relPath: string): string {
  const p = relPath.replaceAll('\\', '/');
  return p.startsWith('./') ? p.slice(2) : p;
}

/** REQ-GOV-090, REQ-GOV-092: true for governance entity sources and `.github/bot-authors.json`. */
export function isGovernanceOrBotListPath(relPath: string): boolean {
  const p = normalizePosix(relPath);
  if (p === PRINCIPLES_PATH || p === DECISIONS_PATH || p === FEATURES_PATH || p === BOT_AUTHORS_PATH) return true;
  return NUMBERED_RFC_RE.test(p);
}

function isDerivedIndexPath(relPath: string): boolean {
  return DERIVED_INDEX_PATHS.has(normalizePosix(relPath));
}

/** Resolves a validated Git range to `(baseSha, headSha, mergeBase)`, failing closed (exit 3) on shallow clones or unresolvable refs. */
export function resolveRangeEndpoints(root: string, range: string): ResolvedRange {
  const parsed = parseGitRange(range);
  if (parsed === null) {
    return { ok: false, exitCode: 2, message: 'invalid --range: expected <base>..<head> or <base>...<head> with valid non-option refs' };
  }

  let shallowRes: { status: number; stdout: string; stderr: string };
  try {
    shallowRes = runGit(root, ['rev-parse', '--is-shallow-repository']);
  } catch (err) {
    return { ok: false, exitCode: 3, message: sanitizeText(err instanceof Error ? err.message : String(err)) };
  }
  if (shallowRes.status !== 0) {
    return { ok: false, exitCode: 3, message: sanitizeText(`git rev-parse --is-shallow-repository failed: ${shallowRes.stderr}`) };
  }
  if (shallowRes.stdout.trim() === 'true') {
    return {
      ok: false,
      exitCode: 3,
      message: 'shallow repository detected; run "git fetch --unshallow" (or checkout with fetch-depth: 0) before running governance checks',
    };
  }

  const baseRes = runGit(root, ['rev-parse', '--verify', '--end-of-options', `${parsed.base}^{commit}`]);
  if (baseRes.status !== 0 || baseRes.stdout.trim() === '') {
    return { ok: false, exitCode: 3, message: sanitizeText(`unable to resolve base ref "${parsed.base}": ${baseRes.stderr}`) };
  }
  const headRes = runGit(root, ['rev-parse', '--verify', '--end-of-options', `${parsed.head}^{commit}`]);
  if (headRes.status !== 0 || headRes.stdout.trim() === '') {
    return { ok: false, exitCode: 3, message: sanitizeText(`unable to resolve head ref "${parsed.head}": ${headRes.stderr}`) };
  }

  const baseSha = baseRes.stdout.trim();
  const headSha = headRes.stdout.trim();
  const mbRes = runGit(root, ['merge-base', baseSha, headSha]);
  if (mbRes.status !== 0 || mbRes.stdout.trim() === '') {
    return {
      ok: false,
      exitCode: 3,
      message: `unable to compute merge-base between ${parsed.base} and ${parsed.head}; run "git fetch --unshallow" or fetch full branch history`,
    };
  }

  return { ok: true, baseSha, headSha, mergeBase: mbRes.stdout.trim() };
}

/** Lists raw diff entries between `mergeBase` and `headSha` (`--no-ext-diff --no-textconv --no-renames --diff-filter=ADMT`). */
export function listRawDiffEntries(root: string, mergeBase: string, headSha: string): RawDiffEntry[] {
  if (mergeBase === headSha) return [];
  const res = runGit(root, [
    'diff',
    '--raw',
    '-z',
    '--no-ext-diff',
    '--no-textconv',
    '--no-renames',
    '--diff-filter=ADMT',
    '--end-of-options',
    mergeBase,
    headSha,
    '--',
  ]);
  if (res.status !== 0) {
    throw new Error(`git diff --raw failed: ${sanitizeText(res.stderr)}`);
  }
  const parts = res.stdout.split('\0');
  const entries: RawDiffEntry[] = [];
  for (let i = 0; i + 1 < parts.length; i += 2) {
    const meta = (parts[i] ?? '').trim();
    const rawPath = parts[i + 1] ?? '';
    if (meta === '' || rawPath === '') continue;
    if (!meta.startsWith(':')) continue;
    const fields = meta.slice(1).split(' ');
    const oldMode = fields[0] ?? '';
    const newMode = fields[1] ?? '';
    const statusChar = (fields[4] ?? '')[0];
    if (statusChar !== 'A' && statusChar !== 'D' && statusChar !== 'M' && statusChar !== 'T') continue;
    entries.push({ oldMode, newMode, status: statusChar, path: normalizePosix(rawPath) });
  }
  return entries;
}

function readBlobAtRef(root: string, ref: string, relPath: string): { exists: boolean; mode: string; content: string } {
  const ls = runGit(root, ['ls-tree', ref, '--', relPath]);
  if (ls.status !== 0) throw new Error(`git ls-tree ${ref} -- ${relPath} failed: ${sanitizeText(ls.stderr)}`);
  const line = ls.stdout.trim();
  if (line === '') return { exists: false, mode: '', content: '' };
  const mode = line.split(/\s+/)[0] ?? '';
  if (SPECIAL_MODES.has(mode)) return { exists: true, mode, content: '' };
  const show = runGit(root, ['show', `${ref}:${relPath}`]);
  if (show.status !== 0) throw new Error(`git show ${ref}:${relPath} failed: ${sanitizeText(show.stderr)}`);
  return { exists: true, mode, content: show.stdout };
}

/**
 * REQ-GOV-092(6): evaluates bot allow-list membership using `<ref>:.github/bot-authors.json`
 * (never reading untrusted head checkout). Falls back to disk only when an explicit external
 * `botAuthorsPath` outside `root/.github/bot-authors.json` is supplied.
 */
export function isAllowListedBotAtRef(root: string, login: string | undefined, ref: string, botAuthorsPath?: string): boolean {
  if (!login?.trim()) return false;
  const target = login.trim().toLowerCase();
  const defaultBotPath = path.resolve(root, '.github', 'bot-authors.json');
  let raw: string | null = null;
  let sourceLabel = `${sanitizeText(ref)}:${BOT_AUTHORS_PATH}`;

  if (botAuthorsPath !== undefined && path.resolve(botAuthorsPath) !== defaultBotPath) {
    const abs = path.resolve(botAuthorsPath);
    if (!fs.existsSync(abs)) return false;
    raw = fs.readFileSync(abs, 'utf8');
    const rel = path.relative(path.resolve(root), abs);
    sourceLabel = rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel) ? normalizePosix(rel) : '<external bot-authors file>';
  } else {
    const blob = readBlobAtRef(root, ref, BOT_AUTHORS_PATH);
    if (!blob.exists) return false;
    if (SPECIAL_MODES.has(blob.mode)) {
      throw new Error(`disallowed Git mode ${blob.mode} on ${BOT_AUTHORS_PATH} at ${sanitizeText(ref)}`);
    }
    raw = blob.content;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`malformed bot allow-list in ${sourceLabel}: invalid JSON syntax. Action: repair the bot allow-list JSON and re-run npm run pr:preflight.`);
  }
  if (typeof parsed !== 'object' || parsed === null || !Array.isArray((parsed as { bots?: unknown }).bots)) {
    throw new Error(
      `malformed bot allow-list in ${sourceLabel}: expected object with "bots" array. Action: restore the "bots" array in the bot allow-list and re-run npm run pr:preflight.`,
    );
  }
  for (const b of (parsed as { bots: unknown[] }).bots) {
    if (typeof b === 'object' && b !== null && typeof (b as { login?: unknown }).login === 'string') {
      if ((b as { login: string }).login.trim().toLowerCase() === target) return true;
    }
  }
  return false;
}

type RfcMeta = {
  status: RfcStatus | null;
  acceptedDate?: string;
  acceptedBy?: string;
};

function parseRawFrontmatterFields(raw: string): Map<string, string> {
  const fields = new Map<string, string>();
  const norm = raw.replaceAll('\r\n', '\n');
  if (!norm.startsWith('---\n')) return fields;
  const lines = norm.split('\n');
  for (let i = 1; i < lines.length; i += 1) {
    const line = lines[i] ?? '';
    if (line === '---') break;
    const m = /^([A-Za-z_][A-Za-z0-9_-]*):\s*(.*)$/.exec(line);
    if (m === null) continue;
    const key = m[1] ?? '';
    let val = (m[2] ?? '').trim();
    if (val.length >= 2 && ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'")))) {
      val = val.slice(1, -1).trim();
    }
    fields.set(key, val);
  }
  return fields;
}

function normalizeStatus(raw: string | undefined): RfcStatus | null {
  if (raw === undefined) return null;
  const lower = raw.trim().toLowerCase();
  switch (lower) {
    case 'proposed':
      return 'Proposed';
    case 'accepted':
      return 'Accepted';
    case 'implemented':
      return 'Implemented';
    case 'rejected':
      return 'Rejected';
    case 'superseded':
      return 'Superseded';
    default:
      return null;
  }
}

function readRfcMeta(raw: string, file: string, num: string): RfcMeta {
  const norm = raw.replaceAll('\r\n', '\n');
  if (norm.startsWith('---\n')) {
    const parsed = parseFrontmatter(raw, { file, filenameRfc: num });
    if (parsed.ok) {
      return {
        status: parsed.frontmatter.status,
        acceptedDate: parsed.frontmatter.accepted_date,
        acceptedBy: parsed.frontmatter.accepted_by,
      };
    }
    const rawFields = parseRawFrontmatterFields(raw);
    const status = normalizeStatus(rawFields.get('status'));
    const acceptedDate = rawFields.get('accepted_date') || undefined;
    const acceptedBy = rawFields.get('accepted_by') || undefined;
    return { status, acceptedDate, acceptedBy };
  }
  for (const line of norm.split('\n')) {
    const m = /^-\s+Status:\s*(Proposed|Accepted|Implemented|Rejected|Superseded)\b/i.exec(line.trim());
    if (m !== null) return { status: normalizeStatus(m[1]) };
  }
  return { status: null };
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split(/(?<!\\)\|/)
    .map((c) => c.replaceAll('\\|', '|').trim());
}

type ReqRowInfo = {
  id: string;
  superseded: boolean;
  supersededTargets: string[];
};

function extractSupersededTargets(cellText: string): string[] {
  if (!/^Superseded by\b/i.test(cellText)) return [];
  const leadEnd = cellText.search(/[.(\n]/);
  const clause = leadEnd === -1 ? cellText : cellText.slice(0, leadEnd);
  return [...new Set(clause.match(REQ_ID_GLOBAL_RE) ?? [])].sort();
}

function parseRequirementRows(raw: string): Map<string, ReqRowInfo> {
  const rows = new Map<string, ReqRowInfo>();
  const lines = raw.replaceAll('\r\n', '\n').split('\n');
  let start = 0;
  if (lines[0] === '---') {
    for (let i = 1; i < lines.length; i += 1) {
      if (lines[i] === '---') {
        start = i + 1;
        break;
      }
    }
  }
  let fence: [string, number] | null = null;
  for (let i = start; i < lines.length; i += 1) {
    const line = lines[i] ?? '';
    const fm = /^\s{0,3}(`{3,}|~{3,})/.exec(line);
    if (fence !== null) {
      if (fm && fm[1][0] === fence[0] && fm[1].length >= fence[1] && /^\s{0,3}(?:`{3,}|~{3,})\s*$/.test(line)) fence = null;
      continue;
    }
    if (fm) {
      fence = [fm[1][0], fm[1].length];
      continue;
    }
    if (!line.trim().startsWith('|')) continue;
    const hdr = splitTableRow(line);
    if (hdr.length >= 2 && hdr[0]?.toLowerCase() === 'id' && /^requirement\b/i.test(hdr[1] ?? '') && /^\|\s*:?-{3,}/.test((lines[i + 1] ?? '').trim())) {
      for (i += 2; i < lines.length && (lines[i] ?? '').trim().startsWith('|'); i += 1) {
        const cells = splitTableRow(lines[i] ?? '');
        const id = (cells[0] ?? '').replace(/^`|`$/g, '').trim();
        if (!REQ_ID_RE.test(id)) continue;
        const text = cells[1] ?? '';
        const superseded = /^Superseded by\b/i.test(text);
        rows.set(id, { id, superseded, supersededTargets: superseded ? extractSupersededTargets(text) : [] });
      }
      i -= 1;
    }
  }
  return rows;
}

function decisionMatchesRfcAcceptance(decisionText: string, num: string): boolean {
  const exactRe = new RegExp(
    `^(?:\`?RFC-${num}\`?(?:\\s+\\([^)]+\\))?(?:\\s+v\\d+\\.\\d+)?\\s+(?:is|was)\\s+accepted\\b|Accept(?:ed)?\\s+\`?RFC-${num}\`?\\b)`,
    'i',
  );
  if (exactRe.test(decisionText)) return true;
  const rfcTokenRe = new RegExp(`\\bRFC-${num}\\b`, 'i');
  const lead = RFC_LIST_LEAD_RE.exec(decisionText);
  if (lead !== null && rfcTokenRe.test((lead[1] ?? '').replace(/\([^)]*\)/g, ''))) return true;
  const passive = RFC_PASSIVE_LIST_RE.exec(decisionText);
  if (passive !== null && rfcTokenRe.test((passive[1] ?? '').replace(/\([^)]*\)/g, ''))) return true;
  return false;
}

function stripLeadingBullet(trimmed: string): string {
  return /^[-*+]\s+/.test(trimmed) ? trimmed.replace(/^[-*+]\s+/, '').trim() : trimmed;
}

function hasReviewAfterDisclosure(prBody: string, num: string, paths: readonly string[]): boolean {
  const parsed = parsePrBody(prBody);
  const rawLines = parsed.sections.get('Review after') ?? [];
  const rfcRe = new RegExp(`\\bRFC-${num}\\b`, 'i');
  let fence: [string, number] | null = null;
  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    const fm = /^(`{3,}|~{3,})/.exec(trimmed);
    if (fence !== null) {
      if (fm && fm[1][0] === fence[0] && fm[1].length >= fence[1] && trimmed.length === fm[1].length) fence = null;
      continue;
    }
    if (fm) {
      fence = [fm[1][0], fm[1].length];
      continue;
    }
    if (trimmed === '') continue;
    const text = stripLeadingBullet(trimmed);
    if (isPlaceholderText(text)) continue;
    if (rfcRe.test(text) || paths.some((p) => p !== '' && text.includes(p))) return true;
  }
  return false;
}

function loadHeadRequirementIndex(root: string, headSha: string): Map<string, { rfcNum: string; status: RfcStatus | null; superseded: boolean }> {
  const index = new Map<string, { rfcNum: string; status: RfcStatus | null; superseded: boolean }>();
  const ls = runGit(root, ['ls-tree', '-r', '--name-only', headSha, '--', 'rfcs']);
  if (ls.status !== 0) return index;
  for (const rawFile of ls.stdout.split(/\r?\n/)) {
    const rel = normalizePosix(rawFile.trim());
    const m = NUMBERED_RFC_RE.exec(rel);
    if (m === null) continue;
    const num = m[1] ?? '';
    const blob = readBlobAtRef(root, headSha, rel);
    if (!blob.exists || SPECIAL_MODES.has(blob.mode)) continue;
    const meta = readRfcMeta(blob.content, rel, num);
    const reqs = parseRequirementRows(blob.content);
    for (const [id, info] of reqs) {
      index.set(id, { rfcNum: num, status: meta.status, superseded: info.superseded });
    }
  }
  return index;
}

function hasYamlFrontmatterRfcOnDisk(root: string): boolean {
  const rfcsDir = path.join(root, 'rfcs');
  if (!fs.existsSync(rfcsDir) || !fs.statSync(rfcsDir).isDirectory()) return false;
  for (const name of fs.readdirSync(rfcsDir)) {
    if (!/^\d{4}-.*\.md$/.test(name)) continue;
    const full = path.join(rfcsDir, name);
    try {
      const st = fs.lstatSync(full);
      if (!st.isFile()) continue;
      const fd = fs.openSync(full, 'r');
      const buf = Buffer.alloc(5);
      const read = fs.readSync(fd, buf, 0, 5, 0);
      fs.closeSync(fd);
      const prefix = buf.subarray(0, read).toString('utf8');
      if (prefix.startsWith('---\n') || prefix.startsWith('---\r\n')) return true;
    } catch {
      // ignore unreadable entry; governance:sync reports it if needed
    }
  }
  return false;
}

function sameStringArray(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function sanitizeFinding(finding: GovernanceDiffFinding): GovernanceDiffFinding {
  return {
    req: sanitizeText(finding.req),
    file: sanitizeText(finding.file),
    ...(finding.entity !== undefined ? { entity: sanitizeText(finding.entity) } : {}),
    defect: sanitizeText(finding.defect),
    owner: sanitizeText(finding.owner),
    action: sanitizeText(finding.action),
  };
}

function sanitizeAuditNotice(notice: GovernanceDiffAuditNotice): GovernanceDiffAuditNotice {
  return {
    req: sanitizeText(notice.req),
    file: sanitizeText(notice.file),
    decisionId: sanitizeText(notice.decisionId),
    message: sanitizeText(notice.message),
  };
}

function computeChangedDecisionIds(baseRows: readonly DecisionRow[], headRows: readonly DecisionRow[]): string[] {
  const baseById = new Map<string, DecisionRow>();
  for (const row of baseRows) {
    if (DECISION_ID_RE.test(row.id) && !baseById.has(row.id)) baseById.set(row.id, row);
  }
  const headById = new Map<string, DecisionRow[]>();
  for (const row of headRows) {
    if (!DECISION_ID_RE.test(row.id)) continue;
    const list = headById.get(row.id);
    if (list === undefined) headById.set(row.id, [row]);
    else list.push(row);
  }

  const changed = new Set<string>();
  for (const [id, rowsForId] of headById) {
    const baseRow = baseById.get(id);
    if (baseRow === undefined) {
      changed.add(id);
      continue;
    }
    if (rowsForId.length > 1) {
      changed.add(id);
      continue;
    }
    const headRow = rowsForId[0];
    if (
      headRow !== undefined &&
      (headRow.decision !== baseRow.decision ||
        headRow.date !== baseRow.date ||
        headRow.by !== baseRow.by ||
        headRow.source !== baseRow.source ||
        headRow.rationale !== baseRow.rationale ||
        headRow.supersededBy !== baseRow.supersededBy)
    ) {
      changed.add(id);
    }
  }
  return [...changed].sort();
}

function scrubInvalidRowIds(text: string, invalidRows: readonly { rawId: string; replacement: string }[]): string {
  let out = text;
  for (const item of invalidRows) {
    if (item.rawId !== '' && out.includes(item.rawId)) {
      out = out.split(item.rawId).join(item.replacement);
    }
  }
  return out;
}

function formatResult(
  exitCode: 0 | 1 | 2 | 3,
  findings: GovernanceDiffFinding[],
  auditNotices: GovernanceDiffAuditNotice[],
  botExemptRevoked: boolean,
  governanceChanged: boolean,
  overrideMessage?: string,
): GovernanceDiffResult {
  const safeFindings = findings.map(sanitizeFinding);
  const safeAuditNotices = auditNotices.map(sanitizeAuditNotice);
  if (exitCode === 2 || exitCode === 3) {
    const msg = sanitizeText(overrideMessage ?? (exitCode === 2 ? 'usage error' : 'internal error'));
    return {
      ok: false,
      exitCode,
      findings: safeFindings,
      auditNotices: safeAuditNotices,
      botExemptRevoked,
      governanceChanged,
      stdout: '',
      stderr: `governance-diff: ${msg}\n`,
    };
  }
  if (safeFindings.length > 0 || exitCode === 1) {
    const lines = safeFindings.map((f) => `${f.req} (${f.file}): ${f.defect} Action: ${f.action}`);
    const body = `${lines.join('\n')}\nRemediation: fix the governance transition findings above and re-run npm run pr:preflight.\n`;
    return {
      ok: false,
      exitCode: 1,
      findings: safeFindings,
      auditNotices: safeAuditNotices,
      botExemptRevoked,
      governanceChanged,
      stdout: '',
      stderr: body,
    };
  }
  const outLines = safeAuditNotices.map((n) => `governance-diff: audit notice (${n.req}, ${n.file}): ${n.message}`);
  outLines.push(governanceChanged ? 'governance-diff: clean' : 'governance-diff: no governance changes');
  return {
    ok: true,
    exitCode: 0,
    findings: [],
    auditNotices: safeAuditNotices,
    botExemptRevoked,
    governanceChanged,
    stdout: `${outLines.join('\n')}\n`,
    stderr: '',
  };
}

/** REQ-GOV-090 to REQ-GOV-092, REQ-DLV-065: validates diff-derived five-entity governance transitions. */
export function runGovernanceDiff(options: GovernanceDiffOptions): GovernanceDiffResult {
  const root = path.resolve(options.root);
  const resolved = resolveRangeEndpoints(root, options.range);
  if (!resolved.ok) {
    return formatResult(resolved.exitCode, [], [], false, false, resolved.message);
  }
  const { mergeBase, headSha } = resolved;
  if (mergeBase === headSha) {
    return formatResult(0, [], [], false, false);
  }

  let entries: RawDiffEntry[];
  try {
    entries = listRawDiffEntries(root, mergeBase, headSha);
  } catch (err) {
    return formatResult(3, [], [], false, false, err instanceof Error ? err.message : String(err));
  }

  const touchedGovOrBot = entries.some((e) => isGovernanceOrBotListPath(e.path));
  const touchedDerived = entries.some((e) => isDerivedIndexPath(e.path));
  const governanceChanged = touchedGovOrBot || touchedDerived;
  const botExemptRevoked = touchedGovOrBot;

  // Verify bot-authors.json at <mergeBase> when a PR author is supplied so malformed mergeBase bot lists fail closed.
  if (options.prAuthorLogin !== undefined && options.prAuthorLogin.trim() !== '') {
    try {
      isAllowListedBotAtRef(root, options.prAuthorLogin, mergeBase, options.botAuthorsPath);
    } catch (err) {
      return formatResult(3, [], [], botExemptRevoked, governanceChanged, err instanceof Error ? err.message : String(err));
    }
  }

  if (!governanceChanged) {
    return formatResult(0, [], [], false, false);
  }

  const findings: GovernanceDiffFinding[] = [];
  const auditNotices: GovernanceDiffAuditNotice[] = [];
  const specialModePaths = new Set<string>();

  // 1. Disallow Git mode 120000 (symlink) and 160000 (gitlink) on governance, bot-list, and derived index paths (REQ-GOV-092).
  for (const entry of entries) {
    if (!isGovernanceOrBotListPath(entry.path) && !isDerivedIndexPath(entry.path)) continue;
    if (SPECIAL_MODES.has(entry.newMode)) {
      specialModePaths.add(entry.path);
      findings.push({
        req: 'REQ-GOV-092',
        file: entry.path,
        defect: `Governance path ${entry.path} uses disallowed Git mode ${entry.newMode} (status ${entry.status}; symlinks and gitlinks are forbidden).`,
        owner: 'PR author',
        action: `Replace ${entry.path} with a regular tracked file (mode 100644), run npm run governance:sync, and re-run npm run pr:preflight.`,
      });
    }
  }

  // Load head and mergeBase decision rows once for REQ-GOV-091 and REQ-GOV-092 checks.
  const headDecisionsById = new Map<string, DecisionRow>();
  const duplicateHeadDecisionIds = new Set<string>();
  const baseDecisionIds = new Set<string>();
  const invalidHeadRowIds: Array<{ rawId: string; replacement: string }> = [];
  let baseDecisionsRows: DecisionRow[] = [];
  let headDecisionsRows: DecisionRow[] = [];
  let headDecisionsDiagnostics: ReturnType<typeof parseDecisions>['diagnostics'] = [];

  try {
    if (!specialModePaths.has(DECISIONS_PATH)) {
      const baseDecBlob = readBlobAtRef(root, mergeBase, DECISIONS_PATH);
      if (baseDecBlob.exists && !SPECIAL_MODES.has(baseDecBlob.mode)) {
        const parsedBase = parseDecisions(baseDecBlob.content, DECISIONS_PATH);
        baseDecisionsRows = parsedBase.rows;
        for (const r of parsedBase.rows) {
          if (DECISION_ID_RE.test(r.id)) baseDecisionIds.add(r.id);
        }
      }

      const headDecBlob = readBlobAtRef(root, headSha, DECISIONS_PATH);
      if (headDecBlob.exists && !SPECIAL_MODES.has(headDecBlob.mode)) {
        const parsedHead = parseDecisions(headDecBlob.content, DECISIONS_PATH);
        headDecisionsRows = parsedHead.rows;
        headDecisionsDiagnostics = parsedHead.diagnostics;
        const seenCounts = new Map<string, number>();
        for (const r of parsedHead.rows) {
          if (DECISION_ID_RE.test(r.id)) seenCounts.set(r.id, (seenCounts.get(r.id) ?? 0) + 1);
          else if (r.id !== '') invalidHeadRowIds.push({ rawId: r.id, replacement: `line-${r.line}` });
        }
        for (const r of parsedHead.rows) {
          if (!DECISION_ID_RE.test(r.id)) continue;
          if ((seenCounts.get(r.id) ?? 0) === 1) headDecisionsById.set(r.id, r);
          else duplicateHeadDecisionIds.add(r.id);
        }
      }
    }
  } catch (err) {
    return formatResult(3, findings, auditNotices, botExemptRevoked, governanceChanged, err instanceof Error ? err.message : String(err));
  }

  // 2. docs/decisions.md checks: conditional ## Decision rollout (REQ-DLV-065) and row immutability / duplicate IDs (REQ-GOV-092).
  const decisionsEntry = entries.find((e) => e.path === DECISIONS_PATH);
  if (decisionsEntry !== undefined && !specialModePaths.has(DECISIONS_PATH)) {
    const rollout = parseDecisionRollout(options.prBody);
    if (rollout.kind === 'missing' || rollout.kind === 'empty' || rollout.kind === 'invalid') {
      const changedDecisionIds = decisionsEntry.status === 'D' ? [] : computeChangedDecisionIds(baseDecisionsRows, headDecisionsRows);
      const changedLabel = changedDecisionIds.join(', ');
      findings.push({
        req: 'REQ-DLV-065',
        file: DECISIONS_PATH,
        entity: changedDecisionIds.length > 0 ? changedLabel : DECISIONS_PATH,
        defect: changedDecisionIds.length > 0 ? `Changed decision(s) ${changedLabel}: ${rollout.defect}` : `${DECISIONS_PATH} changed: ${rollout.defect}`,
        owner: 'PR author',
        action:
          'Complete "## Decision rollout" in the PR body (substantive rollout list or "None \u2014 <reason>" of at least 10 non-whitespace characters), then re-run review and npm run pr:preflight.',
      });
    }

    if (decisionsEntry.status === 'D') {
      findings.push({
        req: 'REQ-GOV-092',
        file: DECISIONS_PATH,
        defect: `${DECISIONS_PATH} cannot be deleted.`,
        owner: 'PR author',
        action: `Restore ${DECISIONS_PATH} and re-run npm run pr:preflight.`,
      });
    } else {
      for (const dupId of [...duplicateHeadDecisionIds].sort()) {
        findings.push({
          req: 'REQ-GOV-092',
          file: DECISIONS_PATH,
          entity: dupId,
          defect: `Duplicate decision ID ${dupId} detected in ${DECISIONS_PATH} (append-shadowing is forbidden).`,
          owner: 'Decision author',
          action: `Assign a unique D<sid4>-<nnn> ID in ${DECISIONS_PATH}, run npm run governance:sync, and re-run npm run pr:preflight.`,
        });
      }

      const firstHeadRowById = new Map<string, DecisionRow>();
      for (const row of headDecisionsRows) {
        if (!firstHeadRowById.has(row.id)) firstHeadRowById.set(row.id, row);
      }

      for (const baseRow of baseDecisionsRows) {
        const headRow = firstHeadRowById.get(baseRow.id);
        if (headRow === undefined) {
          findings.push({
            req: 'REQ-GOV-092',
            file: DECISIONS_PATH,
            entity: baseRow.id,
            defect: `Pre-existing decision row ${baseRow.id} was deleted from ${DECISIONS_PATH}.`,
            owner: 'Decision author',
            action: `Restore decision row ${baseRow.id} verbatim (use superseded_by to supersede a ruling) and re-run npm run pr:preflight.`,
          });
          continue;
        }
        const mutatedCols: string[] = [];
        if (headRow.decision !== baseRow.decision) mutatedCols.push('Decision');
        if (headRow.date !== baseRow.date) mutatedCols.push('Date');
        if (headRow.by !== baseRow.by) mutatedCols.push('By');
        if (headRow.source !== baseRow.source) mutatedCols.push('Source');
        if (baseRow.supersededBy !== '' && headRow.supersededBy !== baseRow.supersededBy) mutatedCols.push('superseded_by');
        if (baseRow.rationale !== '' && headRow.rationale !== baseRow.rationale) mutatedCols.push('rationale');
        if (mutatedCols.length > 0) {
          findings.push({
            req: 'REQ-GOV-092',
            file: DECISIONS_PATH,
            entity: baseRow.id,
            defect: `Pre-existing decision row ${baseRow.id} modified immutable column(s): ${mutatedCols.join(', ')}.`,
            owner: 'Decision author',
            action: `Restore immutable cells on ${baseRow.id} (only blank superseded_by/rationale backfill or appending unique rows is allowed) and re-run npm run pr:preflight.`,
          });
        }
      }

      for (const diag of headDecisionsDiagnostics) {
        if (diag.code === 'duplicate-id') continue;
        const safeEntity = DECISION_ID_RE.test(diag.rowId) ? diag.rowId : `line-${diag.line}`;
        findings.push({
          req: 'REQ-GOV-092',
          file: DECISIONS_PATH,
          entity: safeEntity,
          defect: scrubInvalidRowIds(diag.message, invalidHeadRowIds),
          owner: diag.owner,
          action: `${scrubInvalidRowIds(diag.fix, invalidHeadRowIds)} Then re-run npm run pr:preflight.`,
        });
      }
    }
  }

  // 3. RFC transitions: pair D+A moves by 4-digit RFC number (REQ-GOV-092), enforce REQ-GOV-091 acceptance & Superseded by, and check retirements.
  const addedRfcs = new Map<string, RawDiffEntry>();
  const deletedRfcs = new Map<string, RawDiffEntry>();
  const modifiedRfcs: Array<{ num: string; entry: RawDiffEntry }> = [];

  for (const entry of entries) {
    if (specialModePaths.has(entry.path)) continue;
    const m = NUMBERED_RFC_RE.exec(entry.path);
    if (m === null) continue;
    const num = m[1] ?? '';
    if (entry.status === 'A') addedRfcs.set(num, entry);
    else if (entry.status === 'D') deletedRfcs.set(num, entry);
    else if (entry.status === 'M' || entry.status === 'T') modifiedRfcs.push({ num, entry });
  }

  type RfcTransition =
    | { kind: 'move'; num: string; oldPath: string; newPath: string }
    | { kind: 'add'; num: string; newPath: string }
    | { kind: 'modify'; num: string; oldPath: string; newPath: string }
    | { kind: 'delete'; num: string; oldPath: string };

  const transitions: RfcTransition[] = [];
  for (const [num, addEntry] of addedRfcs) {
    const delEntry = deletedRfcs.get(num);
    if (delEntry !== undefined) {
      transitions.push({ kind: 'move', num, oldPath: delEntry.path, newPath: addEntry.path });
      deletedRfcs.delete(num);
    } else {
      transitions.push({ kind: 'add', num, newPath: addEntry.path });
    }
  }
  for (const { num, entry } of modifiedRfcs) {
    transitions.push({ kind: 'modify', num, oldPath: entry.path, newPath: entry.path });
  }
  for (const [num, delEntry] of deletedRfcs) {
    transitions.push({ kind: 'delete', num, oldPath: delEntry.path });
  }

  let headReqIndex: Map<string, { rfcNum: string; status: RfcStatus | null; superseded: boolean }> | null = null;
  const ensureHeadReqIndex = () => {
    if (headReqIndex === null) headReqIndex = loadHeadRequirementIndex(root, headSha);
    return headReqIndex;
  };

  try {
    for (const tr of transitions) {
      if (tr.kind === 'delete') {
        if (!hasReviewAfterDisclosure(options.prBody, tr.num, [tr.oldPath])) {
          findings.push({
            req: 'REQ-GOV-092',
            file: tr.oldPath,
            entity: `RFC-${tr.num}`,
            defect: `Deleted RFC-${tr.num} (${tr.oldPath}) requires a non-placeholder disclosure entry in "## Review after".`,
            owner: 'PR author',
            action: `Document the RFC-${tr.num} removal under "## Review after" in the PR body and re-run npm run pr:preflight.`,
          });
        }
        continue;
      }

      const headBlob = readBlobAtRef(root, headSha, tr.newPath);
      if (!headBlob.exists || SPECIAL_MODES.has(headBlob.mode)) continue;
      const headMeta = readRfcMeta(headBlob.content, tr.newPath, tr.num);

      let baseMeta: RfcMeta | null = null;
      let baseText = '';
      if (tr.kind === 'modify' || tr.kind === 'move') {
        const baseBlob = readBlobAtRef(root, mergeBase, tr.oldPath);
        if (baseBlob.exists && !SPECIAL_MODES.has(baseBlob.mode)) {
          baseText = baseBlob.content;
          baseMeta = readRfcMeta(baseText, tr.oldPath, tr.num);
        }
      }

      // REQ-GOV-092(2): retirement (transition to Rejected or Superseded) requires ## Review after disclosure.
      if ((headMeta.status === 'Rejected' || headMeta.status === 'Superseded') && baseMeta?.status !== headMeta.status) {
        const paths = tr.kind === 'move' ? [tr.oldPath, tr.newPath] : [tr.newPath];
        if (!hasReviewAfterDisclosure(options.prBody, tr.num, paths)) {
          findings.push({
            req: 'REQ-GOV-092',
            file: tr.newPath,
            entity: `RFC-${tr.num}`,
            defect: `RFC-${tr.num} transition to ${headMeta.status} requires a non-placeholder disclosure entry in "## Review after".`,
            owner: 'PR author',
            action: `Document the RFC-${tr.num} transition under "## Review after" in the PR body and re-run npm run pr:preflight.`,
          });
        }
      }

      // REQ-GOV-091: zero merge auto-acceptance for status A, M, or paired move at Accepted/Implemented.
      const isHeadAccepted = headMeta.status === 'Accepted' || headMeta.status === 'Implemented';
      const wasBaseAccepted = baseMeta?.status === 'Accepted' || baseMeta?.status === 'Implemented';
      const acceptanceChanged =
        tr.kind === 'add' || !wasBaseAccepted || baseMeta?.acceptedBy !== headMeta.acceptedBy || baseMeta?.acceptedDate !== headMeta.acceptedDate;

      if (isHeadAccepted && acceptanceChanged) {
        const beforeCount = findings.length;
        if (headMeta.acceptedBy === undefined || headMeta.acceptedBy === '' || headMeta.acceptedDate === undefined || headMeta.acceptedDate === '') {
          findings.push({
            req: 'REQ-GOV-091',
            file: tr.newPath,
            entity: `RFC-${tr.num}`,
            defect: `RFC-${tr.num} at status ${headMeta.status} requires both accepted_by and accepted_date anchored to an active acceptance decision.`,
            owner: 'RFC author',
            action: `Record accepted_by and accepted_date referencing an active commander acceptance decision in ${DECISIONS_PATH} (or keep status: Proposed) and re-run npm run pr:preflight.`,
          });
        } else if (!DECISION_ID_RE.test(headMeta.acceptedBy)) {
          findings.push({
            req: 'REQ-GOV-091',
            file: tr.newPath,
            entity: `RFC-${tr.num}`,
            defect: `RFC-${tr.num} accepted_by is not a valid D<sid4>-<nnn> decision ID in ${DECISIONS_PATH}.`,
            owner: 'RFC author',
            action: `Point accepted_by to a unique active commander acceptance decision in ${DECISIONS_PATH} and re-run npm run pr:preflight.`,
          });
        } else {
          const decision = headDecisionsById.get(headMeta.acceptedBy);
          if (decision === undefined) {
            findings.push({
              req: 'REQ-GOV-091',
              file: tr.newPath,
              entity: `RFC-${tr.num}`,
              defect: duplicateHeadDecisionIds.has(headMeta.acceptedBy)
                ? `RFC-${tr.num} accepted_by ${headMeta.acceptedBy} is duplicated in ${DECISIONS_PATH}.`
                : `RFC-${tr.num} accepted_by ${headMeta.acceptedBy} does not exist in ${DECISIONS_PATH}.`,
              owner: 'RFC author',
              action: `Point accepted_by to a unique active commander acceptance decision in ${DECISIONS_PATH} and re-run npm run pr:preflight.`,
            });
          } else {
            if (decision.supersededBy !== '') {
              const safeSup = DECISION_ID_RE.test(decision.supersededBy) ? ` by ${decision.supersededBy}` : '';
              findings.push({
                req: 'REQ-GOV-091',
                file: tr.newPath,
                entity: `RFC-${tr.num}`,
                defect: `RFC-${tr.num} accepted_by ${decision.id} is superseded${safeSup}.`,
                owner: 'RFC author',
                action: `Anchor accepted_by to an active (non-superseded) acceptance decision in ${DECISIONS_PATH} and re-run npm run pr:preflight.`,
              });
            }
            if (!ACCEPTANCE_BY_RE.test(decision.by.trim())) {
              findings.push({
                req: 'REQ-GOV-091',
                file: tr.newPath,
                entity: `RFC-${tr.num}`,
                defect: `RFC-${tr.num} accepted_by ${decision.id} has an unauthorized By value (must be "commander" or "session commander <sid4>").`,
                owner: 'RFC author',
                action: `Obtain commander or delegated session-commander acceptance in ${DECISIONS_PATH} and re-run npm run pr:preflight.`,
              });
            }
            if (!decisionMatchesRfcAcceptance(decision.decision, tr.num)) {
              findings.push({
                req: 'REQ-GOV-091',
                file: tr.newPath,
                entity: `RFC-${tr.num}`,
                defect: `RFC-${tr.num} accepted_by decision ${decision.id} does not record acceptance of RFC-${tr.num}.`,
                owner: 'RFC author',
                action: `Cite a decision row explicitly accepting RFC-${tr.num} (e.g. "Accept RFC-${tr.num} ...") or keep status: Proposed, then re-run npm run pr:preflight.`,
              });
            }
            const isConditional = CONDITIONAL_ACCEPT_RE.test(decision.decision);
            const hasValidHeadDate = ISO_DATE_RE.test(headMeta.acceptedDate);
            const hasValidDecisionDate = ISO_DATE_RE.test(decision.date);
            const safeDecisionDate = hasValidDecisionDate ? decision.date : 'valid YYYY-MM-DD';
            const dateOk =
              hasValidHeadDate && hasValidDecisionDate && (isConditional ? headMeta.acceptedDate >= decision.date : headMeta.acceptedDate === decision.date);
            if (!dateOk) {
              findings.push({
                req: 'REQ-GOV-091',
                file: tr.newPath,
                entity: `RFC-${tr.num}`,
                defect: !hasValidHeadDate
                  ? `RFC-${tr.num} accepted_date is not a valid YYYY-MM-DD date matching acceptance decision ${decision.id}.`
                  : isConditional
                    ? `RFC-${tr.num} accepted_date (${headMeta.acceptedDate}) precedes conditional acceptance decision ${decision.id} date (${safeDecisionDate}).`
                    : `RFC-${tr.num} accepted_date (${headMeta.acceptedDate}) does not match unconditional acceptance decision ${decision.id} date (${safeDecisionDate}).`,
                owner: 'RFC author',
                action: `Set accepted_date to match ${decision.id} (${safeDecisionDate}${isConditional ? ' or later' : ''}) and re-run npm run pr:preflight.`,
              });
            }
          }
        }

        if (
          findings.length === beforeCount &&
          headMeta.acceptedBy !== undefined &&
          DECISION_ID_RE.test(headMeta.acceptedBy) &&
          !baseDecisionIds.has(headMeta.acceptedBy)
        ) {
          auditNotices.push({
            req: 'REQ-GOV-091',
            file: tr.newPath,
            decisionId: headMeta.acceptedBy,
            message: `RFC-${tr.num} acceptance cites same-PR decision ${headMeta.acceptedBy} (absent from mergeBase); verify commander adoption before merge.`,
          });
        }
      }

      // REQ-GOV-091: newly added/changed `Superseded by` on Accepted/Implemented requirement rows must target active requirements in Accepted/Implemented RFCs.
      if (isHeadAccepted) {
        const baseReqs = baseText !== '' ? parseRequirementRows(baseText) : new Map<string, ReqRowInfo>();
        const headReqs = parseRequirementRows(headBlob.content);
        for (const [reqId, headRow] of headReqs) {
          if (!headRow.superseded) continue;
          const baseRow = baseReqs.get(reqId);
          if (baseRow?.superseded && sameStringArray(baseRow.supersededTargets, headRow.supersededTargets)) continue;
          if (headRow.supersededTargets.length === 0) {
            findings.push({
              req: 'REQ-GOV-091',
              file: tr.newPath,
              entity: reqId,
              defect: `Requirement ${reqId} in ${tr.newPath} is marked Superseded by without naming a replacement REQ-* ID.`,
              owner: 'RFC author',
              action: `Cite an active replacement REQ-* ID in an Accepted or Implemented RFC on ${reqId} and re-run npm run pr:preflight.`,
            });
            continue;
          }
          const reqIndex = ensureHeadReqIndex();
          for (const targetId of headRow.supersededTargets) {
            const target = reqIndex.get(targetId);
            if (target === undefined) {
              findings.push({
                req: 'REQ-GOV-091',
                file: tr.newPath,
                entity: reqId,
                defect: `Requirement ${reqId} Superseded by target ${targetId} does not exist in any head RFC.`,
                owner: 'RFC author',
                action: `Point ${reqId} to a defined active requirement in an Accepted or Implemented RFC and re-run npm run pr:preflight.`,
              });
            } else if (target.status !== 'Accepted' && target.status !== 'Implemented') {
              findings.push({
                req: 'REQ-GOV-091',
                file: tr.newPath,
                entity: reqId,
                defect: `Requirement ${reqId} Superseded by target ${targetId} lives in RFC-${target.rfcNum} (status ${target.status ?? 'unknown'}; must be Accepted or Implemented).`,
                owner: 'RFC author',
                action: `Accept RFC-${target.rfcNum} or point ${reqId} to an active requirement in an Accepted or Implemented RFC, then re-run npm run pr:preflight.`,
              });
            } else if (target.superseded) {
              findings.push({
                req: 'REQ-GOV-091',
                file: tr.newPath,
                entity: reqId,
                defect: `Requirement ${reqId} Superseded by target ${targetId} is itself superseded.`,
                owner: 'RFC author',
                action: `Point ${reqId} to an active (non-superseded) requirement in an Accepted or Implemented RFC and re-run npm run pr:preflight.`,
              });
            }
          }
        }
      }
    }
  } catch (err) {
    return formatResult(3, findings, auditNotices, botExemptRevoked, governanceChanged, err instanceof Error ? err.message : String(err));
  }

  // 4. Derived index freshness (`governance:sync --check`, `trace --check`) and targeted `check:refs --diff` (REQ-GOV-090).
  if (specialModePaths.size === 0) {
    const syncOutputsTouched = entries.some((e) => (OUTPUT_FILES as readonly string[]).includes(e.path));
    const shouldRunGovernanceSync =
      fs.existsSync(path.join(root, 'docs', 'engineering', 'governance-index.json')) || syncOutputsTouched || hasYamlFrontmatterRfcOnDisk(root);

    if (shouldRunGovernanceSync) {
      const syncRes = runGovernanceSync({ root, check: true });
      if (syncRes.exitCode === 3) {
        return formatResult(3, findings, auditNotices, botExemptRevoked, governanceChanged, syncRes.stderr || 'governance:sync internal error');
      }
      if (syncRes.exitCode !== 0) {
        if (syncRes.envelope.diagnostics.length > 0) {
          for (const d of syncRes.envelope.diagnostics) {
            findings.push({
              req: 'REQ-GOV-090',
              file: d.file,
              defect: `governance:sync (${d.code}): ${scrubInvalidRowIds(d.message, invalidHeadRowIds)}`,
              owner: 'PR author',
              action: `${scrubInvalidRowIds(d.fix, invalidHeadRowIds)} Then re-run npm run pr:preflight.`,
            });
          }
        } else {
          findings.push({
            req: 'REQ-GOV-090',
            file: 'docs/engineering/governance-index.json',
            defect: 'Derived governance indexes are out of date with source governance files.',
            owner: 'PR author',
            action: 'Run npm run governance:sync and re-run npm run pr:preflight.',
          });
        }
      }
    }

    const rfcOrTraceTouched = entries.some((e) => NUMBERED_RFC_RE.test(e.path) || e.path === TRACEABILITY_PATH);
    const shouldRunTrace =
      fs.existsSync(path.join(root, 'rfcs', 'README.md')) &&
      fs.existsSync(path.join(root, 'package.json')) &&
      (fs.existsSync(path.join(root, 'docs', 'traceability.md')) || rfcOrTraceTouched);

    if (shouldRunTrace) {
      const traceRes = runTrace({ root, check: true });
      if (traceRes.exitCode === 3) {
        return formatResult(3, findings, auditNotices, botExemptRevoked, governanceChanged, traceRes.stderr || 'trace --check internal error');
      }
      if (traceRes.exitCode !== 0) {
        if (traceRes.findings.length > 0) {
          for (const f of traceRes.findings) {
            findings.push({
              req: 'REQ-GOV-090',
              file: TRACEABILITY_PATH,
              defect: `trace (${f.code}): ${f.message}`,
              owner: 'PR author',
              action: `${f.action} Then re-run npm run pr:preflight.`,
            });
          }
        } else {
          findings.push({
            req: 'REQ-GOV-090',
            file: TRACEABILITY_PATH,
            defect: 'docs/traceability.md is out of date with RFC requirements and tests.',
            owner: 'PR author',
            action: 'Run npm run trace and re-run npm run pr:preflight.',
          });
        }
      }
    }

    const hasGovernanceSourceOnDisk = fs.existsSync(path.join(root, 'docs', 'decisions.md')) || fs.existsSync(path.join(root, 'docs', 'design-principles.md'));
    if (hasGovernanceSourceOnDisk) {
      const refsRes = runDocRefs({ root, diff: `${mergeBase}..${headSha}` });
      if (refsRes.exitCode === 3) {
        return formatResult(3, findings, auditNotices, botExemptRevoked, governanceChanged, refsRes.stderr || 'check:refs internal error');
      }
      if (refsRes.exitCode !== 0) {
        const blocking = refsRes.envelope.findings.filter((f) => f.severity === 'error');
        if (blocking.length > 0) {
          for (const f of blocking) {
            findings.push({
              req: 'REQ-GOV-090',
              file: f.file,
              defect: `check:refs (${f.rule}) line ${f.line}: ${scrubInvalidRowIds(f.found, invalidHeadRowIds)}`,
              owner: 'PR author',
              action: `${scrubInvalidRowIds(f.fix, invalidHeadRowIds)} Run npm run check:refs and re-run npm run pr:preflight.`,
            });
          }
        } else {
          findings.push({
            req: 'REQ-GOV-090',
            file: 'docs/decisions.md',
            defect: 'check:refs --diff reported reference integrity violations.',
            owner: 'PR author',
            action: 'Run npm run check:refs, fix all reported references, and re-run npm run pr:preflight.',
          });
        }
      }
    }
  }

  return formatResult(findings.length > 0 ? 1 : 0, findings, auditNotices, botExemptRevoked, governanceChanged);
}

/** CLI entrypoint for `tools/ci/src/governance-diff.ts` (exit 0 clean/help, 1 findings, 2 usage, 3 internal). */
export function runCli(argv: readonly string[], io?: { stdout?: (text: string) => void; stderr?: (text: string) => void }): number {
  const out = io?.stdout ?? ((s: string) => process.stdout.write(s));
  const err = io?.stderr ?? ((s: string) => process.stderr.write(s));
  const usageErr = (msg: string): number => {
    err(`governance-diff: ${msg}\n\n${USAGE}`);
    return 2;
  };

  const options = {
    root: { type: 'string' },
    range: { type: 'string' },
    event: { type: 'string' },
    author: { type: 'string' },
    'bot-authors': { type: 'string' },
    draft: { type: 'boolean' },
    help: { type: 'boolean', short: 'h' },
    ...BODY_FILE_OPTIONS,
  } as const;

  let values: Record<string, string | boolean | undefined>;
  let bodyFileArg: string | undefined;
  try {
    values = parseArgs({ args: [...argv], options, strict: true, allowPositionals: false }).values;
    bodyFileArg = bodyFileFromArgs(values);
  } catch (e) {
    return usageErr(e instanceof Error ? e.message : String(e));
  }

  if (values.help === true) {
    out(USAGE);
    return 0;
  }

  const range = typeof values.range === 'string' ? values.range : undefined;
  if (range === undefined || range === '') return usageErr('--range <base..head> is required');
  if (parseGitRange(range) === null) return usageErr('invalid --range: expected <base>..<head> or <base>...<head> with valid non-option refs');

  const root = typeof values.root === 'string' && values.root !== '' ? path.resolve(values.root) : REPO_ROOT;
  let prBody = '';
  let author = typeof values.author === 'string' ? values.author : undefined;
  let draft = values.draft === true;

  const eventPath = typeof values.event === 'string' ? path.resolve(values.event) : process.env.GITHUB_EVENT_PATH;
  if (eventPath !== undefined && eventPath !== '') {
    if (typeof values.event === 'string' && !fs.existsSync(eventPath)) return usageErr(`--event file does not exist: ${eventPath}`);
    if (fs.existsSync(eventPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(eventPath, 'utf8')) as { pull_request?: Record<string, unknown> };
        const pr = parsed.pull_request;
        if (pr !== undefined) {
          if (typeof pr.body === 'string') prBody = pr.body;
          const login = (pr.user as { login?: unknown } | undefined)?.login;
          if (author === undefined && typeof login === 'string') author = login;
          if (!draft && typeof pr.draft === 'boolean') draft = pr.draft;
        }
      } catch {
        err('governance-diff: invalid event JSON syntax. Action: repair the pull request event JSON and re-run npm run pr:preflight.\n');
        return 3;
      }
    }
  }

  if (bodyFileArg !== undefined) {
    const absBody = path.resolve(bodyFileArg);
    if (!fs.existsSync(absBody)) return usageErr(`--body-file does not exist: ${absBody}`);
    prBody = fs.readFileSync(absBody, 'utf8');
  }

  const botAuthorsPath = typeof values['bot-authors'] === 'string' ? path.resolve(values['bot-authors']) : undefined;
  if (botAuthorsPath !== undefined && !fs.existsSync(botAuthorsPath)) return usageErr(`--bot-authors file does not exist: ${botAuthorsPath}`);

  const result = runGovernanceDiff({ root, range, prBody, prAuthorLogin: author, botAuthorsPath, draft });
  if (result.stdout !== '') out(result.stdout);
  if (result.stderr !== '') err(result.stderr);
  return result.exitCode;
}

if (import.meta.main || (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))) {
  try {
    process.exitCode = runCli(process.argv.slice(2));
  } catch (e) {
    process.stderr.write(`governance-diff: internal error: ${sanitizeText(e instanceof Error ? e.message : String(e))}\n`);
    process.exitCode = 3;
  }
}
