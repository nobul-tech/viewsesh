// PR-body doc-review, compliance-review and RFC-review check: RFC-0005 REQ-HRN-016,
// REQ-HRN-180, REQ-HRN-278; RFC-0015 REQ-PRC-026; RFC-0008 REQ-BLD-055; RFC-0040 REQ-GOV-063;
// D7141-081, D40ff-010, D2ffd-004, D2ffd-005.
// Section headings, near matches, doc review entries, compliance blocks and the
// body-file flags come from the shared PR-body parser (RFC-0016 REQ-DLV-010,
// 011, 012; D65ce-020).

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  bodyFileFromArgs,
  type ComplianceBlock,
  type ComplianceVerdict,
  complianceBlocks,
  type DocVerdict,
  docReviewEntries,
  nearMatchLineNumber,
  nearMatchMessage,
  parsePrBody,
  type RfcReviewBlock,
  type RfcReviewExempt,
  type RfcReviewVerdict,
  rfcReviewBlockDefects,
  rfcReviewBlocks,
  rfcReviewExempt,
  type SectionName,
} from '../../ci/src/pr-body.ts';
import { type ParsedFrontmatter, parseFrontmatter, stripDisallowedCodePoints } from '../../governance/src/frontmatter.ts';
import {
  analyzeReportEntries,
  compareCodeUnits,
  type FeedbackTally,
  parseFeedbackTally,
  parseReportVerdictBlock,
  parseTemplateSections,
  type ReportEntry,
  REVIEW_SIZE_BOUND,
  REVIEW_SIZE_BOUND_TEXT,
  redactDiagnostic,
  rfcFrontmatterVersion,
  TEMPLATE_REL_PATH,
  type TemplateSection,
  validateReviewReportContent,
} from '../../governance/src/review-schema.ts';
import { readBoundedFile } from '../../repo-check/src/review-reports.ts';
import { isGeneratedMarkdownPath, isPersistedReviewRecordPath, toPosix } from './generated.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const DEFAULT_BOT_AUTHORS = '.github/bot-authors.json';
const RELEASE_ROLES: ReadonlySet<string> = new Set(['release', 'release-tool', 'release-please']);
const COMPLIANCE_TRIGGER_PREFIXES: readonly string[] = ['rfcs/', 'agents/', '.claude/', '.cursor/', '.grok/', '.agents/', '.codex/', '.opencode/'];
// RRR-TEMPLATE.md governs the review gate, so a change to it needs a passing ## Compliance review (REQ-GOV-033, REQ-PRC-026).
const COMPLIANCE_TRIGGER_EXACT: ReadonlySet<string> = new Set(['docs/decisions.md', 'docs/design-principles.md', TEMPLATE_REL_PATH]);
const GOVERNANCE_OR_BOT_EXACT: ReadonlySet<string> = new Set([
  'docs/design-principles.md',
  'docs/decisions.md',
  'docs/features.json',
  '.github/bot-authors.json',
]);
const RFC_NUMBERED_RE = /^rfcs\/(\d{4})-.+\.md$/;
const RFC_STATUS_DIFF_RE = /^[+-]\s*-\s*Status:/;
const RFC_REQ_ROW_DIFF_RE = /^[+-]\s*\|\s*REQ-[A-Z]+-\d{3,}\s*\|/;
const HUNK_HEADER_RE = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/;
const MECHANICAL_ALLOWED_H2: ReadonlySet<string> = new Set(['motivation', 'alternatives', 'unresolved questions', 'supplements', 'sources']);
const NORMATIVE_SCALAR_KEYS = ['rfc', 'status', 'accepted_date', 'accepted_by', 'created', 'version'] as const;
const NORMATIVE_ARRAY_KEYS = ['target', 'requires', 'supersedes', 'superseded_by'] as const;

export type { ComplianceVerdict, DocVerdict, RfcReviewBlock, RfcReviewExempt, RfcReviewVerdict };
export type PrReviewMode = 'all' | 'doc-only' | 'compliance-only' | 'rfc-only';

export type ComplianceVerdictBlock = ComplianceBlock;
export type PrComplianceReviewFinding = { triggerFiles: string[]; reason: string; action: string };
export type PrComplianceReviewResult = {
  ok: boolean;
  required: boolean;
  exemptBot: boolean;
  triggerFiles: string[];
  verdicts: ComplianceVerdictBlock[];
  rejected: string[];
  findings: PrComplianceReviewFinding[];
};
export type RfcMechanicalDisqualifier = { file: string; reason: string };
export type PrRfcReviewFinding = { triggerFiles: string[]; reason: string; action: string };
export type PrRfcReviewResult = {
  ok: boolean;
  required: boolean;
  exemptBot: boolean;
  exemptMechanical: boolean;
  triggerFiles: string[];
  verdicts: RfcReviewBlock[];
  exemptions: RfcReviewExempt[];
  rejected: string[];
  findings: PrRfcReviewFinding[];
};
export type PrReviewsResult = {
  ok: boolean;
  mode: PrReviewMode;
  doc?: PrDocReviewResult;
  compliance?: PrComplianceReviewResult;
  rfc?: PrRfcReviewResult;
};

export type PrDocReviewInput = {
  changedFiles: readonly string[];
  prBody: string;
  prAuthorLogin?: string;
  botAuthorsPath?: string;
  botAuthorsJson?: string | null;
  governanceOrBotListTouched?: boolean;
  root?: string;
};

export type PrDocReviewFinding = {
  file: string;
  reason: string;
  action: string;
};

export type PrDocReviewResult = {
  ok: boolean;
  checkedFiles: string[];
  exemptFiles: string[];
  verdicts: Map<string, DocVerdict>;
  rejected: string[];
  findings: PrDocReviewFinding[];
};

type BotAuthorEntry = {
  role?: unknown;
  login?: unknown;
  merge_app?: unknown;
};

type ParsedGitRange = {
  base: string;
  head: string;
  dots: '..' | '...';
};

type H2LineMeta = {
  h2: string | null;
  isH2Heading: boolean;
  isFenceBoundary: boolean;
  isFrontmatter: boolean;
};

function sanitizeReportText(text: string): string {
  return text
    .split('\n')
    .map((line) => stripDisallowedCodePoints(line))
    .join('\n');
}

function hasWhitespaceOrControl(text: string): boolean {
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code <= 0x20 || code === 0x7f) return true;
  }
  return /\s/.test(text);
}

function parseGitRange(range: string): ParsedGitRange | null {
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
  if (base === '' || head === '' || base.startsWith('-') || head.startsWith('-') || base.includes('..') || head.includes('..')) {
    return null;
  }
  return { base, head, dots: runLen === 3 ? '...' : '..' };
}

/** True when `relPath` is a governance file or `.github/bot-authors.json` (RFC-0040 REQ-GOV-063(a)). */
function isGovernanceOrBotListPath(relPath: string): boolean {
  const p = toPosix(relPath);
  return GOVERNANCE_OR_BOT_EXACT.has(p) || RFC_NUMBERED_RE.test(p);
}

/** REQ-DLV-011, REQ-HRN-180: `; <near-match message>` when the body lacks the exact `## <name>` section but has a near match, else ''. */
function nearMatchSuffix(prBody: string, name: SectionName): string {
  const parsed = parsePrBody(prBody);
  if (parsed.sections.has(name)) return '';
  if (name === 'RFC review') {
    const lineNum = nearMatchLineNumber(prBody, 'RFC review');
    return lineNum === undefined ? '' : `; found near-match heading at line ${lineNum}; the heading is "## RFC review"`;
  }
  const near = parsed.nearMisses.find((miss) => miss.section === name);
  return near === undefined ? '' : `; ${nearMatchMessage(near)}`;
}

/** Doc-review verdicts per file from a PR body: the shared parser's doc review entries (REQ-HRN-016, REQ-DLV-010). */
export function parseDocReviewVerdicts(prBody: string): Map<string, DocVerdict> {
  return docReviewEntries(prBody);
}

