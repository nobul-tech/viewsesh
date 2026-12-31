// Persisted RFC review report linter and repo-wide auditor: npm run check:review and npm run audit:reviews
// (RFC-0000 REQ-GOV-030, REQ-GOV-031, REQ-GOV-032; D8efc-002, D1062-001, D40ff-008, P10, P11, P17).
// The pure parsers live in the zero-I/O leaf tools/governance/src/review-schema.ts; this file owns the
// command line, the closed layout of docs/engineering/reviews/ and the hostile-input bounds on every read.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  compareCodeUnits,
  parseRfcReviewFilename,
  parseTemplateSections,
  REVIEW_RECORD_DIRS,
  REVIEW_SIZE_BOUND,
  REVIEW_SIZE_BOUND_TEXT,
  REVIEWS_DIR,
  type ReviewDefect,
  RFC_REVIEWS_DIR,
  redactDiagnostic,
  TEMPLATE_REL_PATH,
  type TemplateSection,
  validateReviewReportContent,
} from '../../governance/src/review-schema.ts';
import { isMacosMetadata } from './macos-metadata.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const TEMPLATE_FILE_RE = /^.+-TEMPLATE\.md$/;
const PLACEHOLDER_DIR_RULE =
  'holds .gitkeep alone until #476 lands its templates; return compliance-verifier, code-reviewer and doc-reviewer verdicts in the hand-back and the pull request body and keep full findings in the calling session scratch directory, then remove this entry';

export type BoundedRead =
  | { ok: true; text: string }
  | { ok: false; reason: 'absent' | 'link' | 'not-regular' | 'outside' | 'size' | 'unreadable'; message: string };

/**
 * Reads `rel` under `root` with the hostile-input bounds of REQ-GOV-032: every path component is a directory or
 * regular file seen through `lstat`, the real path stays inside the root and the file holds at most 1,048,576 bytes,
 * measured before its content is read. A symbolic link is reported without reading its target.
 */
export function readBoundedFile(root: string, rel: string): BoundedRead {
  const parts = rel.split('/');
  let abs = root;
  for (let i = 0; i < parts.length; i += 1) {
    abs = path.join(abs, parts[i] ?? '');
    const component = parts.slice(0, i + 1).join('/');
    const last = i === parts.length - 1;
    let st: fs.Stats;
    try {
      st = fs.lstatSync(abs);
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code === 'ENOENT' || code === 'ENOTDIR') return { ok: false, reason: 'absent', message: `${rel} is absent` };
      return { ok: false, reason: 'unreadable', message: `${component} is unreadable (${code ?? 'error'})` };
    }
    if (st.isSymbolicLink()) {
      return {
        ok: false,
        reason: 'link',
        message: `${component} is a symbolic link; replace it with a regular ${last ? 'file' : 'directory'} inside the repository (the link target stays unread)`,
      };
    }
    if (!last && !st.isDirectory()) return { ok: false, reason: 'not-regular', message: `${component} is not a directory` };
    if (last) {
      if (!st.isFile()) return { ok: false, reason: 'not-regular', message: `${rel} is not a regular file and cannot be read` };
      if (st.size > REVIEW_SIZE_BOUND) {
        return { ok: false, reason: 'size', message: `${rel} holds ${st.size} bytes, over the size bound of ${REVIEW_SIZE_BOUND_TEXT}` };
      }
    }
  }
  let realRoot: string;
  let realFile: string;
  try {
    realRoot = fs.realpathSync(root);
    realFile = fs.realpathSync(abs);
  } catch (err) {
    return { ok: false, reason: 'unreadable', message: `${rel} is unreadable (${(err as NodeJS.ErrnoException).code ?? 'error'})` };
  }
  if (!realFile.startsWith(`${realRoot}${path.sep}`)) return { ok: false, reason: 'outside', message: `${rel} resolves outside the repository` };
  const buf = fs.readFileSync(abs);
  if (buf.byteLength > REVIEW_SIZE_BOUND) {
    return { ok: false, reason: 'size', message: `${rel} holds ${buf.byteLength} bytes, over the size bound of ${REVIEW_SIZE_BOUND_TEXT}` };
  }
  return { ok: true, text: buf.toString('utf8') };
}

