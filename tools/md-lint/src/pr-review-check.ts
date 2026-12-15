// PR-body doc-review and compliance-review check: RFC-0005 REQ-HRN-016,
// REQ-HRN-278; RFC-0015 REQ-PRC-026; RFC-0008 REQ-BLD-055; D7141-081, D40ff-010.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isGeneratedMarkdownPath, toPosix } from './generated.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const DEFAULT_BOT_AUTHORS = '.github/bot-authors.json';
const RELEASE_ROLES: ReadonlySet<string> = new Set(['release', 'release-tool', 'release-please']);
const COMPLIANCE_TRIGGER_PREFIXES: readonly string[] = ['rfcs/', 'agents/', '.claude/', '.cursor/', '.agents/', '.codex/'];
const COMPLIANCE_TRIGGER_EXACT: ReadonlySet<string> = new Set(['docs/decisions.md', 'docs/design-principles.md']);

export type DocVerdict = 'pass' | 'fixed' | 'needs-author';
export type ComplianceVerdict = 'pass' | 'fail' | 'needs-author';
export type PrReviewMode = 'all' | 'doc-only' | 'compliance-only';

export type ComplianceVerdictBlock = { verdict: ComplianceVerdict; target: string; authorities: string };
export type PrComplianceReviewFinding = { triggerFiles: string[]; reason: string; action: string };
export type PrComplianceReviewResult = {
  ok: boolean;
  required: boolean;
  exemptBot: boolean;
  triggerFiles: string[];
  verdicts: ComplianceVerdictBlock[];
  findings: PrComplianceReviewFinding[];
};
export type PrReviewsResult = { ok: boolean; mode: PrReviewMode; doc?: PrDocReviewResult; compliance?: PrComplianceReviewResult };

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
  findings: PrDocReviewFinding[];
};

type BotAuthorEntry = {
  role?: unknown;
  login?: unknown;
  merge_app?: unknown;
};

/** Removes HTML comments iteratively so nested or crafted markers cannot bypass stripping. */
function stripHtmlComments(body: string): string {
  let out = body;
  for (;;) {
    const open = out.indexOf('<!--');
    if (open === -1) return out;
    const close = out.indexOf('-->', open + 4);
    if (close === -1) return out.slice(0, open);
    out = `${out.slice(0, open)}${out.slice(close + 3)}`;
  }
}