function parseBotAuthorsJson(rawText: string, sourceLabel: string): BotAuthorEntry[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    throw new Error(`invalid JSON in ${sourceLabel}: ${err instanceof Error ? err.message : String(err)}`);
  }
  if (typeof parsed !== 'object' || parsed === null || !Array.isArray((parsed as { bots?: unknown }).bots)) {
    throw new Error(`malformed bot allow-list in ${sourceLabel}: expected a JSON object with a "bots" array`);
  }
  return (parsed as { bots: unknown[] }).bots as BotAuthorEntry[];
}

/** Returns the matching `.github/bot-authors.json` entry for `prAuthorLogin`, or `undefined` (REQ-BLD-055, REQ-GOV-063). */
function findBotAuthor(root: string, prAuthorLogin: string | undefined, botAuthorsPath?: string, botAuthorsJson?: string | null): BotAuthorEntry | undefined {
  if (prAuthorLogin === undefined || prAuthorLogin.trim() === '') return undefined;
  const login = prAuthorLogin.trim().toLowerCase();
  let entries: BotAuthorEntry[];
  if (botAuthorsJson !== undefined) {
    if (botAuthorsJson === null) return undefined;
    entries = parseBotAuthorsJson(botAuthorsJson, `<mergeBase>:${DEFAULT_BOT_AUTHORS}`);
  } else {
    const absPath = botAuthorsPath !== undefined ? path.resolve(botAuthorsPath) : path.join(root, ...DEFAULT_BOT_AUTHORS.split('/'));
    if (!fs.existsSync(absPath)) return undefined;
    entries = parseBotAuthorsJson(fs.readFileSync(absPath, 'utf8'), DEFAULT_BOT_AUTHORS);
  }
  for (const bot of entries) {
    if (typeof bot === 'object' && bot !== null && typeof bot.login === 'string' && bot.login.trim().toLowerCase() === login) return bot;
  }
  return undefined;
}

/** True when `prAuthorLogin` matches a release-tool bot in `.github/bot-authors.json` (REQ-BLD-055, REQ-GOV-063). */
export function isReleaseToolAuthor(root: string, prAuthorLogin: string | undefined, botAuthorsPath?: string, botAuthorsJson?: string | null): boolean {
  const bot = findBotAuthor(root, prAuthorLogin, botAuthorsPath, botAuthorsJson);
  if (bot === undefined) return false;
  const role = typeof bot.role === 'string' ? bot.role.trim().toLowerCase() : '';
  return role !== 'dependabot' && (RELEASE_ROLES.has(role) || bot.merge_app === true);
}

/** True when `relPath` triggers mandatory `compliance-verifier.md` review (REQ-HRN-278, REQ-PRC-026). */
export function isComplianceTriggerPath(relPath: string): boolean {
  const p = toPosix(relPath);
  const base = path.posix.basename(p);
  return base === 'AGENTS.md' || base === 'CLAUDE.md' || COMPLIANCE_TRIGGER_EXACT.has(p) || COMPLIANCE_TRIGGER_PREFIXES.some((pre) => p.startsWith(pre));
}

/** `compliance-verifier.md` verdict blocks under the exact `## Compliance review` section: the shared parser's compliance blocks (REQ-HRN-278, REQ-PRC-026, REQ-DLV-010). */
export function parseComplianceVerdicts(prBody: string): ComplianceVerdictBlock[] {
  return complianceBlocks(prBody);
}

/** Verifies compliance-gated PRs carry a passing `compliance-verifier.md` verdict block and zero failing verdicts (REQ-HRN-278, REQ-PRC-026, REQ-GOV-063). */
export function checkPrComplianceReview(input: PrDocReviewInput): PrComplianceReviewResult {
  const govOrBotTouched = input.governanceOrBotListTouched === true || input.changedFiles.some(isGovernanceOrBotListPath);
  const exemptBot = !govOrBotTouched && findBotAuthor(input.root ?? REPO_ROOT, input.prAuthorLogin, input.botAuthorsPath, input.botAuthorsJson) !== undefined;
  const triggerFiles = [...new Set(input.changedFiles.map(toPosix).filter(isComplianceTriggerPath))].sort();
  const rejected: string[] = [];
  const verdicts = complianceBlocks(input.prBody, rejected);
  if (triggerFiles.length === 0 || exemptBot) return { ok: true, required: false, exemptBot, triggerFiles, verdicts, rejected: [], findings: [] };

  const findings: PrComplianceReviewFinding[] = [];
  const nonPassing = verdicts.filter((v) => v.verdict !== 'pass');
  if (nonPassing.length > 0) {
    findings.push({
      triggerFiles,
      reason: `PR touches compliance-gated path(s) (${triggerFiles.join(', ')}) with non-passing compliance verdict(s): ${nonPassing.map((v) => v.verdict).join(', ')}`,
      action:
        'Resolve blocking findings or questions, re-run agents/prompts/compliance-verifier.md independently, and replace failing verdicts under ## Compliance review with VERDICT: pass.',
    });
  } else if (!verdicts.some((v) => v.verdict === 'pass')) {
    findings.push({
      triggerFiles,
      reason: `PR touches compliance-gated path(s) (${triggerFiles.join(', ')}) without a passing compliance-verifier verdict block in the PR body${nearMatchSuffix(input.prBody, 'Compliance review')}`,
      action:
        'Run agents/prompts/compliance-verifier.md independently, resolve any blocking findings, and record its VERDICT: pass block (TARGET: and AUTHORITIES:) under ## Compliance review.',
    });
  }
  return { ok: findings.length === 0, required: true, exemptBot: false, triggerFiles, verdicts, rejected, findings };
}

const PROGRESS_HISTORY_RE = /^docs\/progress-history\/\d{4}-\d{2}\.md$/;

function isProgressRotationPath(file: string): boolean {
  return file === 'docs/progress.md' || PROGRESS_HISTORY_RE.test(file);
}

/** Verifies every changed non-exempt Markdown file has a passing doc-review verdict in `prBody` (REQ-HRN-016, REQ-GOV-063). */
export function checkPrDocReviews(input: PrDocReviewInput): PrDocReviewResult {
  const root = input.root ?? REPO_ROOT;
  const releaseToolPr = isReleaseToolAuthor(root, input.prAuthorLogin, input.botAuthorsPath, input.botAuthorsJson);
  const rejected: string[] = [];
  const verdicts = docReviewEntries(input.prBody, rejected);
  const nearSuffix = nearMatchSuffix(input.prBody, 'Doc review');

  const allFiles = [...new Set(input.changedFiles.map(toPosix))].sort();
  const mechanicalProgressRotation = releaseToolPr && allFiles.length > 0 && allFiles.every(isProgressRotationPath);
  const mdFiles = allFiles.filter((f) => f.toLowerCase().endsWith('.md'));
  const checkedFiles: string[] = [];
  const exemptFiles: string[] = [];
  const findings: PrDocReviewFinding[] = [];

  for (const file of mdFiles) {
    // Persisted review records stay as their reviewer wrote them (REQ-HRN-185); the template and README stay listed.
    if (isGeneratedMarkdownPath(file) || isPersistedReviewRecordPath(file)) {
      exemptFiles.push(file);
      continue;
    }
    if (file === 'CHANGELOG.md' && releaseToolPr) {
      exemptFiles.push(file);
      continue;
    }
    if (mechanicalProgressRotation && isProgressRotationPath(file)) {
      exemptFiles.push(file);
      continue;
    }
    checkedFiles.push(file);
    const verdict = verdicts.get(file);
    if (verdict === undefined) {
      findings.push({
        file,
        reason: `${file} changed in this pull request without a doc-review verdict in the PR body${nearSuffix}`,
        action: `Run agents/prompts/doc-reviewer.md independently on ${file} and record its verdict (pass or fixed) in the PR body under ## Doc review.`,
      });
    } else if (verdict === 'needs-author') {
      findings.push({
        file,
        reason: `${file} has doc-review verdict "needs-author"`,
        action: `Resolve the doc reviewer's open questions for ${file}, re-run agents/prompts/doc-reviewer.md, and update the PR body with a pass or fixed verdict.`,
      });
    }
  }

  return {
    ok: findings.length === 0,
    checkedFiles,
    exemptFiles,
    verdicts,
    rejected: checkedFiles.length === 0 ? [] : rejected,
    findings,
  };
}

