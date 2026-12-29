// Deterministic RFC YAML frontmatter migration codemod (RFC-0040 REQ-GOV-065; D2ffd-004).

import { isUtf8 } from 'node:buffer';
import { createHash, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseDecisions } from './decisions.ts';
import { hasDisallowedCodePoint, isValidCalendarDate, type RfcStatus, stripDisallowedCodePoints } from './frontmatter.ts';
import { isMacosMetadata } from './macos-metadata.ts';
import { type CrossRfcInput, validateCrossRfcs, validateRfcFile } from './rfcs.ts';

export type ManifestEntry = {
  description: string;
  target: string[];
  requires: string[];
};

export type FrontmatterManifest = {
  schemaVersion: 1;
  rfcs: Record<string, ManifestEntry>;
};

export type DecisionHint = {
  id: string;
  date: string;
  decision: string;
};

export type MigrateRfcResult =
  | {
      ok: true;
      content: string;
      alreadyMigrated: boolean;
      summarySha256Before: string;
      summarySha256After: string;
    }
  | {
      ok: false;
      error: string;
    };

export type SummaryParityResult = {
  ok: boolean;
  beforeHash: string | null;
  afterHash: string | null;
  firstDiffByteOffset: number | null;
};

export type CodemodFileResult = {
  rfc: string;
  file: string;
  status: 'migrated' | 'already-migrated';
  summarySha256Before: string;
  summarySha256After: string;
  parityOk: boolean;
};

export type CodemodOptions = {
  root: string;
  manifestPath?: string;
  dryRun?: boolean;
  check?: boolean;
  json?: boolean;
};

export type CodemodResult = {
  ok: boolean;
  exitCode: 0 | 1 | 2 | 3;
  files: CodemodFileResult[];
  diagnostics: string[];
  stdout: string;
  stderr: string;
};