/** Normalizes a path string taken from a PR body (stripping backticks, quotes, and leading `./`). */
function cleanBodyPath(raw: string): string {
  const trimmed = raw.trim().replace(/^['"`]+|['"`]+$/g, '');
  return toPosix(trimmed);
}

/** Extracts doc-review verdicts per file from a PR body (full verdict blocks and one-line/table rows under ## Doc review). */
export function parseDocReviewVerdicts(prBody: string): Map<string, DocVerdict> {
  const verdicts = new Map<string, DocVerdict>();
  const cleaned = stripHtmlComments(prBody).replace(/\r\n/g, '\n');
  const lines = cleaned.split('\n');

  // Pass 1: one-line and Markdown table entries strictly inside a Doc review heading section.
  const headingRe = /^(#{1,6})\s+(.*)$/;
  const docReviewHeadingRe = /^doc\s+reviews?$/i;
  const listEntryRe = /^\s*(?:[-*+]|\d+[.)])?\s*`?([A-Za-z0-9_./-]+\.md)`?\s*(?:[:—–-]|->|\()\s*(?:VERDICT:\s*)?`?(pass|fixed|needs-author)`?\b/i;
  const tableEntryRe = /^\s*\|\s*`?([A-Za-z0-9_./-]+\.md)`?\s*\|\s*(?:VERDICT:\s*)?`?(pass|fixed|needs-author)`?\s*(?:\||$)/i;

  let docReviewLevel = 0;
  for (const line of lines) {
    const hMatch = headingRe.exec(line.trim());
    if (hMatch !== null) {
      const level = (hMatch[1] ?? '#').length;
      const title = (hMatch[2] ?? '').trim();
      if (docReviewHeadingRe.test(title)) {
        docReviewLevel = level;
      } else if (docReviewLevel > 0 && level <= docReviewLevel) {
        docReviewLevel = 0;
      }
      continue;
    }
    if (docReviewLevel === 0) continue;
    if (/^\s*(?:VERDICT|FILE):/i.test(line)) continue;
    const match = tableEntryRe.exec(line) ?? listEntryRe.exec(line);
    if (match !== null) {
      const mdPath = cleanBodyPath(match[1] ?? '');
      const verdict = (match[2] ?? '').toLowerCase() as DocVerdict;
      verdicts.set(mdPath, verdict);
    }
  }

  // Pass 2: structured doc-reviewer.md blocks (`VERDICT: ...` paired with `FILE: ...` within a block).
  let pendingVerdict: { verdict: DocVerdict; line: number } | undefined;
  let pendingFile: { file: string; line: number } | undefined;

  for (let i = 0; i < lines.length; i += 1) {
    const line = (lines[i] ?? '').trim();
    if (line === '' || line.startsWith('```') || line.startsWith('~~~')) {
      pendingVerdict = undefined;
      pendingFile = undefined;
      continue;
    }

    const vMatch = /^VERDICT:\s*(pass|fixed|needs-author)\b/i.exec(line);
    if (vMatch !== null) {
      const verdict = (vMatch[1] ?? '').toLowerCase() as DocVerdict;
      if (pendingFile !== undefined && i - pendingFile.line <= 6) {
        verdicts.set(pendingFile.file, verdict);
        pendingFile = undefined;
        pendingVerdict = undefined;
      } else {
        pendingVerdict = { verdict, line: i };
      }
      continue;
    }

    const fMatch = /^FILE:\s*(.+)$/i.exec(line);
    if (fMatch !== null) {
      const file = cleanBodyPath(fMatch[1] ?? '');
      if (pendingVerdict !== undefined && i - pendingVerdict.line <= 6) {
        verdicts.set(file, pendingVerdict.verdict);
        pendingVerdict = undefined;
        pendingFile = undefined;
      } else {
        pendingFile = { file, line: i };
      }
    }
  }

  return verdicts;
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

/** Extracts `compliance-verifier.md` verdict blocks inside a `Compliance review` heading section (`REQ-HRN-278`, `REQ-PRC-026`). */
export function parseComplianceVerdicts(prBody: string): ComplianceVerdictBlock[] {
  const results: ComplianceVerdictBlock[] = [];
  const headingRe = /^(#{1,6})\s+(.*)$/;
  const complianceHeadingRe = /^compliance\s+reviews?$/i;
  let sectionLevel = 0;
  let inFence = false;
  let blk: { verdict?: ComplianceVerdict; target?: string; authorities?: string; foreign: boolean } = { foreign: false };
  const flush = (): void => {
    if (!blk.foreign && blk.verdict !== undefined && blk.target !== undefined && blk.authorities !== undefined) {
      results.push({ verdict: blk.verdict, target: blk.target, authorities: blk.authorities });
    }
    blk = { foreign: false };
  };

  for (const raw of stripHtmlComments(prBody).replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trim();
    if (line.startsWith('```') || line.startsWith('~~~')) {
      flush();
      inFence = !inFence;
      continue;
    }
    if (!inFence) {
      const hMatch = headingRe.exec(line);
      if (hMatch !== null) {
        flush();
        const level = (hMatch[1] ?? '#').length;
        const title = (hMatch[2] ?? '').trim();
        if (complianceHeadingRe.test(title)) sectionLevel = level;
        else if (sectionLevel > 0 && level <= sectionLevel) sectionLevel = 0;
        continue;
      }
    }
    if (sectionLevel === 0) continue;
    if (line === '') {
      flush();
      continue;
    }
    const vMatch = /^VERDICT:\s*(pass|fail|needs-author)\s*$/i.exec(line);
    if (vMatch !== null) {
      if (blk.verdict !== undefined) flush();
      blk.verdict = (vMatch[1] ?? '').toLowerCase() as ComplianceVerdict;
      continue;
    }
    if (/^(?:VERDICT|FILE|CHANGE):/i.test(line)) {
      blk.foreign = true;
      continue;
    }
    const tMatch = /^TARGET:\s*(\S.*)$/i.exec(line);
    if (tMatch !== null) blk.target = (tMatch[1] ?? '').trim();
    const aMatch = /^AUTHORITIES:\s*(\S.*)$/i.exec(line);
    if (aMatch !== null) blk.authorities = (aMatch[1] ?? '').trim();
  }
  flush();
  return results;
}

/** Verifies compliance-gated PRs carry a passing `compliance-verifier.md` verdict block and zero failing verdicts (REQ-HRN-278, REQ-PRC-026). */
export function checkPrComplianceReview(input: PrDocReviewInput): PrComplianceReviewResult {
  const exemptBot = findBotAuthor(input.root ?? REPO_ROOT, input.prAuthorLogin, input.botAuthorsPath) !== undefined;
  const triggerFiles = [...new Set(input.changedFiles.map(toPosix).filter(isComplianceTriggerPath))].sort();
  const verdicts = parseComplianceVerdicts(input.prBody);
  if (triggerFiles.length === 0 || exemptBot) return { ok: true, required: false, exemptBot, triggerFiles, verdicts, findings: [] };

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
      reason: `PR touches compliance-gated path(s) (${triggerFiles.join(', ')}) without a passing compliance-verifier verdict block in the PR body`,
      action:
        'Run agents/prompts/compliance-verifier.md independently, resolve any blocking findings, and record its VERDICT: pass block (TARGET: and AUTHORITIES:) under ## Compliance review.',
    });
  }
  return { ok: findings.length === 0, required: true, exemptBot: false, triggerFiles, verdicts, findings };
}

/** Verifies every changed non-exempt Markdown file has a passing doc-review verdict in `prBody` (REQ-HRN-016). */
export function checkPrDocReviews(input: PrDocReviewInput): PrDocReviewResult {
  const root = input.root ?? REPO_ROOT;
  const releaseToolPr = isReleaseToolAuthor(root, input.prAuthorLogin, input.botAuthorsPath);
  const verdicts = parseDocReviewVerdicts(input.prBody);

  const mdFiles = [...new Set(input.changedFiles.map(toPosix).filter((f) => f.toLowerCase().endsWith('.md')))].sort();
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
    checkedFiles.push(file);
    const verdict = verdicts.get(file);
    if (verdict === undefined) {
      findings.push({
        file,
        reason: `${file} changed in this pull request without a doc-review verdict in the PR body`,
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
    findings,
  };
}

/** Formats PR doc-review check output with actionable D40ff-008 guidance. */
export function formatPrDocReviewReport(result: PrDocReviewResult): string {
  if (result.ok) {
    return `ci:doc-review: clean (${result.checkedFiles.length} checked, ${result.exemptFiles.length} exempt)\n`;
  }
  const lines = result.findings.map((f) => `REQ-HRN-016 ${f.file}: ${f.reason}. Action: ${f.action}`);
  return `${lines.join('\n')}\n`;
}

/** Runs PR doc-review (`REQ-HRN-016`) and compliance-review (`REQ-HRN-278`, `REQ-PRC-026`) checks per mode. */
export function checkPrReviews(input: PrDocReviewInput & { mode?: PrReviewMode; removedCodexFiles?: string[] }): PrReviewsResult {
  const mode = input.mode ?? 'all';
  const doc = mode === 'compliance-only' ? undefined : checkPrDocReviews(input);
  const changedFiles = [...input.changedFiles, ...(input.removedCodexFiles ?? [])];
  const compliance = mode === 'doc-only' ? undefined : checkPrComplianceReview({ ...input, changedFiles });
  return {
    ok: (doc?.ok ?? true) && (compliance?.ok ?? true),
    mode,
    ...(doc !== undefined ? { doc } : {}),
    ...(compliance !== undefined ? { compliance } : {}),
  };
}

/** Formats combined PR doc-review and compliance-review output with actionable D40ff-008 guidance. */
export function formatPrReviewsReport(result: PrReviewsResult): string {
  if (result.ok) {
    if (result.doc !== undefined && result.compliance === undefined) return formatPrDocReviewReport(result.doc);
    const compLabel = result.compliance?.exemptBot ? 'exempt (bot)' : result.compliance?.required ? 'pass' : 'not required';
    if (result.doc === undefined) return `ci:compliance-review: clean (${result.compliance?.triggerFiles.length ?? 0} trigger path(s), ${compLabel})\n`;
    return `ci:doc-review: clean (${result.doc.checkedFiles.length} checked, ${result.doc.exemptFiles.length} exempt; compliance: ${compLabel})\n`;
  }
  const lines: string[] = [];
  if (result.doc !== undefined && !result.doc.ok) {
    lines.push(...result.doc.findings.map((f) => `REQ-HRN-016 ${f.file}: ${f.reason}. Action: ${f.action}`));
  }
  if (result.compliance !== undefined && !result.compliance.ok) {
    lines.push(...result.compliance.findings.map((f) => `REQ-HRN-278/REQ-PRC-026 [${f.triggerFiles.join(', ')}]: ${f.reason}. Action: ${f.action}`));
  }
  return `${lines.join('\n')}\n`;
}

function changedFilesFromGitRange(root: string, range: string) {
  // Splitting moves into removal and addition keeps the original Codex path visible (REQ-PRC-120).
  const r = spawnSync('git', ['-C', root, 'diff', '--name-status', '-z', '--no-renames', '--diff-filter=ADMT', range, '--'], {
    encoding: 'utf8',
    maxBuffer: 1 << 24,
  });
  if (r.status !== 0) {
    throw new Error(`git diff failed for range ${range}: ${(r.stderr ?? '').trim()}`);
  }
  const fields = r.stdout.split('\0');
  const changedFiles: string[] = [];
  const removedCodexFiles: string[] = [];
  for (let i = 0; i + 1 < fields.length; i += 2) {
    const status = fields[i];
    const file = fields[i + 1];
    if (status === 'A' || status === 'M') changedFiles.push(file);
    else if (file.startsWith('.codex/')) removedCodexFiles.push(file);
  }
  return { changedFiles, removedCodexFiles };
}

const USAGE = `Usage: node tools/md-lint/src/pr-review-check.ts [options]

Verifies PR-body doc-review verdicts (RFC-0005 REQ-HRN-016, D7141-081, RFC-0008
REQ-BLD-055) and compliance-verifier verdicts on governance and harness paths
(RFC-0005 REQ-HRN-278, RFC-0015 REQ-PRC-026, D40ff-010).

Options:
  --root <dir>          Repository root (defaults to this repository).
  --event <file>        GitHub Actions pull_request event JSON (reads PR body
                        and pull_request.user.login, never GITHUB_ACTOR).
  --body-file <file>    File containing the pull request body text.
  --author <login>      Pull request author login (overrides event JSON).
  --files <a,b,...>     Comma-separated list of changed file paths.
  --file <path>         One changed file path (repeatable).
  --range <base..head>  Read changed files from git diff, including Codex removals for compliance.
  --bot-authors <file>  Path to bot-authors.json (default: .github/bot-authors.json).
  --doc-only            Run doc-review check (REQ-HRN-016) only.
  --compliance-only     Run compliance-review check (REQ-HRN-278/REQ-PRC-026) only.
  --help, -h            Print this text.

Exit codes: 0 clean, 1 missing or non-passing verdicts, 2 usage error, 3 internal error.
`;

type CliOptions = {
  root: string;
  eventPath?: string;
  bodyFile?: string;
  author?: string;
  files: string[];
  range?: string;
  botAuthorsPath?: string;
  mode: PrReviewMode;
};

function parseArgs(args: string[]): CliOptions | { help: true } | { error: string } {
  const opts: CliOptions = { root: REPO_ROOT, files: [], mode: 'all' };
  const needValue = (val: string | undefined): string | undefined => (val === undefined || val === '' ? undefined : val);
  let docOnly = false;
  let complianceOnly = false;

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
    } else if (arg === '--body-file') {
      const v = needValue(args[i + 1]);
      if (v === undefined) return { error: '--body-file requires a file path' };
      opts.bodyFile = path.resolve(v);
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
    } else {
      return { error: `unknown argument: ${arg}` };
    }
  }
  if (docOnly && complianceOnly) return { error: '--doc-only and --compliance-only are mutually exclusive' };
  opts.mode = docOnly ? 'doc-only' : complianceOnly ? 'compliance-only' : 'all';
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
    process.stderr.write(`--body-file does not exist: ${parsed.bodyFile}\n\n${USAGE}`);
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

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    process.stderr.write(`ci:doc-review: internal error: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exitCode = 3;
  }
}