/** Formats PR doc-review check output with actionable D40ff-008 guidance. */
export function formatPrDocReviewReport(result: PrDocReviewResult): string {
  return formatPrReviewsReport({ ok: result.ok, mode: 'doc-only', doc: result });
}

/** True when `relPath` is a numbered RFC (`rfcs/NNNN-*.md`) requiring `## RFC review` (REQ-GOV-025, REQ-HRN-180). */
export function isRfcReviewTriggerPath(relPath: string): boolean {
  return RFC_NUMBERED_RE.test(toPosix(relPath));
}

const REPORT_REMEDIATION =
  'Commit a validated review record under docs/engineering/reviews/rfcs/, record its path in REPORT: under ## RFC review, and rerun npm run check:review and npm run ci:doc-review.';

/** Result of a bounded read from the working tree or a Git commit (RFC-0000 "Hostile-input bounds"). */
type SourceRead = { ok: true; text: string } | { ok: false; absent: boolean; message: string };

/** Where cited reports, the RFC and the template come from: Git commits under --range, the workspace root under --files. */
type GateSources = { root: string; headSha?: string; mergeBase?: string };

const GIT_REGULAR_MODES: ReadonlySet<string> = new Set(['100644', '100755']);
const LS_TREE_LINE_RE = /^(\d{6}) (\S+) ([0-9a-f]{40,64})\s+(-|\d+)\t([\s\S]*)$/;

/**
 * Reads `rel` at commit `ref` only from a regular blob (mode 100644 or 100755) of at most 1,048,576 bytes, sized from
 * the tree entry before the blob is read; Git runs with `shell: false`, without inherited GIT_* variables and with
 * `--end-of-options` before the revision and `--` before the path (REQ-GOV-033). The listing is NUL-separated (`-z`),
 * so a name Git would print quoted (a double quote, a control or non-ASCII character) is matched verbatim after the
 * tab (TC-0000-02 N52).
 */
function readGitBlobBounded(root: string, ref: string, refLabel: string, rel: string): SourceRead {
  const ls = runGit(root, ['ls-tree', '-l', '-z', '--end-of-options', ref, '--', rel]);
  if (ls.status !== 0) return { ok: false, absent: false, message: `${rel} cannot be listed at ${refLabel} (git ls-tree exit ${ls.status})` };
  const line = ls.stdout.split('\u0000').find((entry) => {
    const tab = entry.indexOf('\t');
    return tab !== -1 && entry.slice(tab + 1) === rel;
  });
  if (line === undefined) return { ok: false, absent: true, message: `${rel} is absent from ${refLabel}` };
  const m = LS_TREE_LINE_RE.exec(line);
  if (m === null) return { ok: false, absent: false, message: `${rel} has an unreadable tree entry at ${refLabel}` };
  const [, mode = '', type = '', sha = '', size = '-'] = m;
  if (type !== 'blob' || !GIT_REGULAR_MODES.has(mode)) {
    return {
      ok: false,
      absent: false,
      message: `${rel} has Git mode ${mode} at ${refLabel}, not a regular blob of mode 100644 or 100755; the link target stays unread`,
    };
  }
  const bytes = Number.parseInt(size, 10);
  if (!Number.isFinite(bytes) || bytes > REVIEW_SIZE_BOUND) {
    return { ok: false, absent: false, message: `${rel} holds ${size} bytes at ${refLabel}, over the size bound of ${REVIEW_SIZE_BOUND_TEXT}` };
  }
  const cat = runGit(root, ['cat-file', 'blob', sha]);
  if (cat.status !== 0) return { ok: false, absent: false, message: `${rel} cannot be read at ${refLabel} (git cat-file exit ${cat.status})` };
  return { ok: true, text: cat.stdout };
}

function readWorkingTree(root: string, rel: string): SourceRead {
  const read = readBoundedFile(root, rel);
  if (read.ok) return read;
  return { ok: false, absent: read.reason === 'absent', message: read.reason === 'absent' ? `${rel} is absent from the workspace root` : read.message };
}

/** The cited reports and changed RFCs come from `<head>` under --range and from the workspace root under --files. */
function readAtHead(src: GateSources, rel: string): SourceRead {
  return src.headSha === undefined ? readWorkingTree(src.root, rel) : readGitBlobBounded(src.root, src.headSha, '<head>', rel);
}

/**
 * The governing template: `<mergeBase>` under --range, or `<head>` when `<mergeBase>` holds none; the workspace root
 * under --files alone. A template absent from every allowed source fails closed (REQ-GOV-033).
 */
function loadGoverningTemplate(src: GateSources): { ok: true; sections: TemplateSection[] } | { ok: false; defect: string } {
  let read: SourceRead;
  if (src.headSha === undefined) {
    read = readWorkingTree(src.root, TEMPLATE_REL_PATH);
  } else {
    read =
      src.mergeBase === undefined ? { ok: false, absent: true, message: '' } : readGitBlobBounded(src.root, src.mergeBase, '<mergeBase>', TEMPLATE_REL_PATH);
    if (!read.ok && read.absent) read = readGitBlobBounded(src.root, src.headSha, '<head>', TEMPLATE_REL_PATH);
    if (!read.ok && read.absent) {
      return {
        ok: false,
        defect: `REPORT: the governing template ${TEMPLATE_REL_PATH} is absent from <mergeBase> and <head>, so no cited report can be validated`,
      };
    }
  }
  if (!read.ok) {
    return {
      ok: false,
      defect: read.absent
        ? `REPORT: the governing template ${TEMPLATE_REL_PATH} is absent from the workspace root, so no cited report can be validated`
        : `REPORT: the governing template fails a bound: ${read.message}`,
    };
  }
  const parsed = parseTemplateSections(read.text);
  return parsed.ok ? parsed : { ok: false, defect: `REPORT: the governing template ${TEMPLATE_REL_PATH} is malformed: ${parsed.defect}` };
}

function reportTokenSet(report: string): Set<string> {
  return new Set(
    report
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s !== ''),
  );
}

function sameSet(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
  return a.size === b.size && [...a].every((x) => b.has(x));
}

function formatTally(t: FeedbackTally): string {
  return `${t.total} (${t.resolved} resolved, ${t.unresolved} unresolved)`;
}

/** Keeps the pull request's slug text out of a diagnostic about a cited path (REQ-HRN-071). */
function withoutPathText(message: string, entry: ReportEntry): string {
  return message.split(entry.path).join('the cited report').split(`${entry.rfc}-${entry.slug}`).join(`${entry.rfc}-<slug>`);
}

/** Slug and frontmatter-version defects of one bound RFC file read from `where`; diagnostics name no path or slug text. */
function boundFileDefects(entry: ReportEntry, rfcPath: string, text: string, where: string, label: string): string[] {
  const defects: string[] = [];
  if (rfcPath !== `rfcs/${entry.rfc}-${entry.slug}.md`) {
    defects.push(`${label}: the report slug differs from the slug of a triggered RFC file of its number at ${where}`);
  }
  const fm = rfcFrontmatterVersion(text);
  if (fm.kind === 'none') {
    defects.push(`${label}: a triggered RFC file of its number at ${where} opens without YAML frontmatter, so it holds no valid version to bind the report to`);
  } else if (fm.kind === 'invalid') {
    defects.push(`${label}: the frontmatter of a triggered RFC file of its number at ${where} holds no valid version to bind the report to`);
  } else if (fm.version !== entry.version) {
    defects.push(`${label}: the report version differs from the frontmatter version of a triggered RFC file of its number at ${where}`);
  }
  return defects;
}