/** Loads and parses RRR-TEMPLATE.md under `root` within the bounds; any failure is a template defect (exit 2). */
export function loadTemplateFromRoot(root: string): { ok: true; sections: TemplateSection[] } | { ok: false; defect: string } {
  const read = readBoundedFile(root, TEMPLATE_REL_PATH);
  if (!read.ok) return { ok: false, defect: read.reason === 'absent' ? `${TEMPLATE_REL_PATH} is missing` : read.message };
  const parsed = parseTemplateSections(read.text);
  return parsed.ok ? parsed : { ok: false, defect: `${TEMPLATE_REL_PATH}: ${parsed.defect}` };
}

function toPosix(p: string): string {
  return p.replaceAll('\\', '/').replace(/^\.\//, '');
}

function defect(file: string, message: string, line = 1): ReviewDefect {
  return { file, line, message };
}

function sortedEntries(absDir: string): fs.Dirent[] {
  return fs
    .readdirSync(absDir, { withFileTypes: true })
    .filter((e) => !isMacosMetadata(e.name))
    .sort((a, b) => compareCodeUnits(a.name, b.name));
}

/** Files under an unlisted directory (not following links), or the directory itself when it holds none. */
function unlistedEntryDefects(root: string, rel: string, message: string): ReviewDefect[] {
  const out: ReviewDefect[] = [];
  const visit = (dirRel: string): void => {
    for (const e of sortedEntries(path.join(root, ...dirRel.split('/')))) {
      const childRel = `${dirRel}/${e.name}`;
      if (e.isDirectory()) visit(childRel);
      else out.push(defect(childRel, message));
    }
  };
  visit(rel);
  return out.length > 0 ? out : [defect(rel, message)];
}

function checkReport(root: string, rel: string, sections: readonly TemplateSection[]): ReviewDefect[] {
  const read = readBoundedFile(root, rel);
  if (!read.ok) return [defect(rel, read.reason === 'absent' ? 'review report file does not exist' : read.message)];
  return validateReviewReportContent(rel, read.text, sections);
}

function auditRfcsDir(root: string, sections: readonly TemplateSection[]): ReviewDefect[] {
  const out: ReviewDefect[] = [];
  for (const e of sortedEntries(path.join(root, ...RFC_REVIEWS_DIR.split('/')))) {
    const rel = `${RFC_REVIEWS_DIR}/${e.name}`;
    if (e.isSymbolicLink()) {
      out.push(defect(rel, `${rel} is a symbolic link; replace it with a regular file inside the repository (the link target stays unread)`));
    } else if (e.isDirectory()) {
      out.push(defect(rel, `nested directory under ${RFC_REVIEWS_DIR}/; reports live directly under ${RFC_REVIEWS_DIR}/, so move its reports up or remove it`));
    } else if (!e.isFile()) {
      out.push(defect(rel, `${rel} is not a regular file`));
    } else if (e.name !== '.gitkeep') {
      const name = parseRfcReviewFilename(rel);
      if (!name.ok) out.push(defect(rel, `filename does not match the report grammar: ${name.defect}`));
      else out.push(...checkReport(root, rel, sections));
    }
  }
  return out;
}

function auditPlaceholderDir(root: string, dirRel: string): ReviewDefect[] {
  const out: ReviewDefect[] = [];
  for (const e of sortedEntries(path.join(root, ...dirRel.split('/')))) {
    if (e.name === '.gitkeep' && e.isFile()) continue;
    out.push(defect(`${dirRel}/${e.name}`, `${dirRel}/ ${PLACEHOLDER_DIR_RULE}`));
  }
  return out;
}

/** Checks the closed layout of docs/engineering/reviews/ (REQ-GOV-030) and validates every report under rfcs/. */
function auditAll(root: string, sections: readonly TemplateSection[]): ReviewDefect[] {
  const parts = REVIEWS_DIR.split('/');
  for (let i = 0; i < parts.length; i += 1) {
    const rel = parts.slice(0, i + 1).join('/');
    let st: fs.Stats;
    try {
      st = fs.lstatSync(path.join(root, ...rel.split('/')));
    } catch {
      return [];
    }
    if (st.isSymbolicLink()) return [defect(rel, `${rel} is a symbolic link; replace it with a regular directory inside the repository`)];
    if (!st.isDirectory()) return [defect(rel, `${rel} is not a directory`)];
  }
  const out: ReviewDefect[] = [];
  const allowed = 'allowed top-level entries are README.md, *-TEMPLATE.md, rfcs/, compliance/, code/ and docs/';
  for (const e of sortedEntries(path.join(root, ...parts))) {
    const rel = `${REVIEWS_DIR}/${e.name}`;
    if (e.isSymbolicLink()) {
      out.push(defect(rel, `${rel} is a symbolic link pointing outside the checked layout; replace it with a regular entry inside the repository`));
    } else if (e.isDirectory()) {
      if (!REVIEW_RECORD_DIRS.includes(e.name))
        out.push(...unlistedEntryDefects(root, rel, `unlisted directory "${rel}/" (${allowed}); remove it or move its files`));
      else if (e.name === 'rfcs') out.push(...auditRfcsDir(root, sections));
      else out.push(...auditPlaceholderDir(root, rel));
    } else if (!e.isFile()) {
      out.push(defect(rel, `${rel} is not a regular file or directory (${allowed}); remove it`));
    } else if (e.name !== 'README.md' && !TEMPLATE_FILE_RE.test(e.name)) {
      out.push(defect(rel, `unlisted top-level file (${allowed}); remove it or move it`));
    }
  }
  return out;
}

export type AuditResult =
  | { ok: true; checkedCount: number }
  | { ok: false; exitCode: 1; defects: ReviewDefect[] }
  | { ok: false; exitCode: 2; templateError: string; defects: [] };

/** Audits all of docs/engineering/reviews/ (`all: true`) or the named report paths under `root`. */
export function auditReviewReports(root: string, options: { all: boolean; files: readonly string[] }): AuditResult {
  const template = loadTemplateFromRoot(root);
  if (!template.ok) return { ok: false, exitCode: 2, templateError: template.defect, defects: [] };
  const defects: ReviewDefect[] = [];
  let checkedCount = 0;
  if (options.all) {
    defects.push(...auditAll(root, template.sections));
    const rfcsAbs = path.join(root, ...RFC_REVIEWS_DIR.split('/'));
    if (fs.existsSync(rfcsAbs) && fs.lstatSync(rfcsAbs).isDirectory()) {
      checkedCount = sortedEntries(rfcsAbs).filter((e) => e.isFile() && e.name !== '.gitkeep').length;
    }
  } else {
    for (const raw of options.files) {
      const rel = path.isAbsolute(raw) ? toPosix(path.relative(root, raw)) : toPosix(raw);
      checkedCount += 1;
      const name = parseRfcReviewFilename(rel);
      if (!name.ok) defects.push(defect(rel, name.defect));
      else defects.push(...checkReport(root, name.parsed.rel, template.sections));
    }
  }
  return defects.length > 0 ? { ok: false, exitCode: 1, defects } : { ok: true, checkedCount };
}

function formatErrorOutput(result: Extract<AuditResult, { ok: false }>, all: boolean): string {
  const lines: string[] = [];
  if (result.exitCode === 2) {
    lines.push(`Found: ${TEMPLATE_REL_PATH}:1: ${result.templateError}`);
    lines.push(
      `Fix: Restore ${TEMPLATE_REL_PATH} as a regular file of at most ${REVIEW_SIZE_BOUND_TEXT} inside the repository whose "## Report skeleton" holds exactly one closed four-backtick markdown fence with ## REV-<NNNN>-<NN> sections numbered from 01 without gaps or repeats.`,
    );
    lines.push(`Retest: ${all ? 'npm run audit:reviews' : 'npm run check:review -- <file>'}`);
    return `${lines.join('\n')}\n`;
  }
  const sorted = [...result.defects].sort((a, b) => compareCodeUnits(a.file, b.file) || a.line - b.line);
  const byFile = new Map<string, ReviewDefect[]>();
  for (const d of sorted) byFile.set(d.file, [...(byFile.get(d.file) ?? []), d]);
  for (const [file, fileDefects] of byFile) {
    for (const d of fileDefects) lines.push(`Found: ${d.file}:${d.line}: ${d.message}`);
    lines.push(
      `Fix: Repair or remove ${file} so it follows ${TEMPLATE_REL_PATH} and the closed layout of ${REVIEWS_DIR}/ (reports directly under ${RFC_REVIEWS_DIR}/ with a valid UTC HH-MM filename, the three-line non-normative header, the template's REV-<NNNN>-<NN> sections and zero non-fenced REQ-* tables).`,
    );
    lines.push(`Retest: ${file.endsWith('.md') ? `npm run check:review -- ${file}` : 'npm run audit:reviews'}`);
  }
  return `${lines.join('\n')}\n`;
}

const USAGE = `Usage: node tools/repo-check/src/review-reports.ts [--root <dir>] (--all | <file...>) [--help]

Validates persisted RFC review reports under docs/engineering/reviews/rfcs/
against docs/engineering/reviews/RRR-TEMPLATE.md (RFC-0000 REQ-GOV-030 to 032).

Options:
  --all         Audit the layout of docs/engineering/reviews/ and every report under rfcs/.
  --root <dir>  Repository root directory (defaults to this repository).
  --help, -h    Print this help text.

Exit codes: 0 clean, 1 report or layout defect, 2 template defect or usage error, 3 internal error.
`;

function parseArgs(args: readonly string[]): { root: string; all: boolean; files: string[] } | { help: true } | { error: string } {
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
  if (!all && files.length === 0) return { error: 'pass --all or one or more review report file paths' };
  if (all && files.length > 0) return { error: 'pass either --all or explicit file paths, not both' };
  return { root, all, files };
}

function localPaths(root?: string): (string | undefined)[] {
  const out: (string | undefined)[] = [process.env.HOME, process.env.USERPROFILE];
  if (root !== undefined) {
    out.push(root);
    try {
      out.push(fs.realpathSync(root));
    } catch {
      // The unresolved root is redacted above; an unresolvable root leaves nothing more to redact.
    }
  }
  return out;
}

export function main(args: readonly string[]): number {
  const parsed = parseArgs(args);
  if ('help' in parsed) {
    process.stdout.write(USAGE);
    return 0;
  }
  if ('error' in parsed) {
    process.stderr.write(redactDiagnostic(`${parsed.error}\n\n${USAGE}`, localPaths()));
    return 2;
  }
  const result = auditReviewReports(parsed.root, { all: parsed.all, files: parsed.files });
  if (result.ok) {
    process.stdout.write(`${parsed.all ? 'audit:reviews' : 'check:review'}: clean (${result.checkedCount} report(s) checked)\n`);
    return 0;
  }
  process.stderr.write(redactDiagnostic(formatErrorOutput(result, parsed.all), localPaths(parsed.root)));
  return result.exitCode;
}

if (import.meta.main || (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    const msg = redactDiagnostic(err instanceof Error ? err.message : String(err), localPaths());
    process.stderr.write(`check:review: internal error: ${msg}\n`);
    process.exitCode = 3;
  }
}
