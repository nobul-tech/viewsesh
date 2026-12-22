// PR-body doc-review and compliance-review check: RFC-0005 REQ-HRN-016,
// REQ-HRN-278; RFC-0015 REQ-PRC-026; RFC-0008 REQ-BLD-055; D7141-081, D40ff-010.
// Section headings, near matches, doc review entries, compliance blocks and the
// body-file flags come from the shared PR-body parser (RFC-0016 REQ-DLV-010,
// 011, 012; D65ce-020).

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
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
import { isGeneratedMarkdownPath, toPosix } from './generated.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const DEFAULT_BOT_AUTHORS = '.github/bot-authors.json';
const RELEASE_ROLES: ReadonlySet<string> = new Set(['release', 'release-tool', 'release-please']);
const COMPLIANCE_TRIGGER_PREFIXES: readonly string[] = ['rfcs/', 'agents/', '.claude/', '.cursor/', '.agents/', '.codex/'];
const COMPLIANCE_TRIGGER_EXACT: ReadonlySet<string> = new Set(['docs/decisions.md', 'docs/design-principles.md']);
const RFC_NUMBERED_RE = /^rfcs\/\d{4}-.+\.md$/;
const RFC_STATUS_DIFF_RE = /^[+-]\s*-\s*Status:/;
const RFC_REQ_ROW_DIFF_RE = /^[+-]\s*\|\s*REQ-[A-Z]+-\d{3,}\s*\|/;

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

/** Returns the matching `.github/bot-authors.json` entry for `prAuthorLogin`, or `undefined` (REQ-BLD-055). */
function findBotAuthor(root: string, prAuthorLogin: string | undefined, botAuthorsPath?: string): BotAuthorEntry | undefined {
  if (prAuthorLogin === undefined || prAuthorLogin.trim() === '') return undefined;
  const login = prAuthorLogin.trim().toLowerCase();
  const absPath = botAuthorsPath !== undefined ? path.resolve(botAuthorsPath) : path.join(root, ...DEFAULT_BOT_AUTHORS.split('/'));
  if (!fs.existsSync(absPath)) return undefined;
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(absPath, 'utf8'));
  } catch (err) {
    throw new Error(`invalid JSON in ${absPath}: ${err instanceof Error ? err.message : String(err)}`);
  }
  if (typeof parsed !== 'object' || parsed === null || !Array.isArray((parsed as { bots?: unknown }).bots)) {
    throw new Error(`malformed bot allow-list in ${absPath}: expected a JSON object with a "bots" array`);
  }
  for (const bot of (parsed as { bots: unknown[] }).bots as BotAuthorEntry[]) {
    if (typeof bot === 'object' && bot !== null && typeof bot.login === 'string' && bot.login.trim().toLowerCase() === login) return bot;
  }
  return undefined;
}