/**
 * Binds a cited report to every triggered RFC file of its number that exists at `<head>` (the workspace root under
 * --files): the report slug and version equal each such file's slug and frontmatter `version`, and a bound file without
 * frontmatter or a valid `version` is a defect (REQ-GOV-033, TC-0000-02 N44, N45). When no triggered file of the number
 * exists at `<head>`, every one binds at `<mergeBase>` (P11); under --files, when none exists in the workspace root, the
 * report binds by slug alone to each (P12).
 */
function bindingDefects(src: GateSources, entry: ReportEntry, rfcPaths: readonly string[], label: string): string[] {
  const headWhere = src.headSha === undefined ? 'the workspace root' : '<head>';
  const defects: string[] = [];
  const present: { rfcPath: string; text: string }[] = [];
  for (const rfcPath of [...rfcPaths].sort(compareCodeUnits)) {
    const read = readAtHead(src, rfcPath);
    if (read.ok) present.push({ rfcPath, text: read.text });
    else if (!read.absent) defects.push(`${label}: a triggered RFC file of its number cannot be read at ${headWhere} to bind the report (${read.message})`);
  }
  if (defects.length > 0) return defects;
  if (present.length > 0) return present.flatMap((p) => boundFileDefects(entry, p.rfcPath, p.text, headWhere, label));
  if (src.headSha === undefined) {
    return rfcPaths.every((p) => p === `rfcs/${entry.rfc}-${entry.slug}.md`)
      ? []
      : [`${label}: the report slug differs from the slug of a triggered RFC file of its number`];
  }
  for (const rfcPath of [...rfcPaths].sort(compareCodeUnits)) {
    const read: SourceRead =
      src.mergeBase === undefined ? { ok: false, absent: true, message: '' } : readGitBlobBounded(src.root, src.mergeBase, '<mergeBase>', rfcPath);
    if (read.ok) defects.push(...boundFileDefects(entry, rfcPath, read.text, '<mergeBase>', label));
    else
      defects.push(`${label}: a triggered RFC file of its number cannot be read at <mergeBase> to bind the report (${read.absent ? 'absent' : read.message})`);
  }
  return defects;
}

/**
 * REQ-GOV-033 pull request gate for one passing `## RFC review` block: REPORT: entries (at most 64, forward-slash, once
 * each, one per triggered RFC number), the governing template, and per cited report its bounds, schema, clean passing
 * REV-<NNNN>-01 block with the block's ROUND: and REPORT: set, slug and version binding, then RISKS:/RECOMMENDATIONS:
 * sums. Diagnostics cite the one-based entry index and parsed RFC number, never the path text (REQ-HRN-071).
 */
function reportGateDefects(src: GateSources, triggerFiles: readonly string[], block: RfcReviewBlock): string[] {
  const analysis = analyzeReportEntries(block.report);
  if (analysis.overCap) return analysis.defects;
  const defects = [...analysis.defects];

  const triggered = new Map<string, string[]>();
  for (const f of triggerFiles) {
    const num = RFC_NUMBERED_RE.exec(f)?.[1];
    if (num !== undefined) triggered.set(num, [...(triggered.get(num) ?? []), f]);
  }
  const byRfc = new Map<string, ReportEntry[]>();
  for (const e of analysis.entries) byRfc.set(e.rfc, [...(byRfc.get(e.rfc) ?? []), e]);
  for (const num of [...byRfc.keys()].sort(compareCodeUnits)) {
    const list = byRfc.get(num) ?? [];
    if (list.length > 1)
      defects.push(`REPORT: RFC-${num} is covered by more than one entry (entries ${list.map((e) => e.index).join(', ')}); cite exactly one report per RFC`);
    if (!triggered.has(num)) defects.push(`REPORT: entry ${list[0]?.index ?? 0} (RFC-${num}) cites an RFC this pull request does not change`);
  }
  for (const num of [...triggered.keys()].sort(compareCodeUnits)) {
    if (!byRfc.has(num)) defects.push(`REPORT: omits a report for triggered RFC-${num}`);
  }
  if (analysis.entries.length === 0) return defects;

  const template = loadGoverningTemplate(src);
  if (!template.ok) return [...defects, template.defect];

  const blockSet = reportTokenSet(block.report);
  const sums = { risks: { total: 0, resolved: 0, unresolved: 0 }, recs: { total: 0, resolved: 0, unresolved: 0 } };
  let summable = true;
  for (const e of analysis.entries) {
    const label = `REPORT: entry ${e.index} (RFC-${e.rfc})`;
    const read = readAtHead(src, e.path);
    if (!read.ok) {
      summable = false;
      defects.push(
        read.absent
          ? `${label}: the cited report is absent from ${src.headSha === undefined ? 'the workspace root' : '<head>'}`
          : `${label}: ${withoutPathText(read.message, e)}`,
      );
      continue;
    }
    const schema = validateReviewReportContent(e.path, read.text, template.sections);
    const first = schema[0];
    if (first !== undefined) {
      summable = false;
      defects.push(
        `${label}: the cited report fails the ${TEMPLATE_REL_PATH} schema (${schema.length} defect(s); line ${first.line}: ${withoutPathText(first.message, e)})`,
      );
      continue;
    }
    const vb = parseReportVerdictBlock(read.text);
    if (!vb.ok) {
      summable = false;
      defects.push(`${label}: ${vb.defect}`);
      continue;
    }
    const rb = vb.block;
    if (rb.verdict !== 'pass') {
      summable = false;
      defects.push(`${label}: the cited report's REV-${e.rfc}-01 verdict is ${rb.verdict}; cite only a report whose verdict is pass`);
      continue;
    }
    const bad = rfcReviewBlockDefects(rb);
    if (bad.length > 0) defects.push(`${label}: the cited report's REV-${e.rfc}-01 block is not a clean pass (${bad.join(', ')})`);
    if (rb.round.trim() !== block.round.trim())
      defects.push(`${label}: its ROUND: differs from the ROUND: of the pull request block; cite the reports of the passing round alone`);
    if (!sameSet(reportTokenSet(rb.report), blockSet)) defects.push(`${label}: its REPORT: set differs from the REPORT: set of the pull request block`);
    const rfcPaths = triggered.get(e.rfc);
    if (rfcPaths !== undefined) defects.push(...bindingDefects(src, e, rfcPaths, label));
    const risks = parseFeedbackTally(rb.risks);
    const recs = parseFeedbackTally(rb.recommendations);
    if (risks === undefined || recs === undefined) {
      summable = false;
      continue;
    }
    for (const [sum, t] of [
      [sums.risks, risks],
      [sums.recs, recs],
    ] as const) {
      sum.total += t.total;
      sum.resolved += t.resolved;
      sum.unresolved += t.unresolved;
    }
  }
  if (summable) {
    for (const [field, value, sum] of [
      ['RISKS', block.risks, sums.risks],
      ['RECOMMENDATIONS', block.recommendations, sums.recs],
    ] as const) {
      const tally = parseFeedbackTally(value);
      if (tally === undefined || tally.total !== sum.total || tally.resolved !== sum.resolved || tally.unresolved !== sum.unresolved) {
        defects.push(`${field}: the figures of the pull request block differ from the sums over the cited reports (${formatTally(sum)})`);
      }
    }
  }
  return defects;
}

