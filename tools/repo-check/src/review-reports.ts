// Persisted RFC review report linter and repo-wide auditor
// (RFC-0000 REQ-GOV-030, REQ-GOV-031, REQ-GOV-032; D8efc-002, D1062-001, D40ff-008, P11, P17).
// Plain Node 26 built-ins only; reads required REV-<NNNN>-<NN> H2 sections dynamically
// from docs/engineering/reviews/RRR-TEMPLATE.md.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripDisallowedCodePoints } from '../../governance/src/frontmatter.ts';
import { isMacosMetadata } from './macos-metadata.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');

export const REVIEWS_DIR = 'docs/engineering/reviews';
export const RFC_REVIEWS_DIR = 'docs/engineering/reviews/rfcs';
export const TEMPLATE_REL_PATH = 'docs/engineering/reviews/RRR-TEMPLATE.md';
export const ALLOWED_REVIEW_SUBDIRS: ReadonlySet<string> = new Set(['rfcs', 'compliance', 'code', 'docs']);

export type TemplateSection = {
  seq: string;
  title: string;
};

export type ParsedReviewFilename = {
  rel: string;
  rfc: string;
  slug: string;
  version: string;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
};

export type ReviewDefect = {
  file: string;
  line: number;
  message: string;
};

const FULL_FILENAME_RE = /^(\d{4})-([a-z0-9-]+)-review-v(\d+\.\d+)-(\d{4})-(\d{2})-(\d{2})-(\d{2})-(\d{2})\.md$/;
const SUFFIXED_FILENAME_RE = /^\d{4}-[a-z0-9-]+-review-v\d+\.\d+-\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-\d+\.md$/;
const DATE_ONLY_FILENAME_RE = /^\d{4}-[a-z0-9-]+-review-v\d+\.\d+-\d{4}-\d{2}-\d{2}\.md$/;
const H1_HEADER_RE = /^# RFC-(\d{4}) Review: (.+?) \(v(\d+\.\d+)\)$/;
const H2_HEADING_RE = /^ {0,3}##[ \t]+(.+?)[ \t]*$/;
const REV_H2_RE = /^REV-(\d{4})-(\d{2}):\s*(.+?)\s*$/;
const TEMPLATE_REV_H2_RE = /^## REV-<NNNN>-(\d{2}):\s*(.+?)\s*$/;
const NORMATIVE_TABLE_HEADER_RE = /^\s*\|\s*ID\s*\|\s*Requirement\b.*\|/i;
const FIRST_COL_REQ_ROW_RE = /^\s*\|\s*`?(REQ-[A-Z]+-\d{3,})`?\s*\|/;
const UNIX_HOME_RE = /(?:\/Users|\/home)\/[^\s"'<>|:,;)\]]+/g;
const WIN_HOME_RE = /[A-Za-z]:[\\/]Users[\\/][^\s"'<>|:,;)\]]+/gi;
const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;

function toPosix(p: string): string {
  return p.replaceAll('\\', '/').replace(/^\.\//, '');
}

/** Sanitizes diagnostic text per P11 (never leaks local root, HOME, emails, or disallowed code points). */
export function sanitizeReviewDiagnostic(text: string, root?: string): string {
  let out = text;
  if (root !== undefined && root !== '') {
    const resolved = path.resolve(root);
    const variants = new Set([root, resolved, toPosix(root), toPosix(resolved)]);
    for (const v of variants) {
      if (v !== '') out = out.split(v).join('[redacted-path]');
    }
  }
  for (const envKey of ['HOME', 'USERPROFILE'] as const) {
    const val = process.env[envKey];
    if (val !== undefined && val !== '') {
      out = out.split(val).join('[redacted-path]');
      out = out.split(toPosix(val)).join('[redacted-path]');
    }
  }
  out = stripDisallowedCodePoints(out);
  out = out.replace(UNIX_HOME_RE, '[redacted-path]').replace(WIN_HOME_RE, '[redacted-path]').replace(EMAIL_RE, '[redacted-email]');
  return out;
}

function daysInUtcMonth(year: number, month: number): number {
  if (month === 2) {
    const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    return isLeap ? 29 : 28;
  }
  return month === 4 || month === 6 || month === 9 || month === 11 ? 30 : 31;
}

/** Validates an RFC review report repo-relative path, filename grammar, and UTC date/time bounds (REQ-GOV-030, REQ-GOV-032). */
export function parseRfcReviewFilename(rawRelPath: string): { ok: true; parsed: ParsedReviewFilename } | { ok: false; defect: string } {
  const rel = toPosix(rawRelPath.trim());
  if (rel === '' || rel.startsWith('/') || rel.split('/').includes('..')) {
    return { ok: false, defect: 'invalid path: expected repo-relative path under docs/engineering/reviews/rfcs/' };
  }

  if (!rel.startsWith(`${REVIEWS_DIR}/`)) {
    return { ok: false, defect: 'unlisted directory: review records must live under docs/engineering/reviews/rfcs/' };
  }

  const afterRoot = rel.slice(`${REVIEWS_DIR}/`.length);
  const parts = afterRoot.split('/');
  if (parts.length < 2) {
    return { ok: false, defect: 'invalid directory: RFC review reports must live under docs/engineering/reviews/rfcs/' };
  }
  const subdir = parts[0] ?? '';
  if (!ALLOWED_REVIEW_SUBDIRS.has(subdir)) {
    return {
      ok: false,
      defect: `unlisted directory "${REVIEWS_DIR}/${subdir}/": allowed directories are rfcs/, compliance/, code/, and docs/ (place RFC review reports under ${RFC_REVIEWS_DIR}/)`,
    };
  }
  if (subdir !== 'rfcs' || parts.length !== 2) {
    return { ok: false, defect: `invalid directory: RFC review reports must live directly under ${RFC_REVIEWS_DIR}/` };
  }

  const base = parts[1] ?? '';
  if (SUFFIXED_FILENAME_RE.test(base)) {
    return {
      ok: false,
      defect: 'invalid filename: numeric collision suffix is not allowed; use UTC timestamp YYYY-MM-DD-HH-MM without suffixes',
    };
  }
  if (DATE_ONLY_FILENAME_RE.test(base)) {
    return {
      ok: false,
      defect: 'invalid filename: missing UTC HH-MM timestamp; expected <NNNN>-<slug>-review-v<M.N>-<YYYY>-<MM>-<DD>-<HH>-<MM>.md',
    };
  }

  const match = FULL_FILENAME_RE.exec(base);
  if (match === null) {
    return {
      ok: false,
      defect: 'invalid filename: expected <NNNN>-<slug>-review-v<M.N>-<YYYY>-<MM>-<DD>-<HH>-<MM>.md with UTC timestamp',
    };
  }

  const rfc = match[1] ?? '';
  const slug = match[2] ?? '';
  const version = match[3] ?? '';
  const yearStr = match[4] ?? '';
  const monthStr = match[5] ?? '';
  const dayStr = match[6] ?? '';
  const hourStr = match[7] ?? '';
  const minuteStr = match[8] ?? '';

  const year = Number.parseInt(yearStr, 10);
  const month = Number.parseInt(monthStr, 10);
  const day = Number.parseInt(dayStr, 10);
  const hour = Number.parseInt(hourStr, 10);
  const minute = Number.parseInt(minuteStr, 10);

  const timeErrors: string[] = [];
  if (month < 1 || month > 12) {
    timeErrors.push(`invalid UTC date month ${monthStr} (expected 01-12)`);
  } else {
    const maxDay = daysInUtcMonth(year, month);
    if (day < 1 || day > maxDay) {
      timeErrors.push(`invalid UTC calendar day ${dayStr} for ${yearStr}-${monthStr} (valid range 01-${String(maxDay).padStart(2, '0')})`);
    }
  }
  if (hour < 0 || hour > 23) {
    timeErrors.push(`invalid UTC hour ${hourStr} (expected 00-23)`);
  }
  if (minute < 0 || minute > 59) {
    timeErrors.push(`invalid UTC minute ${minuteStr} (expected 00-59)`);
  }

  if (timeErrors.length > 0) {
    return { ok: false, defect: `invalid UTC timestamp in filename: ${timeErrors.join('; ')}` };
  }

  return {
    ok: true,
    parsed: { rel, rfc, slug, version, year, month, day, hour, minute },
  };
}

/** Extracts required REV-<NNNN>-<NN> H2 sections dynamically from the fenced markdown skeleton in RRR-TEMPLATE.md (REQ-GOV-031, REQ-GOV-032). */
export function parseTemplateSections(templateText: string): { ok: true; sections: TemplateSection[] } | { ok: false; defect: string } {
  const lines = templateText.replace(/\r\n/g, '\n').split('\n');
  let outerFence: { ch: string; len: number } | null = null;
  let innerFence: { ch: string; len: number } | null = null;
  const sections: TemplateSection[] = [];
  let foundSkeleton = false;

  for (const line of lines) {
    const fenceMatch = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (outerFence === null) {
      if (fenceMatch !== null) {
        const ch = fenceMatch[1][0];
        const info = (fenceMatch[2] ?? '').trim();
        if ((ch === '~' || !info.includes('`')) && /^markdown(?:\s|$)/i.test(info)) {
          outerFence = { ch, len: fenceMatch[1].length };
          foundSkeleton = true;
        }
      }
      continue;
    }

    if (
      innerFence === null &&
      fenceMatch !== null &&
      fenceMatch[1][0] === outerFence.ch &&
      fenceMatch[1].length >= outerFence.len &&
      /^[ \t]*$/.test(fenceMatch[2] ?? '')
    ) {
      outerFence = null;
      continue;
    }

    if (innerFence === null) {
      if (fenceMatch !== null) {
        const ch = fenceMatch[1][0];
        const info = fenceMatch[2] ?? '';
        if (ch === '~' || !info.includes('`')) {
          innerFence = { ch, len: fenceMatch[1].length };
          continue;
        }
      }
      const m = TEMPLATE_REV_H2_RE.exec(line.trim());
      if (m !== null) {
        sections.push({ seq: m[1] ?? '', title: (m[2] ?? '').trim() });
      }
    } else if (fenceMatch !== null && fenceMatch[1][0] === innerFence.ch && fenceMatch[1].length >= innerFence.len && /^[ \t]*$/.test(fenceMatch[2] ?? '')) {
      innerFence = null;
    }
  }

  if (!foundSkeleton || sections.length === 0) {
    return {
      ok: false,
      defect: `${TEMPLATE_REL_PATH} does not contain a fenced markdown skeleton with required REV-<NNNN>-<NN> H2 sections`,
    };
  }
  return { ok: true, sections };
}

/** Reads and parses RRR-TEMPLATE.md under `root`. */
export function loadTemplateFromRoot(root: string): { ok: true; sections: TemplateSection[] } | { ok: false; defect: string } {
  const templateAbs = path.join(root, ...TEMPLATE_REL_PATH.split('/'));
  let raw: string;
  try {
    raw = fs.readFileSync(templateAbs, 'utf8');
  } catch {
    return { ok: false, defect: `${TEMPLATE_REL_PATH} is missing or unreadable` };
  }
  return parseTemplateSections(raw);
}

/** Validates one persisted RFC review report against filename rules, 3-line header, sequential REV H2 IDs, template sections, and non-fenced REQ-* guards. */
export function validateReviewReportContent(relPath: string, content: string, templateSections: readonly TemplateSection[]): ReviewDefect[] {
  const fileCheck = parseRfcReviewFilename(relPath);
  if (!fileCheck.ok) {
    return [{ file: toPosix(relPath), line: 1, message: fileCheck.defect }];
  }
  const { rel, rfc, slug, version } = fileCheck.parsed;
  const defects: ReviewDefect[] = [];
  const lines = content.replace(/\r\n/g, '\n').split('\n');

  // Identify the end of the header region (before the first non-fenced H2 heading).
  let firstH2Idx = lines.length;
  let fence: { ch: string; len: number } | null = null;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? '';
    const fm = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (fence === null) {
      if (fm !== null && (fm[1][0] === '~' || !(fm[2] ?? '').includes('`'))) {
        fence = { ch: fm[1][0], len: fm[1].length };
        continue;
      }
      if (H2_HEADING_RE.test(line)) {
        firstH2Idx = i;
        break;
      }
    } else if (fm !== null && fm[1][0] === fence.ch && fm[1].length >= fence.len && /^[ \t]*$/.test(fm[2] ?? '')) {
      fence = null;
    }
  }

  // 1. Validate line 1 H1 header: # RFC-<NNNN> Review: <Title> (v<M.N>)
  const firstNonBlankIdx = lines.slice(0, firstH2Idx).findIndex((l) => l.trim() !== '');
  if (firstNonBlankIdx === -1) {
    defects.push({ file: rel, line: 1, message: `missing H1 header: expected "# RFC-${rfc} Review: <Title> (v${version})"` });
  } else {
    const h1Line = (lines[firstNonBlankIdx] ?? '').trim();
    const h1Match = H1_HEADER_RE.exec(h1Line);
    if (h1Match === null) {
      defects.push({
        file: rel,
        line: firstNonBlankIdx + 1,
        message: `malformed H1 header: expected "# RFC-${rfc} Review: <Title> (v${version})"`,
      });
    } else {
      const h1Rfc = h1Match[1] ?? '';
      const h1Version = h1Match[3] ?? '';
      if (h1Rfc !== rfc) {
        defects.push({
          file: rel,
          line: firstNonBlankIdx + 1,
          message: `mismatched H1 header RFC number RFC-${h1Rfc} (expected RFC-${rfc})`,
        });
      }
      if (h1Version !== version) {
        defects.push({
          file: rel,
          line: firstNonBlankIdx + 1,
          message: `mismatched H1 header version v${h1Version} (expected v${version})`,
        });
      }
    }
  }

  // 2 & 3. Extract header bullets before firstH2Idx, normalizing 80-char MD013 wrapped continuations.
  let reviewOf: { line: number; text: string } | undefined;
  let normativeStatus: { line: number; text: string } | undefined;
  for (let i = Math.max(0, firstNonBlankIdx + 1); i < firstH2Idx; i += 1) {
    const rawLine = lines[i] ?? '';
    if (!rawLine.startsWith('- ')) continue;
    const startLine = i + 1;
    let joined = rawLine.trim();
    while (i + 1 < firstH2Idx && /^[ \t]+\S/.test(lines[i + 1] ?? '')) {
      i += 1;
      joined += ` ${(lines[i] ?? '').trim()}`;
    }
    const normalized = joined.replace(/\s+/g, ' ').trim();
    if (normalized.startsWith('- Review of:')) {
      reviewOf = { line: startLine, text: normalized };
    } else if (normalized.startsWith('- Normative status:')) {
      normativeStatus = { line: startLine, text: normalized };
    }
  }

  const expectedReviewOf = `- Review of: [RFC-${rfc}](../../../../rfcs/${rfc}-${slug}.md)`;
  if (reviewOf === undefined) {
    defects.push({
      file: rel,
      line: Math.min(3, Math.max(1, lines.length)),
      message: `missing header line "${expectedReviewOf}"`,
    });
  } else if (reviewOf.text !== expectedReviewOf) {
    defects.push({
      file: rel,
      line: reviewOf.line,
      message: `malformed Review of header line: expected "${expectedReviewOf}"`,
    });
  }

  const expectedNormative = `- Normative status: Non-normative review record (requirements live exclusively in RFC-${rfc})`;
  if (normativeStatus === undefined) {
    defects.push({
      file: rel,
      line: Math.min(4, Math.max(1, lines.length)),
      message: `missing header line "${expectedNormative}"`,
    });
  } else if (normativeStatus.text !== expectedNormative) {
    defects.push({
      file: rel,
      line: normativeStatus.line,
      message: `malformed Normative status header line: expected "${expectedNormative}"`,
    });
  }

  // 4 & 5. Fence-aware scan for sequential REV-<NNNN>-<NN> H2 headings and forbidden non-fenced REQ-* tables/rows.
  fence = null;
  const seenRevIds = new Set<string>();
  const seenSeqStrs = new Set<string>();
  let expectedNextSeq = 1;

  for (let i = 0; i < lines.length; i += 1) {
    const lineNo = i + 1;
    const line = lines[i] ?? '';
    const fm = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (fence === null) {
      if (fm !== null && (fm[1][0] === '~' || !(fm[2] ?? '').includes('`'))) {
        fence = { ch: fm[1][0], len: fm[1].length };
        continue;
      }
    } else {
      if (fm !== null && fm[1][0] === fence.ch && fm[1].length >= fence.len && /^[ \t]*$/.test(fm[2] ?? '')) {
        fence = null;
      }
      continue;
    }

    const h2Match = H2_HEADING_RE.exec(line);
    if (h2Match !== null) {
      const headingBody = (h2Match[1] ?? '').trim();
      const revMatch = REV_H2_RE.exec(headingBody);
      if (revMatch === null) {
        defects.push({
          file: rel,
          line: lineNo,
          message: `invalid H2 heading format: expected "## REV-${rfc}-<NN>: <Title>"`,
        });
      } else {
        const h2Rfc = revMatch[1] ?? '';
        const h2SeqStr = revMatch[2] ?? '';
        const h2SeqNum = Number.parseInt(h2SeqStr, 10);
        const revId = `REV-${h2Rfc}-${h2SeqStr}`;
        if (h2Rfc !== rfc) {
          defects.push({
            file: rel,
            line: lineNo,
            message: `mismatched RFC number in H2 section ID ${revId} (does not match filename RFC-${rfc})`,
          });
        } else if (seenRevIds.has(revId)) {
          defects.push({
            file: rel,
            line: lineNo,
            message: `duplicate H2 section ID ${revId}`,
          });
        } else {
          seenRevIds.add(revId);
          seenSeqStrs.add(h2SeqStr);
          if (h2SeqNum !== expectedNextSeq) {
            const expectedId = `REV-${rfc}-${String(expectedNextSeq).padStart(2, '0')}`;
            defects.push({
              file: rel,
              line: lineNo,
              message: `non-sequential H2 section ID ${revId} (expected ${expectedId})`,
            });
          }
          expectedNextSeq = h2SeqNum + 1;
        }
      }
      continue;
    }

    if (NORMATIVE_TABLE_HEADER_RE.test(line)) {
      defects.push({
        file: rel,
        line: lineNo,
        message: 'normative REQ-* table header is forbidden outside fenced code blocks',
      });
      continue;
    }

    const reqRowMatch = FIRST_COL_REQ_ROW_RE.exec(line);
    if (reqRowMatch !== null) {
      defects.push({
        file: rel,
        line: lineNo,
        message: `forbidden first-column normative requirement row (${reqRowMatch[1]}) outside fenced code blocks`,
      });
    }
  }

  // 6. Verify every required template section is present.
  for (const sec of templateSections) {
    if (!seenSeqStrs.has(sec.seq)) {
      defects.push({
        file: rel,
        line: Math.max(1, lines.length),
        message: `missing required template section REV-${rfc}-${sec.seq}: ${sec.title}`,
      });
    }
  }

  return defects;
}

function collectFilesRecursive(root: string, relDir: string): string[] {
  const fullDir = path.join(root, ...relDir.split('/'));
  if (!fs.existsSync(fullDir)) return [];
  const out: string[] = [];
  const visit = (currentRel: string): void => {
    const entries = fs.readdirSync(path.join(root, ...currentRel.split('/')), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (isMacosMetadata(entry.name)) continue;
      const childRel = `${currentRel}/${entry.name}`;
      if (entry.isDirectory()) {
        visit(childRel);
      } else if (entry.isFile() || entry.isSymbolicLink()) {
        out.push(childRel);
      }
    }
  };
  visit(relDir);
  return out;
}

export type AuditResult = { ok: true; checkedCount: number } | { ok: false; exitCode: 1 | 2; templateError?: string; defects: ReviewDefect[] };

/** Audits either all files under docs/engineering/reviews/ (`all: true`) or specific target paths. */
export function auditReviewReports(root: string, options: { all: boolean; files: readonly string[] }): AuditResult {
  const template = loadTemplateFromRoot(root);
  if (!template.ok) {
    return { ok: false, exitCode: 2, templateError: template.defect, defects: [] };
  }

  const defects: ReviewDefect[] = [];
  let checkedCount = 0;

  if (options.all) {
    const reviewsAbs = path.join(root, ...REVIEWS_DIR.split('/'));
    if (!fs.existsSync(reviewsAbs)) {
      return { ok: true, checkedCount: 0 };
    }
    const topEntries = fs.readdirSync(reviewsAbs, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of topEntries) {
      if (isMacosMetadata(entry.name)) continue;
      if (!entry.isDirectory()) continue;
      const subRel = `${REVIEWS_DIR}/${entry.name}`;
      if (!ALLOWED_REVIEW_SUBDIRS.has(entry.name)) {
        const unlistedFiles = collectFilesRecursive(root, subRel).filter((f) => path.posix.basename(f) !== '.gitkeep');
        if (unlistedFiles.length === 0) {
          defects.push({
            file: subRel,
            line: 1,
            message: `unlisted directory "${subRel}/": allowed review directories are rfcs/, compliance/, code/, and docs/`,
          });
        } else {
          for (const rel of unlistedFiles) {
            checkedCount += 1;
            defects.push({
              file: rel,
              line: 1,
              message: `unlisted directory "${subRel}/": allowed review directories are rfcs/, compliance/, code/, and docs/ (place RFC review reports under ${RFC_REVIEWS_DIR}/)`,
            });
          }
        }
        continue;
      }

      if (entry.name === 'rfcs') {
        const rfcReports = collectFilesRecursive(root, subRel).filter((f) => path.posix.basename(f) !== '.gitkeep');
        for (const rel of rfcReports) {
          checkedCount += 1;
          const absFile = path.join(root, ...rel.split('/'));
          let content: string;
          try {
            content = fs.readFileSync(absFile, 'utf8');
          } catch {
            defects.push({ file: rel, line: 1, message: 'unable to read review report file' });
            continue;
          }
          defects.push(...validateReviewReportContent(rel, content, template.sections));
        }
      }
    }
  } else {
    for (const rawArg of options.files) {
      const rel = path.isAbsolute(rawArg) ? toPosix(path.relative(root, rawArg)) : toPosix(rawArg);
      checkedCount += 1;
      const fileCheck = parseRfcReviewFilename(rel);
      if (!fileCheck.ok) {
        defects.push({ file: rel, line: 1, message: fileCheck.defect });
        continue;
      }
      const absFile = path.resolve(root, ...fileCheck.parsed.rel.split('/'));
      if (!fs.existsSync(absFile)) {
        defects.push({ file: fileCheck.parsed.rel, line: 1, message: 'review report file does not exist' });
        continue;
      }
      let content: string;
      try {
        content = fs.readFileSync(absFile, 'utf8');
      } catch {
        defects.push({ file: fileCheck.parsed.rel, line: 1, message: 'unable to read review report file' });
        continue;
      }
      defects.push(...validateReviewReportContent(fileCheck.parsed.rel, content, template.sections));
    }
  }

  if (defects.length > 0) {
    return { ok: false, exitCode: 1, defects };
  }
  return { ok: true, checkedCount };
}

function formatErrorOutput(result: Extract<AuditResult, { ok: false }>, root: string): string {
  const lines: string[] = [];
  if (result.templateError !== undefined) {
    lines.push(`Found: ${TEMPLATE_REL_PATH}:1: ${result.templateError}`);
    lines.push(`Fix: Restore ${TEMPLATE_REL_PATH} with a fenced markdown skeleton defining the required REV-<NNNN>-<NN> H2 sections.`);
    lines.push('Retest: npm run audit:reviews');
    return `${sanitizeReviewDiagnostic(lines.join('\n'), root)}\n`;
  }

  const byFile = new Map<string, ReviewDefect[]>();
  for (const defect of result.defects) {
    const list = byFile.get(defect.file) ?? [];
    list.push(defect);
    byFile.set(defect.file, list);
  }

  for (const [file, fileDefects] of byFile) {
    for (const d of fileDefects) {
      lines.push(`Found: ${d.file}:${d.line}: ${d.message}`);
    }
    lines.push(
      `Fix: Repair ${file} to follow ${TEMPLATE_REL_PATH} (valid UTC HH-MM filename under ${RFC_REVIEWS_DIR}/, three-line non-normative header, unique sequential REV-<NNNN>-<NN> H2 sections matching the filename, and zero non-fenced REQ-* tables).`,
    );
    lines.push(`Retest: npm run check:review -- ${file}`);
  }

  return `${sanitizeReviewDiagnostic(lines.join('\n'), root)}\n`;
}

const USAGE = `Usage: node tools/repo-check/src/review-reports.ts [--root <dir>] (--all | <file...>) [--help]

Validates persisted RFC review reports under docs/engineering/reviews/rfcs/
against docs/engineering/reviews/RRR-TEMPLATE.md (RFC-0000 REQ-GOV-030 to 032).

Options:
  --all         Audit all directories and RFC review reports under docs/engineering/reviews/.
  --root <dir>  Repository root directory (defaults to this repository).
  --help, -h    Print this help text.

Exit codes: 0 clean, 1 validation failure, 2 missing/unreadable template or usage error, 3 internal error.
`;

function parseArgs(args: string[]): { root: string; all: boolean; files: string[] } | { help: true } | { error: string } {
  let root = REPO_ROOT;
  let all = false;
  const files: string[] = [];

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i] ?? '';
    if (arg === '--help' || arg === '-h') return { help: true };
    if (arg === '--all') {
      all = true;
    } else if (arg === '--root') {
      const val = args[i + 1];
      if (val === undefined || val === '') return { error: '--root requires a directory path' };
      if (!fs.existsSync(val) || !fs.statSync(val).isDirectory()) return { error: '--root path is not an existing directory' };
      root = path.resolve(val);
      i += 1;
    } else if (arg.startsWith('-')) {
      return { error: `unknown option: ${arg}` };
    } else {
      files.push(arg);
    }
  }

  if (!all && files.length === 0) {
    return { error: 'pass --all or one or more review report file paths' };
  }
  if (all && files.length > 0) {
    return { error: 'pass either --all or explicit file paths, not both' };
  }
  return { root, all, files };
}

export function main(args: string[]): number {
  const parsed = parseArgs(args);
  if ('help' in parsed) {
    process.stdout.write(USAGE);
    return 0;
  }
  if ('error' in parsed) {
    process.stderr.write(`${parsed.error}\n\n${USAGE}`);
    return 2;
  }

  const result = auditReviewReports(parsed.root, { all: parsed.all, files: parsed.files });
  if (result.ok) {
    const mode = parsed.all ? 'audit:reviews' : 'check:review';
    process.stdout.write(`${mode}: clean (${result.checkedCount} report(s) checked)\n`);
    return 0;
  }

  process.stderr.write(formatErrorOutput(result, parsed.root));
  return result.exitCode;
}

if (import.meta.main || (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    const msg = sanitizeReviewDiagnostic(err instanceof Error ? err.message : String(err));
    process.stderr.write(`check:review: internal error: ${msg}\n`);
    process.exitCode = 3;
  }
}