export type CliIo = {
  stdout?: (text: string) => void;
  stderr?: (text: string) => void;
};

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const SUMMARY_HEADING_RE = /^## Summary(?:\r?\n|$)/m;
const H1_RFC_RE = /^#\s+RFC-(\d{4}):\s*(.+)$/;
const VERSIONS_INTRO_RE = /^Versions(?:\s+\([^()]+\))?:\s*$/;
const VERSIONS_BULLET_RE = /^-\s+v((?:0|[1-9]\d*)\.(?:0|[1-9]\d*))(?=\s|\(|:|$)/;
const STATUS_LINE_RE = /^(Proposed|Accepted|Implemented|Rejected|Superseded)(?:\s*\(([^)]+)\))?\s*$/;
const DECISION_ID_GLOBAL_RE = /\bD[0-9a-f]{4}-\d{3}\b/g;
const ISO_DATE_RE = /\b(\d{4}-\d{2}-\d{2})\b/;
const RFC_REF_GLOBAL_RE = /(?:RFC-)?(\d{4})\b/gi;
const RFC_FILE_RE = /^(\d{4})-.*\.md$/;
const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const ALLOWED_EMAILS: ReadonlySet<string> = new Set(['info@nobul.tech', 'jose@nobul.tech']);
const UNIX_HOME_PATH_RE = /\/(?:Users|home)\/[^\s"'`<>|]+/g;
const WIN_HOME_PATH_RE = /[A-Za-z]:\\Users\\[^\s"'`<>|]+/g;

function toPosix(p: string): string {
  return p.replaceAll('\\', '/');
}

function resolveRedactPaths(root: string): string[] {
  const out = [root];
  try {
    const real = fs.realpathSync(root);
    if (real !== root) out.push(real);
  } catch {
    // Non-existent root handled separately
  }
  return out;
}

function sanitizeDiagnosticText(text: string, redactPaths: readonly string[] = []): string {
  let out = stripDisallowedCodePoints(text);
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
  out = out.replace(UNIX_HOME_PATH_RE, '<path>').replace(WIN_HOME_PATH_RE, '<path>');
  out = out.replace(EMAIL_RE, (match) => (ALLOWED_EMAILS.has(match.toLowerCase()) ? match : '<email>'));
  return out;
}

function formatDisplayPath(targetPath: string, root: string, fallbackName: string): string {
  const redact = resolveRedactPaths(root);
  const rel = path.relative(root, targetPath);
  if (rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel)) {
    return sanitizeDiagnosticText(toPosix(rel), redact);
  }
  try {
    const realRoot = fs.realpathSync(root);
    const realTarget = fs.existsSync(targetPath)
      ? fs.realpathSync(targetPath)
      : path.join(fs.realpathSync(path.dirname(targetPath)), path.basename(targetPath));
    const realRel = path.relative(realRoot, realTarget);
    if (realRel !== '' && !realRel.startsWith('..') && !path.isAbsolute(realRel)) {
      return sanitizeDiagnosticText(toPosix(realRel), redact);
    }
  } catch {
    // Fall back to sanitized basename when path lies outside root or cannot be resolved
  }
  const base = sanitizeDiagnosticText(path.basename(targetPath), redact);
  return base !== '' ? base : fallbackName;
}

const USAGE = [
  'Usage: node tools/governance/src/frontmatter-codemod.ts [--root <dir>] [--manifest <path>] [--dry-run | --check] [--json] [--help]',
  '  --root <dir>       Repository root directory (defaults to repository root).',
  '  --manifest <path>  Path to frontmatter-manifest.json (defaults to <root>/tools/governance/frontmatter-manifest.json).',
  '  --dry-run          Validate migration and ## Summary..EOF SHA-256 parity without writing.',
  '  --check            Verify all RFCs are already migrated to valid YAML frontmatter matching manifest.',
  '  --json             Emit deterministic JSON report on stdout.',
  '  --help, -h         Print this usage text.',
  'Exit codes: 0 clean, 1 validation/drift error, 2 usage error, 3 I/O error.',
  '',
].join('\n');

function decodeUtf8(input: string | Buffer): string | null {
  if (typeof input === 'string') return input;
  if (!isUtf8(input)) return null;
  return input.toString('utf8');
}

function extractSummaryTailBuffer(content: string | Buffer): Buffer | null {
  const text = decodeUtf8(content);
  if (text === null) return null;
  const match = SUMMARY_HEADING_RE.exec(text);
  if (match === null) return null;
  return Buffer.from(text.slice(match.index), 'utf8');
}

/** Computes SHA-256 hex over exact UTF-8 bytes from the `## Summary` heading to EOF, or `null` if absent. */
export function hashFromSummary(content: string | Buffer): string | null {
  const tail = extractSummaryTailBuffer(content);
  if (tail === null) return null;
  return createHash('sha256').update(tail).digest('hex');
}

/** Verifies byte-exact `## Summary`..EOF SHA-256 parity between before and after content, pinpointing the first differing byte offset on mismatch. */
export function verifySummaryParity(before: string | Buffer, after: string | Buffer): SummaryParityResult {
  const beforeTail = extractSummaryTailBuffer(before);
  const afterTail = extractSummaryTailBuffer(after);
  const beforeHash = beforeTail === null ? null : createHash('sha256').update(beforeTail).digest('hex');
  const afterHash = afterTail === null ? null : createHash('sha256').update(afterTail).digest('hex');

  if (beforeTail === null || afterTail === null) {
    return { ok: false, beforeHash, afterHash, firstDiffByteOffset: null };
  }
  if (beforeTail.equals(afterTail)) {
    return { ok: true, beforeHash, afterHash, firstDiffByteOffset: null };
  }

  const minLen = Math.min(beforeTail.length, afterTail.length);
  let diffOffset = minLen;
  for (let i = 0; i < minLen; i += 1) {
    if (beforeTail[i] !== afterTail[i]) {
      diffOffset = i;
      break;
    }
  }
  return { ok: false, beforeHash, afterHash, firstDiffByteOffset: diffOffset };
}

function yamlDoubleQuote(value: string): string {
  return `"${value.replaceAll('\\', '\\\\').replaceAll('"', '\\"')}"`;
}

function arraysEqual(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function extractFilenameRfc(file: string): string | undefined {
  const base = file.slice(Math.max(file.lastIndexOf('/'), file.lastIndexOf('\\')) + 1);
  return RFC_FILE_RE.exec(base)?.[1];
}

function splitAuthors(raw: string): string[] {
  const normalized = raw.replace(/\s+/g, ' ').trim();
  if (normalized === '') return [];

  // 1. Semicolon-separated clauses
  const stage1 = normalized
    .split(/;\s*/)
    .map((s) => s.trim())
    .filter(Boolean);

  // 2. Comma-separated ", v<M>.<N> by ..." clauses
  const stage2: string[] = [];
  for (const part of stage1) {
    for (const sub of part.split(/,\s+(?=v\d+\.\d+\s+by\b)/)) {
      const t = sub.trim();
      if (t !== '') stage2.push(t);
    }
  }

  // 3. Sentence-separated ". Mission ..." / ". Missions ..." clauses
  const stage3: string[] = [];
  for (const part of stage2) {
    const subs = part.split(/\.\s+(?=Missions?\s+)/);
    for (let i = 0; i < subs.length; i += 1) {
      const t = subs[i].trim().replace(/\.$/, '').trim();
      if (t !== '') stage3.push(t);
    }
  }

  // 4. Comma- and "and"-separated "mission <id> (v<M>.<N>)" lists
  const stage4: string[] = [];
  for (const part of stage3) {
    const hasCommaMission = /,\s+mission\s+/.test(part);
    const hasAndMissionVer = /\s+and\s+mission\s+\S+\s+\(v\d+\.\d+\)/.test(part);
    if (hasCommaMission || hasAndMissionVer) {
      for (const sub of part.split(/,\s+(?=mission\s+)|\s+and\s+(?=mission\s+\S+\s+\(v\d+\.\d+\))/)) {
        const t = sub.trim();
        if (t !== '') stage4.push(t);
      }
    } else {
      stage4.push(part);
    }
  }

  return stage4;
}

function extractRfcRefs(raw: string | undefined): string[] {
  if (raw === undefined || raw.trim() === '') return [];
  const found = new Set<string>();
  for (const m of raw.matchAll(RFC_REF_GLOBAL_RE)) {
    found.add(m[1]);
  }
  return [...found].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

function selectAcceptanceDecision(rfcNum: string, decisionIds: readonly string[], decisions?: ReadonlyMap<string, DecisionHint>): string {
  if (decisionIds.length === 1) return decisionIds[0];
  if (decisions !== undefined) {
    const unpadded = String(Number.parseInt(rfcNum, 10));
    const rfcMentionRe = new RegExp(`\\bRFC-(?:${rfcNum}|${unpadded})\\b`, 'i');
    const matched = decisionIds.filter((id) => {
      const hint = decisions.get(id);
      return hint !== undefined && rfcMentionRe.test(hint.decision);
    });
    if (matched.length === 1) return matched[0];
    if (matched.length > 1) return matched[0];
  }
  return decisionIds[0];
}

function formatBlockQuotedList(key: string, items: readonly string[], newline: '\n' | '\r\n'): string {
  if (items.length === 0) return `${key}: []`;
  return `${key}:${newline}${items.map((item) => `  - ${yamlDoubleQuote(item)}`).join(newline)}`;
}

function formatBlockPlainList(key: string, items: readonly string[], newline: '\n' | '\r\n'): string {
  if (items.length === 0) return `${key}: []`;
  return `${key}:${newline}${items.map((item) => `  - ${item}`).join(newline)}`;
}

function renderFrontmatterBlock(
  fields: {
    rfc: string;
    status: RfcStatus;
    accepted_date?: string;
    accepted_by?: string;
    created: string;
    version: string;
    target: readonly string[];
    description: string;
    authors: readonly string[];
    requires: readonly string[];
    supersedes: readonly string[];
    superseded_by: readonly string[];
  },
  newline: '\n' | '\r\n',
): string {
  const lines: string[] = ['---', `rfc: ${yamlDoubleQuote(fields.rfc)}`, `status: ${fields.status}`];
  if (fields.accepted_date !== undefined && fields.accepted_by !== undefined) {
    lines.push(`accepted_date: ${yamlDoubleQuote(fields.accepted_date)}`);
    lines.push(`accepted_by: ${fields.accepted_by}`);
  }
  lines.push(`created: ${yamlDoubleQuote(fields.created)}`);
  lines.push(`version: ${yamlDoubleQuote(fields.version)}`);
  lines.push(formatBlockPlainList('target', fields.target, newline));
  lines.push(`description: ${yamlDoubleQuote(fields.description)}`);
  lines.push(formatBlockQuotedList('authors', fields.authors, newline));
  lines.push(formatBlockQuotedList('requires', fields.requires, newline));
  lines.push(formatBlockQuotedList('supersedes', fields.supersedes, newline));
  lines.push(formatBlockQuotedList('superseded_by', fields.superseded_by, newline));
  lines.push('---');
  return lines.join(newline);
}

/** Migrates one legacy RFC document to strict inline YAML frontmatter while preserving `## Summary`..EOF byte-for-byte. */
export function migrateRfcContent(
  raw: string | Buffer,
  file: string,
  manifestEntry: ManifestEntry,
  options?: { decisions?: ReadonlyMap<string, DecisionHint> },
): MigrateRfcResult {
  const safeFile = sanitizeDiagnosticText(file);
  if (Buffer.isBuffer(raw) && raw.length >= 3 && raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf) {
    return {
      ok: false,
      error: `${safeFile}: UTF-8 BOM is disallowed in RFC files. Action: remove the leading UTF-8 BOM from ${safeFile} and rerun frontmatter-codemod.`,
    };
  }
  const text = decodeUtf8(raw);
  if (text === null) {
    return {
      ok: false,
      error: `${safeFile}: file is not valid UTF-8. Action: re-save ${safeFile} as valid UTF-8 and rerun frontmatter-codemod.`,
    };
  }
  if (text.startsWith('\uFEFF')) {
    return {
      ok: false,
      error: `${safeFile}: UTF-8 BOM is disallowed in RFC files. Action: remove the leading UTF-8 BOM from ${safeFile} and rerun frontmatter-codemod.`,
    };
  }

  const summarySha256Before = hashFromSummary(text);
  if (summarySha256Before === null) {
    return {
      ok: false,
      error: `${safeFile}: missing ## Summary heading. Action: add a "## Summary" section to ${safeFile} and rerun frontmatter-codemod.`,
    };
  }

  // Idempotent path: already starts with YAML frontmatter delimiter
  if (text.startsWith('---\n') || text.startsWith('---\r\n')) {
    const validated = validateRfcFile(text, safeFile);
    if (!validated.ok) {
      return {
        ok: false,
        error: `${safeFile}: existing YAML frontmatter failed validation: ${validated.diagnostics.map((d) => `[${d.code}] ${sanitizeDiagnosticText(d.message)}`).join('; ')} Action: fix the YAML frontmatter diagnostics in ${safeFile} and rerun frontmatter-codemod.`,
      };
    }
    const fm = validated.frontmatter;
    if (fm.description !== manifestEntry.description || !arraysEqual(fm.target, manifestEntry.target) || !arraysEqual(fm.requires, manifestEntry.requires)) {
      return {
        ok: false,
        error: `${safeFile}: existing YAML frontmatter differs from frontmatter-manifest.json (description, target, or requires). Action: align ${safeFile} and frontmatter-manifest.json, then rerun frontmatter-codemod.`,
      };
    }
    return {
      ok: true,
      content: text,
      alreadyMigrated: true,
      summarySha256Before,
      summarySha256After: summarySha256Before,
    };
  }

  const newline: '\n' | '\r\n' = text.includes('\r\n') ? '\r\n' : '\n';
  const summaryMatch = SUMMARY_HEADING_RE.exec(text);
  if (summaryMatch === null) {
    return {
      ok: false,
      error: `${safeFile}: missing ## Summary heading. Action: add a "## Summary" section to ${safeFile} and rerun frontmatter-codemod.`,
    };
  }

  const beforeSummary = text.slice(0, summaryMatch.index);
  const summaryToEof = text.slice(summaryMatch.index);
  const preLines = beforeSummary.split(newline);

  // Locate H1 title line
  const h1Idx = preLines.findIndex((line) => line.trim() !== '');
  if (h1Idx === -1) {
    return {
      ok: false,
      error: `${safeFile}: missing H1 title line before ## Summary. Action: add a "# RFC-NNNN: <Title>" heading before ## Summary in ${safeFile} and rerun frontmatter-codemod.`,
    };
  }
  const titleLine = preLines[h1Idx];
  const h1Match = H1_RFC_RE.exec(titleLine);
  if (h1Match === null) {
    return {
      ok: false,
      error: `${safeFile}: H1 heading must match "# RFC-NNNN: <Title>". Action: update the H1 heading in ${safeFile} to "# RFC-NNNN: <Title>" and rerun frontmatter-codemod.`,
    };
  }
  const rfcNum = h1Match[1];
  const filenameRfc = extractFilenameRfc(safeFile);
  if (filenameRfc !== undefined && filenameRfc !== rfcNum) {
    return {
      ok: false,
      error: `${safeFile}: H1 RFC-${rfcNum} does not match filename prefix ${filenameRfc}. Action: align the H1 RFC number with the filename prefix in ${safeFile} and rerun frontmatter-codemod.`,
    };
  }

  // Locate Versions: introduction line
  const versionsIdx = preLines.findIndex((line, idx) => idx > h1Idx && VERSIONS_INTRO_RE.test(line.trim()));
  if (versionsIdx === -1) {
    return {
      ok: false,
      error: `${safeFile}: missing Versions: block before ## Summary. Action: restore the "Versions:" block before ## Summary in ${safeFile} and rerun frontmatter-codemod.`,
    };
  }

  // Extract latest version from first Versions: bullet
  let version: string | undefined;
  for (let i = versionsIdx + 1; i < preLines.length; i += 1) {
    const trimmed = preLines[i].trim();
    if (trimmed.startsWith('- ')) {
      const vm = VERSIONS_BULLET_RE.exec(trimmed);
      if (vm !== null) {
        version = vm[1];
        break;
      }
    }
  }
  if (version === undefined) {
    return {
      ok: false,
      error: `${safeFile}: missing leading "- v<M>.<N>" bullet in Versions: block. Action: add a leading "- v<M>.<N>" version entry in ${safeFile} and rerun frontmatter-codemod.`,
    };
  }

  // Parse legacy metadata bullet block between H1 and Versions:
  const metaMap = new Map<string, string>();
  let currentKey: string | undefined;
  for (let i = h1Idx + 1; i < versionsIdx; i += 1) {
    const line = preLines[i];
    if (line.trim() === '') {
      currentKey = undefined;
      continue;
    }
    const bulletMatch = /^-\s+([A-Za-z][A-Za-z ]*):(?:\s*(.*))?$/.exec(line);
    if (bulletMatch !== null) {
      currentKey = bulletMatch[1].trim().toLowerCase();
      metaMap.set(currentKey, (bulletMatch[2] ?? '').trim());
    } else if (currentKey !== undefined && /^[ \t]+/.test(line)) {
      const prev = metaMap.get(currentKey) ?? '';
      const cont = line.trim();
      metaMap.set(currentKey, prev === '' ? cont : `${prev} ${cont}`);
    } else {
      return {
        ok: false,
        error: `${safeFile}:${i + 1}: unexpected legacy header line before Versions:. Action: replace line ${i + 1} in ${safeFile} with a valid "- <Field>:" metadata bullet or remove it, then rerun frontmatter-codemod.`,
      };
    }
  }

  const rawStatus = metaMap.get('status');
  if (rawStatus === undefined || rawStatus === '') {
    return {
      ok: false,
      error: `${safeFile}: missing legacy "- Status:" line. Action: add a valid "- Status: <Proposed|Accepted|Implemented|Rejected|Superseded>" line to ${safeFile} and rerun frontmatter-codemod.`,
    };
  }
  const statusMatch = STATUS_LINE_RE.exec(rawStatus);
  if (statusMatch === null) {
    return {
      ok: false,
      error: `${safeFile}: unrecognized legacy "- Status:" value (expected Proposed, Accepted, Implemented, Rejected, or Superseded). Action: fix the "- Status:" line in ${safeFile} and rerun frontmatter-codemod.`,
    };
  }
  const status = statusMatch[1] as RfcStatus;
  const statusParen = statusMatch[2] ?? '';

  let acceptedDate: string | undefined;
  let acceptedBy: string | undefined;
  if (status === 'Accepted' || status === 'Implemented') {
    const dateMatch = ISO_DATE_RE.exec(statusParen);
    const decisionIds = [...statusParen.matchAll(DECISION_ID_GLOBAL_RE)].map((m) => m[0]);
    if (dateMatch === null || decisionIds.length === 0) {
      return {
        ok: false,
        error: `${safeFile}: ${status} RFC status must include acceptance date and D<sid4>-<nnn> decision ID. Action: include both YYYY-MM-DD and a D<sid4>-<nnn> ID in "- Status:" in ${safeFile} and rerun frontmatter-codemod.`,
      };
    }
    acceptedDate = dateMatch[1];
    acceptedBy = selectAcceptanceDecision(rfcNum, decisionIds, options?.decisions);
  } else if (status === 'Superseded') {
    const dateMatch = ISO_DATE_RE.exec(statusParen);
    const decisionIds = [...statusParen.matchAll(DECISION_ID_GLOBAL_RE)].map((m) => m[0]);
    if (dateMatch !== null && decisionIds.length > 0) {
      acceptedDate = dateMatch[1];
      acceptedBy = selectAcceptanceDecision(rfcNum, decisionIds, options?.decisions);
    }
  }
  // Proposed and Rejected explicitly omit accepted_date and accepted_by.

  const created = metaMap.get('created')?.trim() ?? '';
  if (!isValidCalendarDate(created)) {
    return {
      ok: false,
      error: `${safeFile}: invalid or missing legacy "- Created:" calendar date (expected YYYY-MM-DD). Action: set "- Created:" in ${safeFile} to a valid YYYY-MM-DD date and rerun frontmatter-codemod.`,
    };
  }

  const rawAuthors = metaMap.get('authors') ?? '';
  const authors = splitAuthors(rawAuthors);
  if (authors.length === 0) {
    return {
      ok: false,
      error: `${safeFile}: missing legacy "- Authors:" value. Action: populate "- Authors:" in ${safeFile} and rerun frontmatter-codemod.`,
    };
  }
  for (let authorIdx = 0; authorIdx < authors.length; authorIdx += 1) {
    const author = authors[authorIdx];
    if (author.length < 1 || author.length > 200) {
      return {
        ok: false,
        error: `${safeFile}: split author entry #${authorIdx + 1} length (${author.length}) exceeds 1..200 chars. Action: split or shorten "- Authors:" entries in ${safeFile} to 1..200 chars each and rerun frontmatter-codemod.`,
      };
    }
    if (hasDisallowedCodePoint(author)) {
      return {
        ok: false,
        error: `${safeFile}: author entry #${authorIdx + 1} contains a disallowed RFC-0007 REQ-HRN-108 code point. Action: remove disallowed control or bidi characters from "- Authors:" in ${safeFile} and rerun frontmatter-codemod.`,
      };
    }
  }

  const supersedes = extractRfcRefs(metaMap.get('supersedes'));
  const supersededBy = extractRfcRefs(metaMap.get('superseded by'));

  const yamlBlock = renderFrontmatterBlock(
    {
      rfc: rfcNum,
      status,
      accepted_date: acceptedDate,
      accepted_by: acceptedBy,
      created,
      version,
      target: manifestEntry.target,
      description: manifestEntry.description,
      authors,
      requires: manifestEntry.requires,
      supersedes,
      superseded_by: supersededBy,
    },
    newline,
  );

  // Preserve the exact Versions: block and trailing spacing right up to ## Summary
  const versionsSection = preLines.slice(versionsIdx).join(newline);
  const migrated = `${yamlBlock}${newline}${newline}${titleLine}${newline}${newline}${versionsSection}${summaryToEof}`;

  // Self-verify byte-exact ## Summary..EOF SHA-256 parity and strict YAML validation
  const parity = verifySummaryParity(text, migrated);
  if (!parity.ok || parity.afterHash === null) {
    return {
      ok: false,
      error: `${safeFile}: internal ## Summary..EOF parity mismatch at byte offset ${parity.firstDiffByteOffset ?? -1}. Action: inspect ${safeFile} for unexpected header formatting and rerun frontmatter-codemod.`,
    };
  }
  const validated = validateRfcFile(migrated, safeFile);
  if (!validated.ok) {
    return {
      ok: false,
      error: `${safeFile}: migrated YAML failed strict validation: ${validated.diagnostics.map((d) => `[${d.code}] ${sanitizeDiagnosticText(d.message)}`).join('; ')} Action: fix source metadata or frontmatter-manifest.json for ${safeFile} and rerun frontmatter-codemod.`,
    };
  }

  return {
    ok: true,
    content: migrated,
    alreadyMigrated: false,
    summarySha256Before,
    summarySha256After: parity.afterHash,
  };
}

type LoadDecisionHintsResult = { ok: true; hints: ReadonlyMap<string, DecisionHint> } | { ok: false; exitCode: 1 | 3; diagnostics: string[] };

function loadDecisionHints(root: string): LoadDecisionHintsResult {
  const hints = new Map<string, DecisionHint>();
  const decPath = path.join(root, 'docs', 'decisions.md');
  const redact = resolveRedactPaths(root);
  let rawBuf: Buffer;
  try {
    rawBuf = fs.readFileSync(decPath);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'ENOENT') return { ok: true, hints };
    return {
      ok: false,
      exitCode: 3,
      diagnostics: [
        `Cannot read docs/decisions.md${code ? ` (${code})` : ''}. Action: ensure docs/decisions.md is a readable UTF-8 file and rerun frontmatter-codemod.`,
      ],
    };
  }
  let rawText: string;
  try {
    rawText = new TextDecoder('utf-8', { fatal: true }).decode(rawBuf);
  } catch {
    return {
      ok: false,
      exitCode: 3,
      diagnostics: ['docs/decisions.md is not valid UTF-8. Action: re-save docs/decisions.md as valid UTF-8 and rerun frontmatter-codemod.'],
    };
  }
  const parsed = parseDecisions(rawText, 'docs/decisions.md');
  if (!parsed.ok) {
    return {
      ok: false,
      exitCode: 1,
      diagnostics: parsed.diagnostics.map((d) => sanitizeDiagnosticText(`${d.file}:${d.line}: [${d.code}] ${d.message} Action: ${d.fix}`, redact)),
    };
  }
  for (const row of parsed.rows) {
    if (!hints.has(row.id)) {
      hints.set(row.id, { id: row.id, date: row.date, decision: row.decision });
    }
  }
  return { ok: true, hints };
}

function parseManifestFile(
  manifestPath: string,
  root: string,
): { ok: true; manifest: FrontmatterManifest; displayPath: string } | { ok: false; exitCode: 1 | 3; error: string } {
  const displayPath = formatDisplayPath(manifestPath, root, 'frontmatter-manifest.json');
  let rawBuf: Buffer;
  try {
    rawBuf = fs.readFileSync(manifestPath);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    return {
      ok: false,
      exitCode: 3,
      error: `Cannot read manifest ${displayPath}${code ? ` (${code})` : ''}. Action: restore ${displayPath} or pass a readable --manifest path, then rerun frontmatter-codemod.`,
    };
  }
  let raw: string;
  try {
    raw = new TextDecoder('utf-8', { fatal: true }).decode(rawBuf);
  } catch {
    return {
      ok: false,
      exitCode: 3,
      error: `Manifest ${displayPath} is not valid UTF-8. Action: re-save ${displayPath} as valid UTF-8 and rerun frontmatter-codemod.`,
    };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {
      ok: false,
      exitCode: 3,
      error: `Malformed JSON syntax in manifest ${displayPath}. Action: fix the JSON syntax in ${displayPath} and rerun frontmatter-codemod.`,
    };
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return {
      ok: false,
      exitCode: 3,
      error: `Manifest ${displayPath} must be a JSON object. Action: restore a JSON object with schemaVersion: 1 and an "rfcs" map in ${displayPath} and rerun frontmatter-codemod.`,
    };
  }
  const obj = parsed as Record<string, unknown>;
  if (obj.schemaVersion !== 1) {
    return {
      ok: false,
      exitCode: 3,
      error: `Manifest ${displayPath} has unsupported schemaVersion (expected 1). Action: set "schemaVersion": 1 in ${displayPath} and rerun frontmatter-codemod.`,
    };
  }
  if (typeof obj.rfcs !== 'object' || obj.rfcs === null || Array.isArray(obj.rfcs)) {
    return {
      ok: false,
      exitCode: 3,
      error: `Manifest ${displayPath} must contain an "rfcs" object map. Action: restore the "rfcs" object map in ${displayPath} and rerun frontmatter-codemod.`,
    };
  }
  const rfcs: Record<string, ManifestEntry> = {};
  const entries = Object.entries(obj.rfcs as Record<string, unknown>);
  for (let idx = 0; idx < entries.length; idx += 1) {
    const [key, val] = entries[idx];
    if (!/^\d{4}$/.test(key)) {
      return {
        ok: false,
        exitCode: 3,
        error: `Invalid manifest entry key at index ${idx} in ${displayPath} (expected a 4-digit RFC number). Action: replace invalid keys in "rfcs" in ${displayPath} with 4-digit strings and rerun frontmatter-codemod.`,
      };
    }
    if (typeof val !== 'object' || val === null || Array.isArray(val)) {
      return {
        ok: false,
        exitCode: 3,
        error: `Invalid manifest entry for RFC-${key} in ${displayPath} (expected a JSON object). Action: restore an entry object for RFC-${key} in ${displayPath} and rerun frontmatter-codemod.`,
      };
    }
    const e = val as Record<string, unknown>;
    if (
      typeof e.description !== 'string' ||
      !Array.isArray(e.target) ||
      !e.target.every((t) => typeof t === 'string') ||
      !Array.isArray(e.requires) ||
      !e.requires.every((r) => typeof r === 'string')
    ) {
      return {
        ok: false,
        exitCode: 3,
        error: `Manifest entry for RFC-${key} in ${displayPath} must have string description, string[] target, and string[] requires. Action: repair the RFC-${key} entry in ${displayPath} and rerun frontmatter-codemod.`,
      };
    }
    rfcs[key] = { description: e.description, target: e.target, requires: e.requires };
  }
  return { ok: true, manifest: { schemaVersion: 1, rfcs }, displayPath };
}

function writeAtomicUtf8(targetPath: string, content: string): void {
  const dir = path.dirname(targetPath);
  const base = path.basename(targetPath);
  const tmpPath = path.join(dir, `.${base}.codemod-${process.pid}-${randomBytes(4).toString('hex')}.tmp`);
  try {
    fs.writeFileSync(tmpPath, content, { encoding: 'utf8', flag: 'wx' });
    fs.renameSync(tmpPath, targetPath);
  } catch (err) {
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {
      // Best-effort cleanup of temp file
    }
    throw err;
  }
}

/** Runs the deterministic 42-RFC YAML frontmatter migration codemod in write, `--dry-run`, or `--check` mode. */
export function runFrontmatterCodemod(options: CodemodOptions): CodemodResult {
  const root = path.resolve(options.root);
  const redactPaths = resolveRedactPaths(root);
  const mode = options.check ? 'check' : options.dryRun ? 'dry-run' : 'write';
  const manifestPath = options.manifestPath ? path.resolve(options.manifestPath) : path.join(root, 'tools', 'governance', 'frontmatter-manifest.json');

  const formatOutput = (exitCode: 0 | 1 | 2 | 3, files: CodemodFileResult[], rawDiagnostics: string[]): CodemodResult => {
    const ok = exitCode === 0;
    const diagnostics = rawDiagnostics.map((d) => sanitizeDiagnosticText(d, redactPaths));
    let stdout = '';
    let stderr = '';
    if (options.json) {
      stdout = `${JSON.stringify({ ok, exitCode, mode, count: files.length, files, diagnostics }, null, 2)}\n`;
      if (!ok && exitCode === 3) {
        stderr = diagnostics.map((d) => `${d}\n`).join('');
      }
    } else {
      if (ok) {
        const migratedCount = files.filter((f) => f.status === 'migrated').length;
        const alreadyCount = files.length - migratedCount;
        stdout = `frontmatter-codemod (${mode}): ${files.length} RFCs checked (${migratedCount} migrated, ${alreadyCount} already-migrated, all ## Summary..EOF SHA-256 matched)\n`;
      }
      if (diagnostics.length > 0) {
        stderr = diagnostics.map((d) => `${d}\n`).join('');
      }
    }
    return { ok, exitCode, files, diagnostics, stdout, stderr };
  };

  if (options.dryRun && options.check) {
    return formatOutput(
      2,
      [],
      ['Conflicting flags: --dry-run and --check cannot be combined. Action: pass either --dry-run or --check (not both) and rerun frontmatter-codemod.'],
    );
  }

  const rfcsDir = path.join(root, 'rfcs');
  if (!fs.existsSync(rfcsDir) || !fs.statSync(rfcsDir).isDirectory()) {
    return formatOutput(
      3,
      [],
      ['Missing rfcs/ directory in repository root. Action: pass a repository root containing rfcs/ via --root <dir> and rerun frontmatter-codemod.'],
    );
  }

  const manifestRes = parseManifestFile(manifestPath, root);
  if (!manifestRes.ok) {
    return formatOutput(manifestRes.exitCode, [], [manifestRes.error]);
  }
  const manifest = manifestRes.manifest;
  const manifestDisplay = manifestRes.displayPath;

  const decisionsRes = loadDecisionHints(root);
  if (!decisionsRes.ok) {
    return formatOutput(decisionsRes.exitCode, [], decisionsRes.diagnostics);
  }
  const decisions = decisionsRes.hints;

  let rfcFiles: string[];
  try {
    rfcFiles = fs
      .readdirSync(rfcsDir, { withFileTypes: true })
      .filter((e) => !isMacosMetadata(e.name) && e.isFile() && RFC_FILE_RE.test(e.name))
      .map((e) => e.name)
      .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    return formatOutput(
      3,
      [],
      [`Cannot read rfcs/ directory${code ? ` (${code})` : ''}. Action: verify rfcs/ directory permissions and rerun frontmatter-codemod.`],
    );
  }

  const diagnostics: string[] = [];
  const staged: Array<{
    rfc: string;
    relFile: string;
    absFile: string;
    original: Buffer;
    migrated: string;
    alreadyMigrated: boolean;
    summarySha256Before: string;
    summarySha256After: string;
  }> = [];
  const crossInputs: CrossRfcInput[] = [];
  const seenRfcs = new Set<string>();

  for (const name of rfcFiles) {
    const rfcNum = name.slice(0, 4);
    seenRfcs.add(rfcNum);
    const relFile = `rfcs/${name}`;
    const absFile = path.join(rfcsDir, name);
    const entry = manifest.rfcs[rfcNum];
    if (entry === undefined) {
      diagnostics.push(
        `${relFile}: missing entry for RFC-${rfcNum} in ${manifestDisplay}. Action: add an entry for "${rfcNum}" to ${manifestDisplay} and rerun frontmatter-codemod.`,
      );
      continue;
    }

    let original: Buffer;
    try {
      original = fs.readFileSync(absFile);
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code;
      return formatOutput(
        3,
        [],
        [`Cannot read ${relFile}${code ? ` (${code})` : ''}. Action: verify file permissions on ${relFile} and rerun frontmatter-codemod.`],
      );
    }

    const res = migrateRfcContent(original, relFile, entry, { decisions });
    if (!res.ok) {
      diagnostics.push(res.error);
      continue;
    }

    if (options.check && !res.alreadyMigrated) {
      diagnostics.push(
        `${relFile}: RFC is not migrated to YAML frontmatter. Action: run frontmatter-codemod without --check to migrate ${relFile}, then rerun --check.`,
      );
      continue;
    }

    const validated = validateRfcFile(res.content, relFile);
    if (!validated.ok) {
      for (const d of validated.diagnostics) {
        diagnostics.push(`${relFile}:${d.line}: [${d.code}] ${d.message} Action: ${d.fix}`);
      }
      continue;
    }

    crossInputs.push({ file: relFile, filenameRfc: rfcNum, frontmatter: validated.frontmatter });
    staged.push({
      rfc: rfcNum,
      relFile,
      absFile,
      original,
      migrated: res.content,
      alreadyMigrated: res.alreadyMigrated,
      summarySha256Before: res.summarySha256Before,
      summarySha256After: res.summarySha256After,
    });
  }

  // Check for manifest entries without a corresponding live file
  for (const rfcNum of Object.keys(manifest.rfcs).sort()) {
    if (!seenRfcs.has(rfcNum)) {
      diagnostics.push(
        `Manifest entry RFC-${rfcNum} in ${manifestDisplay} has no matching rfcs/${rfcNum}-*.md file. Action: remove stale entry "${rfcNum}" from ${manifestDisplay} or restore rfcs/${rfcNum}-*.md, then rerun frontmatter-codemod.`,
      );
    }
  }

  // Cross-RFC validation over all staged files (acyclicity, reciprocity, maturity monotonicity)
  if (diagnostics.length === 0) {
    const cross = validateCrossRfcs(crossInputs);
    if (!cross.ok) {
      for (const d of cross.diagnostics) {
        diagnostics.push(`${d.file}: [${d.code}] ${d.message} Action: ${d.fix}`);
      }
    }
  }

  if (diagnostics.length > 0) {
    return formatOutput(1, [], diagnostics);
  }

  // Stage writes only in write mode after all validations pass
  const files: CodemodFileResult[] = [];
  for (const item of staged) {
    if (mode === 'write' && !item.alreadyMigrated) {
      try {
        writeAtomicUtf8(item.absFile, item.migrated);
        const readBack = fs.readFileSync(item.absFile);
        const parity = verifySummaryParity(item.original, readBack);
        if (!parity.ok) {
          return formatOutput(3, files, [
            `${item.relFile}: post-write ## Summary..EOF SHA-256 parity check failed. Action: restore ${item.relFile} from git and rerun frontmatter-codemod.`,
          ]);
        }
      } catch (err) {
        const code = (err as NodeJS.ErrnoException)?.code;
        return formatOutput(3, files, [
          `Failed writing ${item.relFile}${code ? ` (${code})` : ''}. Action: check file permissions and disk space for ${item.relFile}, then rerun frontmatter-codemod.`,
        ]);
      }
    }

    files.push({
      rfc: item.rfc,
      file: item.relFile,
      status: item.alreadyMigrated ? 'already-migrated' : 'migrated',
      summarySha256Before: item.summarySha256Before,
      summarySha256After: item.summarySha256After,
      parityOk: item.summarySha256Before === item.summarySha256After,
    });
  }

  return formatOutput(0, files, []);
}

export function runCli(argv: readonly string[], io?: CliIo): number {
  const out = io?.stdout ?? ((text: string) => process.stdout.write(text));
  const err = io?.stderr ?? ((text: string) => process.stderr.write(text));

  if (argv.includes('--help') || argv.includes('-h')) {
    out(USAGE);
    return 0;
  }

  let root = REPO_ROOT;
  let manifestPath: string | undefined;
  let dryRun = false;
  let check = false;
  let json = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--root') {
      const next = argv[i + 1];
      if (!next || next.startsWith('-')) {
        err(`Missing value for --root. Action: pass a repository root directory after --root or run with --help.\n\n${USAGE}`);
        return 2;
      }
      root = path.resolve(next);
      i += 1;
    } else if (arg === '--manifest') {
      const next = argv[i + 1];
      if (!next || next.startsWith('-')) {
        err(`Missing value for --manifest. Action: pass a manifest file path after --manifest or run with --help.\n\n${USAGE}`);
        return 2;
      }
      manifestPath = path.resolve(next);
      i += 1;
    } else if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '--check') {
      check = true;
    } else if (arg === '--json') {
      json = true;
    } else {
      err(`Unknown argument at position ${i + 1}. Action: remove the unrecognized option and pass only supported flags shown by --help.\n\n${USAGE}`);
      return 2;
    }
  }

  const result = runFrontmatterCodemod({ root, manifestPath, dryRun, check, json });
  if (result.stdout !== '') out(result.stdout);
  if (result.stderr !== '') err(result.stderr);
  return result.exitCode;
}

if (import.meta.main) {
  process.exitCode = runCli(process.argv.slice(2));
}