/** Verifies PRs touching `rfcs/NNNN-*.md` carry a passing `## RFC review` verdict block or valid mechanical exemption (REQ-GOV-025, REQ-GOV-033, REQ-HRN-180, REQ-GOV-063). */
export function checkPrRfcReview(
  input: PrDocReviewInput & {
    deletedRfcFiles?: readonly string[];
    rfcDisqualifiers?: readonly RfcMechanicalDisqualifier[];
    rfcDiffChecked?: boolean;
    rfcHeadSha?: string;
    rfcMergeBase?: string;
  },
): PrRfcReviewResult {
  const triggerFiles = [...new Set([...input.changedFiles, ...(input.deletedRfcFiles ?? [])].map(toPosix).filter(isRfcReviewTriggerPath))].sort();
  const govOrBotTouched =
    input.governanceOrBotListTouched === true ||
    triggerFiles.length > 0 ||
    input.changedFiles.some(isGovernanceOrBotListPath) ||
    (input.deletedRfcFiles ?? []).some(isGovernanceOrBotListPath);
  const exemptBot = !govOrBotTouched && findBotAuthor(input.root ?? REPO_ROOT, input.prAuthorLogin, input.botAuthorsPath, input.botAuthorsJson) !== undefined;
  const rejected: string[] = [];
  const verdicts = rfcReviewBlocks(input.prBody, rejected);
  const exemptions = rfcReviewExempt(input.prBody, rejected);
  if (triggerFiles.length === 0 || exemptBot) {
    return { ok: true, required: false, exemptBot, exemptMechanical: false, triggerFiles, verdicts, exemptions, rejected: [], findings: [] };
  }

  const findings: PrRfcReviewFinding[] = [];
  const nonPassing = verdicts.filter((v) => v.verdict !== 'pass');
  if (verdicts.length > 1) {
    // One verdict block per pull request, checked before any template or report read (REQ-GOV-033, TC-0000-02 N47).
    findings.push({
      triggerFiles,
      reason: `PR touches RFC file(s) (${triggerFiles.join(', ')}) with ${verdicts.length} verdict blocks under ## RFC review (repeated block(s): ${verdicts
        .slice(1)
        .map((_, i) => `verdict block ${i + 2}`)
        .join(', ')}); the section must hold exactly one`,
      action: `Keep exactly one fourteen-field verdict block under ## RFC review, the passing block of the final review round. ${REPORT_REMEDIATION}`,
    });
  } else if (nonPassing.length > 0) {
    findings.push({
      triggerFiles,
      reason: `PR touches RFC file(s) (${triggerFiles.join(', ')}) with non-passing RFC review verdict(s): ${nonPassing.map((v) => v.verdict).join(', ')}`,
      action:
        'Resolve blocking findings or questions, re-run agents/prompts/rfc-reviewer.md independently, and replace failing verdicts under ## RFC review with VERDICT: pass.',
    });
  } else if (verdicts.length > 0) {
    // REPORT: entry defects are named by the gate below with their entry index; a block whose other fields fail keeps
    // REPORT in the field list (REQ-GOV-025, REQ-GOV-033).
    const badFields: string[] = [];
    for (const v of verdicts) {
      badFields.push(...rfcReviewBlockDefects(v));
    }
    if (badFields.some((f) => f !== 'REPORT')) {
      const uniqueFields = [...new Set(badFields)];
      const action = uniqueFields.includes('REPORT')
        ? `Resolve all open findings and fix invalid ## RFC review field values per RFC-0000 "RFC review contract". ${REPORT_REMEDIATION}`
        : 'Resolve all open findings and fix invalid ## RFC review field values per RFC-0000 "RFC review contract", re-run agents/prompts/rfc-reviewer.md independently, and update ## RFC review.';
      findings.push({
        triggerFiles,
        reason: `PR touches RFC file(s) (${triggerFiles.join(', ')}) with invalid or non-passing ## RFC review field(s): ${uniqueFields.join(', ')}`,
        action,
      });
    } else {
      const src: GateSources = { root: input.root ?? REPO_ROOT, headSha: input.rfcHeadSha, mergeBase: input.rfcMergeBase };
      const reportDefects = [...new Set(verdicts.flatMap((v) => reportGateDefects(src, triggerFiles, v)))];
      if (reportDefects.length > 0) {
        findings.push({
          triggerFiles,
          reason: `PR touches RFC file(s) (${triggerFiles.join(', ')}) with invalid ## RFC review ${reportDefects.join('; ')}`,
          action: REPORT_REMEDIATION,
        });
      }
    }
  } else if (exemptions.length > 0) {
    if (input.rfcDiffChecked !== true) {
      findings.push({
        triggerFiles,
        reason: `PR claims EXEMPT: mechanical on RFC file(s) (${triggerFiles.join(', ')}) without git diff verification (--range)`,
        action:
          'Re-run npm run ci:doc-review with --range <base..head> so mechanical exemptions are verified against the git diff, or run agents/prompts/rfc-reviewer.md independently and record VERDICT: pass under ## RFC review.',
      });
    } else {
      const disqualifiers = input.rfcDisqualifiers ?? [];
      if (disqualifiers.length > 0) {
        findings.push({
          triggerFiles,
          reason: `PR claims EXEMPT: mechanical on RFC file(s) with non-mechanical changes: ${disqualifiers.map((d) => `${d.file} (${d.reason})`).join(', ')}`,
          action:
            'Mechanical exemptions apply only to existing RFCs with non-normative edits inside allowed sections (Motivation, Alternatives, Unresolved questions, Supplements, Sources, description/authors). Run agents/prompts/rfc-reviewer.md independently and record VERDICT: pass under ## RFC review.',
        });
      } else {
        return { ok: true, required: true, exemptBot: false, exemptMechanical: true, triggerFiles, verdicts, exemptions, rejected, findings: [] };
      }
    }
  } else {
    findings.push({
      triggerFiles,
      reason: `PR touches RFC file(s) (${triggerFiles.join(', ')}) without a passing rfc-reviewer verdict block in the PR body${nearMatchSuffix(input.prBody, 'RFC review')}`,
      action:
        'Run agents/prompts/rfc-reviewer.md independently and record its VERDICT: pass block under ## RFC review (or EXEMPT: mechanical \u2014 <reason> for purely mechanical edits to an existing RFC).',
    });
  }
  return { ok: findings.length === 0, required: true, exemptBot: false, exemptMechanical: false, triggerFiles, verdicts, exemptions, rejected, findings };
}

/** Runs PR doc-review (`REQ-HRN-016`), compliance-review (`REQ-HRN-278`, `REQ-PRC-026`) and RFC-review (`REQ-GOV-025`, `REQ-HRN-180`, `REQ-GOV-063`) checks per mode. */
export function checkPrReviews(
  input: PrDocReviewInput & {
    mode?: PrReviewMode;
    removedCodexFiles?: string[];
    deletedRfcFiles?: readonly string[];
    rfcDisqualifiers?: readonly RfcMechanicalDisqualifier[];
    rfcDiffChecked?: boolean;
    rfcHeadSha?: string;
    rfcMergeBase?: string;
  },
): PrReviewsResult {
  const mode = input.mode ?? 'all';
  const govOrBotTouched =
    input.governanceOrBotListTouched === true ||
    input.changedFiles.some(isGovernanceOrBotListPath) ||
    (input.deletedRfcFiles ?? []).some(isGovernanceOrBotListPath);
  const shared = { ...input, governanceOrBotListTouched: govOrBotTouched };
  const doc = mode === 'compliance-only' || mode === 'rfc-only' ? undefined : checkPrDocReviews(shared);
  const changedFiles = [...input.changedFiles, ...(input.removedCodexFiles ?? [])];
  const compliance = mode === 'doc-only' || mode === 'rfc-only' ? undefined : checkPrComplianceReview({ ...shared, changedFiles });
  const rfc = mode === 'all' || mode === 'rfc-only' ? checkPrRfcReview(shared) : undefined;
  return {
    ok: (doc?.ok ?? true) && (compliance?.ok ?? true) && (rfc?.ok ?? true),
    mode,
    ...(doc !== undefined ? { doc } : {}),
    ...(compliance !== undefined ? { compliance } : {}),
    ...(rfc !== undefined ? { rfc } : {}),
  };
}