/** True when `prAuthorLogin` matches a release-tool bot in `.github/bot-authors.json` (REQ-BLD-055). */
export function isReleaseToolAuthor(root: string, prAuthorLogin: string | undefined, botAuthorsPath?: string): boolean {
  const bot = findBotAuthor(root, prAuthorLogin, botAuthorsPath);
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

/** Verifies compliance-gated PRs carry a passing `compliance-verifier.md` verdict block and zero failing verdicts (REQ-HRN-278, REQ-PRC-026). */
export function checkPrComplianceReview(input: PrDocReviewInput): PrComplianceReviewResult {
  const exemptBot = findBotAuthor(input.root ?? REPO_ROOT, input.prAuthorLogin, input.botAuthorsPath) !== undefined;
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

/** Verifies every changed non-exempt Markdown file has a passing doc-review verdict in `prBody` (REQ-HRN-016). */
export function checkPrDocReviews(input: PrDocReviewInput): PrDocReviewResult {
  const root = input.root ?? REPO_ROOT;
  const releaseToolPr = isReleaseToolAuthor(root, input.prAuthorLogin, input.botAuthorsPath);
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
    if (isGeneratedMarkdownPath(file)) {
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

/** Verifies non-bot PRs touching `rfcs/NNNN-*.md` carry a passing `## RFC review` verdict block or valid mechanical exemption (REQ-GOV-025, REQ-HRN-180). */
export function checkPrRfcReview(
  input: PrDocReviewInput & { deletedRfcFiles?: readonly string[]; rfcDisqualifiers?: readonly RfcMechanicalDisqualifier[]; rfcDiffChecked?: boolean },
): PrRfcReviewResult {
  const exemptBot = findBotAuthor(input.root ?? REPO_ROOT, input.prAuthorLogin, input.botAuthorsPath) !== undefined;
  const triggerFiles = [...new Set([...input.changedFiles, ...(input.deletedRfcFiles ?? [])].map(toPosix).filter(isRfcReviewTriggerPath))].sort();
  const rejected: string[] = [];
  const verdicts = rfcReviewBlocks(input.prBody, rejected);
  const exemptions = rfcReviewExempt(input.prBody, rejected);
  if (triggerFiles.length === 0 || exemptBot) {
    return { ok: true, required: false, exemptBot, exemptMechanical: false, triggerFiles, verdicts, exemptions, rejected: [], findings: [] };
  }

  const findings: PrRfcReviewFinding[] = [];
  const nonPassing = verdicts.filter((v) => v.verdict !== 'pass');
  if (nonPassing.length > 0) {
    findings.push({
      triggerFiles,
      reason: `PR touches RFC file(s) (${triggerFiles.join(', ')}) with non-passing RFC review verdict(s): ${nonPassing.map((v) => v.verdict).join(', ')}`,
      action:
        'Resolve blocking findings or questions, re-run agents/prompts/rfc-reviewer.md independently, and replace failing verdicts under ## RFC review with VERDICT: pass.',
    });
  } else if (verdicts.length > 0) {
    const badFields: string[] = [];
    for (const v of verdicts) {
      badFields.push(...rfcReviewBlockDefects(v));
    }
    if (badFields.length > 0) {
      const uniqueFields = [...new Set(badFields)];
      findings.push({
        triggerFiles,
        reason: `PR touches RFC file(s) (${triggerFiles.join(', ')}) with invalid or non-passing ## RFC review field(s): ${uniqueFields.join(', ')}`,
        action:
          'Resolve all open findings and fix invalid ## RFC review field values per RFC-0000 "RFC review contract", re-run agents/prompts/rfc-reviewer.md independently, and update ## RFC review.',
      });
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
            'Mechanical exemptions apply only to existing RFCs with zero - Status: changes and zero | REQ-* | row edits. Run agents/prompts/rfc-reviewer.md independently and record VERDICT: pass under ## RFC review.',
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

/** Runs PR doc-review (`REQ-HRN-016`), compliance-review (`REQ-HRN-278`, `REQ-PRC-026`) and RFC-review (`REQ-GOV-025`, `REQ-HRN-180`) checks per mode. */
export function checkPrReviews(
  input: PrDocReviewInput & {
    mode?: PrReviewMode;
    removedCodexFiles?: string[];
    deletedRfcFiles?: readonly string[];
    rfcDisqualifiers?: readonly RfcMechanicalDisqualifier[];
    rfcDiffChecked?: boolean;
  },
): PrReviewsResult {
  const mode = input.mode ?? 'all';
  const doc = mode === 'compliance-only' || mode === 'rfc-only' ? undefined : checkPrDocReviews(input);
  const changedFiles = [...input.changedFiles, ...(input.removedCodexFiles ?? [])];
  const compliance = mode === 'doc-only' || mode === 'rfc-only' ? undefined : checkPrComplianceReview({ ...input, changedFiles });
  const rfc = mode === 'all' || mode === 'rfc-only' ? checkPrRfcReview(input) : undefined;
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
    lines.push(...result.doc.findings.map((f) => `REQ-HRN-016 ${f.file}: ${f.reason}. Action: ${f.action}`));
  }
  if (result.compliance !== undefined && !result.compliance.ok) {
    lines.push(...result.compliance.findings.map((f) => `REQ-HRN-278/REQ-PRC-026 [${f.triggerFiles.join(', ')}]: ${f.reason}. Action: ${f.action}`));
  }
  if (result.rfc !== undefined && !result.rfc.ok) {
    lines.push(...result.rfc.findings.map((f) => `REQ-GOV-025/REQ-HRN-180 [${f.triggerFiles.join(', ')}]: ${f.reason}. Action: ${f.action}`));
  }
  return `${lines.join('\n')}\n`;
}

function cleanGitEnv(): NodeJS.ProcessEnv {
  return Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
}

function inspectModifiedRfcDiff(root: string, range: string, file: string): RfcMechanicalDisqualifier[] {
  const r = spawnSync('git', ['-C', root, 'diff', '-U0', '--no-renames', range, '--', file], {
    encoding: 'utf8',
    maxBuffer: 1 << 24,
    env: cleanGitEnv(),
  });
  if (r.status !== 0) {
    throw new Error(`git diff failed for ${file} in range ${range}: ${(r.stderr ?? '').trim()}`);
  }
  let statusChanged = false;
  let reqChanged = false;
  for (const line of r.stdout.split('\n')) {
    if (line.startsWith('+++ ') || line.startsWith('--- ')) continue;
    if (!statusChanged && RFC_STATUS_DIFF_RE.test(line)) statusChanged = true;
    if (!reqChanged && RFC_REQ_ROW_DIFF_RE.test(line)) reqChanged = true;
  }
  const out: RfcMechanicalDisqualifier[] = [];
  if (statusChanged) out.push({ file, reason: '- Status: header changed' });
  if (reqChanged) out.push({ file, reason: '| REQ-* | requirement row changed' });
  return out;
}

function changedFilesFromGitRange(root: string, range: string) {
  // Splitting moves into removal and addition keeps the original Codex path visible (REQ-PRC-120).
  const r = spawnSync('git', ['-C', root, 'diff', '--name-status', '-z', '--no-renames', '--diff-filter=ADMT', range, '--'], {
    encoding: 'utf8',
    maxBuffer: 1 << 24,
    env: cleanGitEnv(),
  });
  if (r.status !== 0) {
    throw new Error(`git diff failed for range ${range}: ${(r.stderr ?? '').trim()}`);
  }
  const fields = r.stdout.split('\0');
  const changedFiles: string[] = [];
  const removedCodexFiles: string[] = [];
  const deletedRfcFiles: string[] = [];
  const rfcDisqualifiers: RfcMechanicalDisqualifier[] = [];
  for (let i = 0; i + 1 < fields.length; i += 2) {
    const status = fields[i];
    const file = fields[i + 1];
    if (status === 'A' || status === 'M' || status === 'T') changedFiles.push(file);
    else if (file.startsWith('.codex/')) removedCodexFiles.push(file);
    if (isRfcReviewTriggerPath(file)) {
      if (status === 'A') rfcDisqualifiers.push({ file, reason: 'new RFC added' });
      else if (status === 'D') {
        deletedRfcFiles.push(file);
        rfcDisqualifiers.push({ file, reason: 'RFC deleted' });
      } else if (status === 'T') rfcDisqualifiers.push({ file, reason: 'RFC file type changed' });
      else if (status === 'M') rfcDisqualifiers.push(...inspectModifiedRfcDiff(root, range, file));
    }
  }
  return { changedFiles, removedCodexFiles, deletedRfcFiles, rfcDisqualifiers };
}

const USAGE = `Usage: node tools/md-lint/src/pr-review-check.ts [options]

Verifies PR-body doc-review verdicts (RFC-0005 REQ-HRN-016, D7141-081, RFC-0008
REQ-BLD-055), compliance-verifier verdicts on governance and harness paths
(RFC-0005 REQ-HRN-278, RFC-0015 REQ-PRC-026, D40ff-010), and RFC-review verdicts
on numbered RFCs (RFC-0000 REQ-GOV-025, RFC-0005 REQ-HRN-180, D8326-016).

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
                        EXEMPT: mechanical on RFCs; includes Codex removals).
  --bot-authors <file>  Path to bot-authors.json (default: .github/bot-authors.json).
  --doc-only            Run doc-review check (REQ-HRN-016) only.
  --compliance-only     Run compliance-review check (REQ-HRN-278/REQ-PRC-026) only.
  --rfc-only            Run RFC-review check (REQ-GOV-025/REQ-HRN-180) only.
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
      if (v === undefined || v.startsWith('-')) return { error: '--range requires a git commit range not starting with "-"' };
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

function main(args: string[]): number {
  const parsed = parseArgs(args);
  if ('help' in parsed) {
    process.stdout.write(USAGE);
    return 0;
  }
  if ('error' in parsed) {
    process.stderr.write(`${parsed.error}\n\n${USAGE}`);
    return 2;
  }

  if (parsed.eventPath !== undefined && !fs.existsSync(parsed.eventPath)) {
    process.stderr.write(`--event file does not exist: ${parsed.eventPath}\n\n${USAGE}`);
    return 2;
  }
  if (parsed.bodyFile !== undefined && !fs.existsSync(parsed.bodyFile)) {
    process.stderr.write(`${parsed.bodyFlag ?? '--body-file'} does not exist: ${parsed.bodyFile}\n\n${USAGE}`);
    return 2;
  }
  if (parsed.files.length === 0 && parsed.range === undefined) {
    process.stderr.write(`missing changed files: pass --files, --file, or --range\n\n${USAGE}`);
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

  const result = checkPrReviews({
    root: parsed.root,
    changedFiles: [...parsed.files, ...(range?.changedFiles ?? [])],
    removedCodexFiles: range?.removedCodexFiles,
    deletedRfcFiles: range?.deletedRfcFiles,
    rfcDisqualifiers: range?.rfcDisqualifiers,
    rfcDiffChecked: parsed.range !== undefined,
    prBody,
    prAuthorLogin,
    botAuthorsPath: parsed.botAuthorsPath,
    mode: parsed.mode,
  });
  const report = formatPrReviewsReport(result);
  if (result.ok) {
    process.stdout.write(report);
    return 0;
  }
  process.stderr.write(report);
  return 1;
}

if (import.meta.main) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    process.stderr.write(`ci:doc-review: internal error: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exitCode = 3;
  }
}