/** Formats combined PR doc-review, compliance-review and RFC-review output with actionable D40ff-008 guidance. */
export function formatPrReviewsReport(result: PrReviewsResult): string {
  const lines = [...(result.doc?.rejected ?? []), ...(result.compliance?.rejected ?? []), ...(result.rfc?.rejected ?? [])];
  if (result.ok) {
    const compLabel = result.compliance?.exemptBot ? 'exempt (bot)' : result.compliance?.required ? 'pass' : 'not required';
    const rfcLabel = result.rfc?.exemptBot
      ? 'exempt (bot)'
      : result.rfc?.exemptMechanical
        ? 'exempt (mechanical)'
        : result.rfc?.required
          ? 'pass'
          : 'not required';
    const compSummary = result.compliance === undefined ? '' : `; compliance: ${compLabel}`;
    const rfcSummary = result.rfc === undefined ? '' : `; rfc-review: ${rfcLabel}`;
    if (result.doc === undefined && result.compliance === undefined) {
      lines.push(`ci:rfc-review: clean (${result.rfc?.triggerFiles.length ?? 0} trigger path(s), ${rfcLabel})`);
    } else if (result.doc === undefined) {
      lines.push(`ci:compliance-review: clean (${result.compliance?.triggerFiles.length ?? 0} trigger path(s), ${compLabel})`);
    } else {
      lines.push(`ci:doc-review: clean (${result.doc.checkedFiles.length} checked, ${result.doc.exemptFiles.length} exempt${compSummary}${rfcSummary})`);
    }
  }
  if (result.doc !== undefined && !result.doc.ok) {
    lines.push(...result.doc.findings.map((f) => `REQ-HRN-016 ${f.file}: ${f.reason}. Action: ${f.action} Retest: npm run ci:doc-review.`));
  }
  if (result.compliance !== undefined && !result.compliance.ok) {
    lines.push(...result.compliance.findings.map((f) => `REQ-HRN-278/REQ-PRC-026 [${f.triggerFiles.join(', ')}]: ${f.reason}. Action: ${f.action}`));
  }
  if (result.rfc !== undefined && !result.rfc.ok) {
    lines.push(
      ...result.rfc.findings.map((f) => `REQ-GOV-025/REQ-GOV-033/REQ-HRN-180/REQ-GOV-063 [${f.triggerFiles.join(', ')}]: ${f.reason}. Action: ${f.action}`),
    );
  }
  return sanitizeReportText(`${lines.join('\n')}\n`);
}

function cleanGitEnv(): NodeJS.ProcessEnv {
  return Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
}

function runGit(root: string, args: readonly string[]): { status: number; stdout: string; stderr: string } {
  const r = spawnSync('git', ['-C', root, ...args], {
    encoding: 'utf8',
    maxBuffer: 1 << 24,
    shell: false,
    env: cleanGitEnv(),
  });
  if (r.error !== undefined) throw new Error(`git ${args[0] ?? ''} failed to start: ${r.error.message}`);
  if (r.status === null) throw new Error(`git ${args[0] ?? ''} terminated by signal`);
  return { status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

function resolveRangeCommits(root: string, parsed: ParsedGitRange): { mergeBase: string; headSha: string } {
  const baseRes = runGit(root, ['rev-parse', '--verify', '--quiet', `${parsed.base}^{commit}`]);
  if (baseRes.status !== 0 || baseRes.stdout.trim() === '') {
    throw new Error(`cannot resolve base revision; ensure history is available (run git fetch --unshallow if shallow)`);
  }
  const headRes = runGit(root, ['rev-parse', '--verify', '--quiet', `${parsed.head}^{commit}`]);
  if (headRes.status !== 0 || headRes.stdout.trim() === '') {
    throw new Error(`cannot resolve head revision; ensure history is available (run git fetch --unshallow if shallow)`);
  }
  const baseSha = baseRes.stdout.trim();
  const headSha = headRes.stdout.trim();
  const mbRes = runGit(root, ['merge-base', baseSha, headSha]);
  if (mbRes.status !== 0 || mbRes.stdout.trim() === '') {
    throw new Error(`cannot resolve merge-base for range (shallow clone or unrelated history); run git fetch --unshallow`);
  }
  return { mergeBase: mbRes.stdout.trim(), headSha };
}

function readBotAuthorsFromRef(root: string, ref: string): string | null {
  const ls = runGit(root, ['ls-tree', ref, '--', DEFAULT_BOT_AUTHORS]);
  if (ls.status !== 0) throw new Error(`git ls-tree failed for ${DEFAULT_BOT_AUTHORS}: ${ls.stderr.trim()}`);
  if (ls.stdout.trim() === '') return null;
  const show = runGit(root, ['show', `${ref}:${DEFAULT_BOT_AUTHORS}`]);
  if (show.status !== 0) throw new Error(`git show failed for ${DEFAULT_BOT_AUTHORS}: ${show.stderr.trim()}`);
  return show.stdout;
}

function gitShowFile(root: string, ref: string, file: string): string {
  const show = runGit(root, ['show', `${ref}:${file}`]);
  if (show.status !== 0) throw new Error(`git show failed for ${file}: ${show.stderr.trim()}`);
  return show.stdout;
}

function arraysEqual(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((item, idx) => item === b[idx]);
}

function diffNormativeFrontmatterKeys(baseFm: ParsedFrontmatter, headFm: ParsedFrontmatter): string[] {
  const changed: string[] = [];
  for (const key of NORMATIVE_SCALAR_KEYS) {
    if (baseFm[key] !== headFm[key]) changed.push(key);
  }
  for (const key of NORMATIVE_ARRAY_KEYS) {
    if (!arraysEqual(baseFm[key], headFm[key])) changed.push(key);
  }
  return changed;
}

/** Builds a 1-indexed fence-aware H2 line map over LF-normalized RFC text (REQ-GOV-063(c)). */
function buildFenceAwareH2Map(normText: string, fmEndLine: number): H2LineMeta[] {
  const lines = normText.split('\n');
  const map: H2LineMeta[] = [{ h2: null, isH2Heading: false, isFenceBoundary: false, isFrontmatter: false }];
  let fence: { ch: string; len: number } | null = null;
  let currentH2: string | null = null;

  for (let i = 0; i < lines.length; i += 1) {
    const lineNum = i + 1;
    if (lineNum <= fmEndLine) {
      map.push({ h2: null, isH2Heading: false, isFenceBoundary: false, isFrontmatter: true });
      continue;
    }
    const line = lines[i] ?? '';
    const fenceMatch = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    let isFenceBoundary = false;
    if (fence === null) {
      if (fenceMatch !== null) {
        const ch = fenceMatch[1][0];
        const info = fenceMatch[2] ?? '';
        if (ch === '~' || !info.includes('`')) {
          fence = { ch, len: fenceMatch[1].length };
          isFenceBoundary = true;
        }
      }
    } else if (fenceMatch !== null && fenceMatch[1][0] === fence.ch && fenceMatch[1].length >= fence.len && /^[ \t]*$/.test(fenceMatch[2] ?? '')) {
      fence = null;
      isFenceBoundary = true;
    }

    let isH2Heading = false;
    if (!isFenceBoundary && fence === null) {
      const h2Match = /^ {0,3}##(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$/.exec(line);
      if (h2Match !== null) {
        currentH2 = (h2Match[1] ?? '').trim().toLowerCase();
        isH2Heading = true;
      } else if (/^ {0,3}#(?:[ \t]|$)/.test(line)) {
        currentH2 = null;
      }
    }

    map.push({ h2: currentH2, isH2Heading, isFenceBoundary, isFrontmatter: false });
  }
  return map;
}

function inspectModifiedRfcDiff(root: string, mergeBase: string, headSha: string, file: string): RfcMechanicalDisqualifier[] {
  const out: RfcMechanicalDisqualifier[] = [];
  const seen = new Set<string>();
  const addDisq = (reason: string): void => {
    if (!seen.has(reason)) {
      seen.add(reason);
      out.push({ file, reason });
    }
  };

  const baseNorm = gitShowFile(root, mergeBase, file).replace(/\r\n/g, '\n');
  const headNorm = gitShowFile(root, headSha, file).replace(/\r\n/g, '\n');
  const baseHasYaml = baseNorm.startsWith('---\n');
  const headHasYaml = headNorm.startsWith('---\n');

  if (baseHasYaml !== headHasYaml) {
    addDisq('frontmatter format switched between legacy header and YAML frontmatter');
    return out;
  }

  let baseFmEndLine = 0;
  let headFmEndLine = 0;
  if (baseHasYaml && headHasYaml) {
    const filenameRfc = RFC_NUMBERED_RE.exec(file)?.[1];
    const baseFm = parseFrontmatter(baseNorm, { file, filenameRfc });
    const headFm = parseFrontmatter(headNorm, { file, filenameRfc });
    if (!baseFm.ok || !headFm.ok) {
      addDisq('invalid or unparseable YAML frontmatter');
      return out;
    }
    baseFmEndLine = baseFm.frontmatter.endLine;
    headFmEndLine = headFm.frontmatter.endLine;
    const changedNorm = diffNormativeFrontmatterKeys(baseFm.frontmatter, headFm.frontmatter);
    if (changedNorm.length > 0) {
      addDisq(`normative frontmatter key(s) changed: ${changedNorm.join(', ')}`);
    }
  }

  const baseMap = buildFenceAwareH2Map(baseNorm, baseFmEndLine);
  const headMap = buildFenceAwareH2Map(headNorm, headFmEndLine);

  const diffRes = runGit(root, [
    'diff',
    '-U0',
    '--no-ext-diff',
    '--no-textconv',
    '--no-renames',
    '--ignore-cr-at-eol',
    '--end-of-options',
    mergeBase,
    headSha,
    '--',
    file,
  ]);
  if (diffRes.status !== 0) {
    throw new Error(`git diff failed for ${file}: ${diffRes.stderr.trim()}`);
  }

  let inHunk = false;
  let oldLine = 0;
  let newLine = 0;
  for (const rawLine of diffRes.stdout.split('\n')) {
    const line = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine;
    if (line.startsWith('@@ ')) {
      const hm = HUNK_HEADER_RE.exec(line);
      if (hm !== null) {
        oldLine = Number.parseInt(hm[1] ?? '0', 10);
        newLine = Number.parseInt(hm[3] ?? '0', 10);
        inHunk = true;
      }
      continue;
    }
    if (!inHunk) continue;
    if (line.startsWith('+++ ') || line.startsWith('--- ') || line.startsWith('\\')) continue;

    if (line.startsWith('-')) {
      if (!baseHasYaml && RFC_STATUS_DIFF_RE.test(line)) addDisq('- Status: header changed');
      if (RFC_REQ_ROW_DIFF_RE.test(line)) addDisq('| REQ-* | requirement row changed');
      const meta = baseMap[oldLine];
      if (meta === undefined) {
        addDisq('diff line out of range in mergeBase copy');
      } else if (!meta.isFrontmatter) {
        if (meta.isH2Heading) addDisq('H2 heading line modified or deleted');
        else if (meta.isFenceBoundary) addDisq('fenced code block boundary modified or deleted');
        else if (meta.h2 === null || !MECHANICAL_ALLOWED_H2.has(meta.h2)) addDisq('edit outside non-normative section allowlist');
      }
      oldLine += 1;
    } else if (line.startsWith('+')) {
      if (!headHasYaml && RFC_STATUS_DIFF_RE.test(line)) addDisq('- Status: header changed');
      if (RFC_REQ_ROW_DIFF_RE.test(line)) addDisq('| REQ-* | requirement row changed');
      const meta = headMap[newLine];
      if (meta === undefined) {
        addDisq('diff line out of range in head copy');
      } else if (!meta.isFrontmatter) {
        if (meta.isH2Heading) addDisq('H2 heading line added or modified');
        else if (meta.isFenceBoundary) addDisq('fenced code block boundary added or modified');
        else if (meta.h2 === null || !MECHANICAL_ALLOWED_H2.has(meta.h2)) addDisq('edit outside non-normative section allowlist');
      }
      newLine += 1;
    } else if (line.startsWith(' ')) {
      oldLine += 1;
      newLine += 1;
    }
  }

  return out;
}

function changedFilesFromGitRange(root: string, range: string) {
  const parsed = parseGitRange(range);
  if (parsed === null) {
    throw new Error('invalid git range passed to changedFilesFromGitRange');
  }
  const { mergeBase, headSha } = resolveRangeCommits(root, parsed);
  const botAuthorsJson = readBotAuthorsFromRef(root, mergeBase);
  if (mergeBase === headSha) {
    return {
      headSha,
      mergeBase,
      changedFiles: [] as string[],
      removedCodexFiles: [] as string[],
      deletedRfcFiles: [] as string[],
      rfcDisqualifiers: [] as RfcMechanicalDisqualifier[],
      governanceOrBotListTouched: false,
      botAuthorsJson,
    };
  }
  // Splitting moves into removal and addition keeps original Codex and RFC paths visible (REQ-PRC-120, REQ-GOV-063).
  const r = runGit(root, [
    'diff',
    '--name-status',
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
  if (r.status !== 0) {
    throw new Error(`git diff failed for range: ${r.stderr.trim()}`);
  }
  const fields = r.stdout.split('\0');
  const changedFiles: string[] = [];
  const removedCodexFiles: string[] = [];
  const deletedRfcFiles: string[] = [];
  const rfcDisqualifiers: RfcMechanicalDisqualifier[] = [];
  let governanceOrBotListTouched = false;
  for (let i = 0; i + 1 < fields.length; i += 2) {
    const status = fields[i];
    const file = fields[i + 1];
    if (isGovernanceOrBotListPath(file)) governanceOrBotListTouched = true;
    if (status === 'A' || status === 'M' || status === 'T') changedFiles.push(file);
    else if (file.startsWith('.codex/')) removedCodexFiles.push(file);
    if (isRfcReviewTriggerPath(file)) {
      if (status === 'A') rfcDisqualifiers.push({ file, reason: 'new RFC added' });
      else if (status === 'D') {
        deletedRfcFiles.push(file);
        rfcDisqualifiers.push({ file, reason: 'RFC deleted' });
      } else if (status === 'T') rfcDisqualifiers.push({ file, reason: 'RFC file type changed' });
      else if (status === 'M') rfcDisqualifiers.push(...inspectModifiedRfcDiff(root, mergeBase, headSha, file));
    }
  }
  return { headSha, mergeBase, changedFiles, removedCodexFiles, deletedRfcFiles, rfcDisqualifiers, governanceOrBotListTouched, botAuthorsJson };
}

const USAGE = `Usage: node tools/md-lint/src/pr-review-check.ts [options]

Verifies PR-body doc-review verdicts (RFC-0005 REQ-HRN-016, D7141-081, RFC-0008
REQ-BLD-055), compliance-verifier verdicts on governance and harness paths
(RFC-0005 REQ-HRN-278, RFC-0015 REQ-PRC-026, D40ff-010), and RFC-review verdicts
on numbered RFCs (RFC-0000 REQ-GOV-025, RFC-0005 REQ-HRN-180, RFC-0040 REQ-GOV-063,
D8326-016, D2ffd-004, D2ffd-005).

Options:
  --root <dir>          Repository root (defaults to this repository).
  --event <file>        GitHub Actions pull_request event JSON (reads PR body
                        and pull_request.user.login, never GITHUB_ACTOR).
  --body-file <file>    File containing the pull request body text.
  --pr-body-file <file> Same as --body-file (together they must name the same file).
  --author <login>      Pull request author login (overrides event JSON).
  --files <a,b,...>     Comma-separated list of changed file paths.
  --file <path>         One changed file path (repeatable).
  --range <base..head>  Read changed files from git diff (required to verify
                        EXEMPT: mechanical on RFCs; reads bot-authors.json from
                        mergeBase; includes Codex removals).
  --bot-authors <file>  Path to bot-authors.json (default: .github/bot-authors.json).
  --doc-only            Run doc-review check (REQ-HRN-016) only.
  --compliance-only     Run compliance-review check (REQ-HRN-278/REQ-PRC-026) only.
  --rfc-only            Run RFC-review check (REQ-GOV-025/REQ-HRN-180/REQ-GOV-063) only.
  --help, -h            Print this text.

Exit codes: 0 clean, 1 missing or non-passing verdicts, 2 usage error, 3 internal error.
`;

type CliOptions = {
  root: string;
  eventPath?: string;
  bodyFile?: string;
  bodyFlag?: string;
  author?: string;
  files: string[];
  range?: string;
  botAuthorsPath?: string;
  mode: PrReviewMode;
};

function parseArgs(args: string[]): CliOptions | { help: true } | { error: string } {
  const opts: CliOptions = { root: REPO_ROOT, files: [], mode: 'all' };
  const needValue = (val: string | undefined): string | undefined => (val === undefined || val === '' ? undefined : val);
  const bodyValues: Record<string, string> = {};
  let docOnly = false;
  let complianceOnly = false;
  let rfcOnly = false;

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--help' || arg === '-h') return { help: true };
    if (arg === '--root') {
      const v = needValue(args[i + 1]);
      if (v === undefined) return { error: '--root requires a directory path' };
      opts.root = path.resolve(v);
      i += 1;
    } else if (arg === '--event') {
      const v = needValue(args[i + 1]);
      if (v === undefined) return { error: '--event requires a file path' };
      opts.eventPath = path.resolve(v);
      i += 1;
    } else if (arg === '--body-file' || arg === '--pr-body-file') {
      const v = needValue(args[i + 1]);
      if (v === undefined) return { error: `${arg} requires a file path` };
      bodyValues[arg.slice(2)] = v;
      i += 1;
    } else if (arg === '--author') {
      const v = needValue(args[i + 1]);
      if (v === undefined) return { error: '--author requires a login' };
      opts.author = v;
      i += 1;
    } else if (arg === '--files') {
      const v = needValue(args[i + 1]);
      if (v === undefined) return { error: '--files requires a comma-separated list' };
      opts.files.push(
        ...v
          .split(',')
          .map((s) => s.trim())
          .filter((s) => s !== ''),
      );
      i += 1;
    } else if (arg === '--file') {
      const v = needValue(args[i + 1]);
      if (v === undefined) return { error: '--file requires a path' };
      opts.files.push(v);
      i += 1;
    } else if (arg === '--range') {
      const v = needValue(args[i + 1]);
      if (v === undefined || parseGitRange(v) === null) {
        return { error: '--range requires a valid <base>..<head> or <base>...<head> range with non-dash endpoints and no whitespace or control characters' };
      }
      opts.range = v;
      i += 1;
    } else if (arg === '--bot-authors') {
      const v = needValue(args[i + 1]);
      if (v === undefined) return { error: '--bot-authors requires a file path' };
      opts.botAuthorsPath = path.resolve(v);
      i += 1;
    } else if (arg === '--doc-only') {
      docOnly = true;
    } else if (arg === '--compliance-only') {
      complianceOnly = true;
    } else if (arg === '--rfc-only') {
      rfcOnly = true;
    } else {
      return { error: `unknown argument: ${arg}` };
    }
  }
  if (Number(docOnly) + Number(complianceOnly) + Number(rfcOnly) > 1) {
    return { error: '--doc-only, --compliance-only, and --rfc-only are mutually exclusive' };
  }
  let bodyFile: string | undefined;
  try {
    bodyFile = bodyFileFromArgs(bodyValues);
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) };
  }
  if (bodyFile !== undefined) {
    opts.bodyFile = path.resolve(bodyFile);
    opts.bodyFlag = bodyValues['body-file'] !== undefined ? '--body-file' : '--pr-body-file';
  }
  opts.mode = docOnly ? 'doc-only' : complianceOnly ? 'compliance-only' : rfcOnly ? 'rfc-only' : 'all';
  return opts;
}

/** P11 redaction for every CLI exit path: the root, HOME and USERPROFILE, home paths and email addresses. */
function redactCli(text: string, root?: string): string {
  return redactDiagnostic(text, [root, root === undefined ? undefined : path.resolve(root), process.env.HOME, process.env.USERPROFILE]);
}

function main(args: string[]): number {
  const parsed = parseArgs(args);
  if ('help' in parsed) {
    process.stdout.write(USAGE);
    return 0;
  }
  if ('error' in parsed) {
    process.stderr.write(redactCli(`${parsed.error}\n\n${USAGE}`));
    return 2;
  }

  if (parsed.eventPath !== undefined && !fs.existsSync(parsed.eventPath)) {
    process.stderr.write(redactCli(`--event file does not exist: ${parsed.eventPath}\n\n${USAGE}`, parsed.root));
    return 2;
  }
  if (parsed.bodyFile !== undefined && !fs.existsSync(parsed.bodyFile)) {
    process.stderr.write(redactCli(`${parsed.bodyFlag ?? '--body-file'} does not exist: ${parsed.bodyFile}\n\n${USAGE}`, parsed.root));
    return 2;
  }
  if (parsed.files.length === 0 && parsed.range === undefined) {
    process.stderr.write(redactCli(`missing changed files: pass --files, --file, or --range\n\n${USAGE}`));
    return 2;
  }

  let prBody = '';
  let prAuthorLogin = parsed.author;

  const eventFile = parsed.eventPath ?? process.env.GITHUB_EVENT_PATH;
  if (eventFile !== undefined && eventFile !== '' && fs.existsSync(eventFile)) {
    const rawEvent = JSON.parse(fs.readFileSync(eventFile, 'utf8')) as {
      pull_request?: { body?: unknown; user?: { login?: unknown } };
    };
    if (typeof rawEvent.pull_request?.body === 'string') {
      prBody = rawEvent.pull_request.body;
    }
    if (prAuthorLogin === undefined && typeof rawEvent.pull_request?.user?.login === 'string') {
      prAuthorLogin = rawEvent.pull_request.user.login;
    }
  }

  if (parsed.bodyFile !== undefined) {
    prBody = fs.readFileSync(parsed.bodyFile, 'utf8');
  }

  const range = parsed.range === undefined ? undefined : changedFilesFromGitRange(parsed.root, parsed.range);
  const useMergeBaseBotAuthors =
    range !== undefined &&
    (parsed.botAuthorsPath === undefined || path.resolve(parsed.botAuthorsPath) === path.resolve(parsed.root, ...DEFAULT_BOT_AUTHORS.split('/')));

  const result = checkPrReviews({
    root: parsed.root,
    changedFiles: [...parsed.files, ...(range?.changedFiles ?? [])],
    removedCodexFiles: range?.removedCodexFiles,
    deletedRfcFiles: range?.deletedRfcFiles,
    rfcDisqualifiers: range?.rfcDisqualifiers,
    rfcDiffChecked: parsed.range !== undefined,
    rfcHeadSha: range?.headSha,
    rfcMergeBase: range?.mergeBase,
    governanceOrBotListTouched: range?.governanceOrBotListTouched,
    prBody,
    prAuthorLogin,
    botAuthorsPath: useMergeBaseBotAuthors ? undefined : parsed.botAuthorsPath,
    botAuthorsJson: useMergeBaseBotAuthors ? range.botAuthorsJson : undefined,
    mode: parsed.mode,
  });
  const report = formatPrReviewsReport(result);
  if (result.ok) {
    process.stdout.write(redactCli(report, parsed.root));
    return 0;
  }
  process.stderr.write(redactCli(report, parsed.root));
  return 1;
}

if (import.meta.main || (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    process.stderr.write(redactCli(sanitizeReportText(`ci:doc-review: internal error: ${err instanceof Error ? err.message : String(err)}\n`)));
    process.exitCode = 3;
  }
}
