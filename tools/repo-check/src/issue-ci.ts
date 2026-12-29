// GitHub Actions issue lint and gated comment handlers
// (`npm run ci:issue-lint` and `npm run ci:issue-comment`, RFC-0041 REQ-ISS-012).
//
// Job 1 (--lint): reads $GITHUB_EVENT_PATH via issue-lint.ts, emits strictly
// bounded (<= 16 KiB) single-line printable ASCII JSON (`result_json`) and
// `should_comment` (true strictly for internal profiles) to $GITHUB_OUTPUT
// before exiting non-zero on failure. Zero raw issue text is ever emitted.
//
// Job 2 (--comment): re-validates RESULT_JSON strictly from env, skips external
// authors completely with zero gh calls, renders static rule templates with
// neutralized mentions, and upserts <!-- viewsesh-issue-lint --> comments
// (including fail -> pass status updates).

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lintIssue, loadIssueGovernanceSchemas, parseActionsEventFile } from './issue-lint.ts';
import { redactP11, stripAnsiAndT8 } from './p11.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const MAX_OUTPUT_BYTES = 16_384; // 16 KiB
const COMMENT_MARKER = '<!-- viewsesh-issue-lint -->';
const SLUG_SEG_RE = /^[A-Za-z0-9_.-]+$/;

const USAGE = `Usage: node tools/repo-check/src/issue-ci.ts <--lint | --comment> [options]

Options:
  --lint                 Run Job 1 read-only event linting (reads GITHUB_EVENT_PATH, writes GITHUB_OUTPUT)
  --comment              Run Job 2 gated comment upsert (reads RESULT_JSON and GITHUB_REPOSITORY)
  --event-file <path>    Override GITHUB_EVENT_PATH (for --lint)
  --output-file <path>   Override GITHUB_OUTPUT (for --lint)
  --repo <owner/name>    Override GITHUB_REPOSITORY or GH_REPO (for --comment)
  --root <dir>           Repository root directory
  --help, -h             Print this help text

Exit codes: 0 pass/ok, 1 lint failure, 2 usage/validation error, 3 API/internal error.
`;

interface StaticRuleTemplate {
  summary: string;
  fix: string;
  retest: string;
}

/** Closed static comment template catalog (zero raw issue text, zero @mentions). */
const RULE_TEMPLATES: Readonly<Record<string, StaticRuleTemplate>> = {
  'ISS-UNI-001': {
    summary: 'Title is empty or exceeds the maximum length.',
    fix: 'Provide a clear non-empty issue title within the allowed length.',
    retest: 'npm run check:issue',
  },
  'ISS-UNI-002': {
    summary: 'Problem description is missing or placeholder text.',
    fix: 'Describe the problem with at least 15 non-placeholder characters.',
    retest: 'npm run check:issue',
  },
  'ISS-WEB-001': {
    summary: 'Required web-form section is missing, empty, or "_No response_".',
    fix: 'Fill in every required web-form section using synthetic data.',
    retest: 'npm run check:issue',
  },
  'ISS-BF-001': {
    summary: 'Bug or Feature body lacks required sections.',
    fix: 'Provide "## Problem" (>= 15 chars) plus "## Definition of done" (or the closed Bug reproduction headings).',
    retest: 'npm run check:issue',
  },
  'ISS-CLI-001': {
    summary: 'Disallowed CLI flag used for issue authoring.',
    fix: 'Write the body to a file and pass --body-file <file>.',
    retest: 'npm run check:issue',
  },
  'ISS-META-001': {
    summary: 'Missing or invalid issue type, milestone, or non-null milestone dueOn.',
    fix: 'Set --type (Task, Bug, or Feature) and --milestone (v0.0, v0.1, or v0.2) with zero milestone due dates.',
    retest: 'npm run check:issue',
  },
  'ISS-META-002': {
    summary: 'Issue title violates RFC-0041 grammar, length (<= 100 chars), or shorthand/milestone-echo rules.',
    fix: 'Rewrite the title as "<area>: <summary>" (<= 100 chars) free of shorthand and "(vX.Y)" echoes.',
    retest: 'npm run check:issue',
  },
  'ISS-META-003': {
    summary: 'Disallowed, retired ("rfi"), unmanaged, or non-producer "automated" label.',
    fix: 'Use only approved labels from .github/settings.json or GitHub defaults.',
    retest: 'npm run check:issue',
  },
  'ISS-P11-001': {
    summary: 'Public-safety (P11) violation detected in raw title or body (zero-echo).',
    fix: 'Remove private emails, home paths, secret tokens/PEM headers, unmarked transcripts, or disallowed control/bidi characters.',
    retest: 'npm run check:issue',
  },
  'ISS-SYN-001': {
    summary: 'Unclosed fenced code block or unclosed HTML comment.',
    fix: 'Close every fenced code block and HTML comment cleanly.',
    retest: 'npm run check:issue',
  },
  'ISS-CND-001': {
    summary: 'Line 1 "Condensed: " summary paragraph is missing, placeholder, outside 1-3 sentences, or outside 15-360 characters.',
    fix: 'Start line 1 with "Condensed: " followed by 1-3 concrete sentences (15-360 chars, target <= 280).',
    retest: 'npm run check:issue',
  },
  'ISS-SEC-001': {
    summary: 'Task body violates the closed ordered H2 allow-list, banned heading rules, or ### placement.',
    fix: 'Use only ## Problem, optional ## Scope (the only section permitting ###), ## Specifications and features, and ## Definition of done.',
    retest: 'npm run check:issue',
  },
  'ISS-SEC-002': {
    summary: 'Missing conditional ## Scope / Out of scope bullet, hold blockquote, or permanent anchor in ## Specifications and features.',
    fix: 'Add the required ## Scope bullet, hold banner, or permanent ID anchor (or "None — <reason>").',
    retest: 'npm run check:issue',
  },
  'ISS-SEC-003': {
    summary: '## Definition of done checkbox requirements or checked-item PR/SHA citations failed.',
    fix: 'Include observable "- [ ]" items (>= 5 chars) and cite "#<pr>" or a 7-64 hex SHA on every checked "- [x]" item.',
    retest: 'npm run check:issue',
  },
  'ISS-OPS-001': {
    summary: 'Automated operational alert body violates REF-0041-04 producer fields or due-date rules.',
    fix: 'Align the producer body fields with REF-0041-04.',
    retest: 'npm run check:issue',
  },
  'ISS-DUE-001': {
    summary: 'Line-anchored due date or deadline outside an Accepted D65ce-055 waiver.',
    fix: 'Remove the due date line or add a valid ISS-DUE-001 waiver comment for an approved deadline.',
    retest: 'npm run check:issue',
  },
  'ISS-ANTI-001': {
    summary: 'Disallowed "No due date" / (D65ce-048) or "Filed by mission" footer.',
    fix: 'Remove the compliance disclaimer or mission footer.',
    retest: 'npm run check:issue',
  },
  'ISS-ANTI-003': {
    summary: 'Session-relative shorthand detected (D8326-024).',
    fix: 'Replace session-relative labels with permanent IDs (#<n>, RFC-NNNN, D<sid4>-<nnn>).',
    retest: 'npm run check:issue',
  },
  'ISS-ANTI-004': {
    summary: 'Uncaveated Proposed/Superseded/Rejected RFC or quarantined 357-*.csv artifact citation.',
    fix: 'Add an adjacent status/audit caveat (or required D8326-023 hold blockquote) or cite an Accepted RFC.',
    retest: 'npm run check:issue',
  },
  'ISS-DEP-001': {
    summary: 'Prose dependency line, self-edge, contradictory blocker pair, or missing native hold blocker.',
    fix: 'Remove prose dependency lines and use native gh issue edit --add-blocked-by / --add-blocking / --parent flags.',
    retest: 'npm run check:issue',
  },
  'ISS-UPD-001': {
    summary: 'Chronological session/date update or changelog heading inside the issue body.',
    fix: 'Edit the issue body in place and log routine progress updates in issue comments.',
    retest: 'npm run check:issue',
  },
  'ISS-PRV-001': {
    summary: 'Missing, malformed, or misplaced Agent-Session footer.',
    fix: 'Place "Agent-Session: <full-session-id>" (16-128 safe chars, no "..") on the last non-empty line.',
    retest: 'npm run check:issue',
  },
  'ISS-WAV-001': {
    summary: 'Malformed issue-lint-allow waiver or waiver targeting a non-waivable rule.',
    fix: 'Use valid waiver syntax only for ISS-DUE-001 or ISS-ANTI-004 with a substantive reason (>= 5 chars).',
    retest: 'npm run check:issue',
  },
  'ISS-GRP-001': {
    summary: 'Repository issue dependency graph or governance invariant failed.',
    fix: 'Resolve the reported graph or metadata invariant.',
    retest: 'npm run audit:issues -- --network',
  },
  'ISS-W1': {
    summary: 'Advisory: Condensed paragraph exceeds 280 chars or ends with a Target vX.Y echo.',
    fix: 'Tighten Condensed: to <= 280 characters and omit trailing target echoes.',
    retest: 'npm run check:issue -- --strict',
  },
  'ISS-W2': {
    summary: 'Advisory: Issue body length or Definition of done item count exceeds guidance.',
    fix: 'Tighten prose, add ## Scope, split sub-issues via --parent, or move plan detail to docs/plans/.',
    retest: 'npm run check:issue -- --strict',
  },
  'ISS-W3': {
    summary: 'Advisory: Step-by-step numbered execution list or volatile line-number pins in body.',
    fix: 'Move execution plans to docs/plans/ and cite symbols or heading anchors instead of line numbers.',
    retest: 'npm run check:issue -- --strict',
  },
  'ISS-W4': {
    summary: 'Advisory: Unresolved decision fork in ## Definition of done.',
    fix: 'Resolve open forks in session and state one concrete deliverable.',
    retest: 'npm run check:issue -- --strict',
  },
  'ISS-W5': {
    summary: 'Advisory: Title is 91-100 characters or body contains a prose calendar deadline.',
    fix: 'Shorten the title to <= 90 chars or remove unapproved calendar dates.',
    retest: 'npm run check:issue -- --strict',
  },
};

export interface CiLintFinding {
  ruleId: string;
  severity: 'error' | 'warning';
  line: number | null;
  templateId: string;
}

export interface CiLintResult {
  schemaVersion: 1;
  issueNumber: number;
  status: 'pass' | 'fail';
  authorClass: 'internal' | 'external';
  findings: CiLintFinding[];
  truncatedFindingsCount?: number;
}

export interface GhExecResult {
  status: number | null;
  stdout: string;
  stderr: string;
  error?: Error;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function isValidRepoSlug(repo: string): boolean {
  const parts = repo.split('/');
  return parts.length === 2 && parts.every((seg) => seg.length > 0 && seg !== '.' && seg !== '..' && SLUG_SEG_RE.test(seg));
}

function toSingleLinePrintableAsciiJson(value: unknown): string {
  const raw = JSON.stringify(value);
  let out = '';
  for (let i = 0; i < raw.length; i += 1) {
    const code = raw.charCodeAt(i);
    if (code >= 0x20 && code <= 0x7e) {
      out += raw[i];
    } else {
      out += `\\u${code.toString(16).padStart(4, '0')}`;
    }
  }
  return out;
}

function quoteWinCmdArg(arg: string): string {
  return `"${arg.replace(/(\\*)"/g, '$1$1\\"').replace(/(\\+)$/, '$1$1')}"`;
}

function resolveWinGhPath(): string {
  const pathEntry = Object.entries(process.env).find(([k, v]) => k.toLowerCase() === 'path' && typeof v === 'string' && v.length > 0);
  const pathVal = pathEntry?.[1] ?? '';
  const exts = ['gh.exe', 'gh.com', 'gh.cmd', 'gh.bat'];
  for (const rawDir of pathVal.split(path.delimiter)) {
    const dir = rawDir.trim().replace(/^"+|"+$/g, '');
    if (dir === '') continue;
    for (const ext of exts) {
      const candidate = path.join(dir, ext);
      try {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
      } catch {
        // Skip inaccessible PATH entries during gh binary discovery.
      }
    }
  }
  return 'gh';
}

function defaultExecGh(args: readonly string[], input?: string): GhExecResult {
  const opts = {
    input,
    encoding: 'utf8' as const,
    maxBuffer: 16 * 1024 * 1024,
    timeout: 30_000,
    shell: false,
  };
  if (process.platform === 'win32') {
    const resolved = resolveWinGhPath();
    const lower = resolved.toLowerCase();
    if (lower.endsWith('.cmd') || lower.endsWith('.bat')) {
      const cmdLine = `"${[resolved, ...args].map(quoteWinCmdArg).join(' ')}"`;
      const res = spawnSync(process.env.ComSpec ?? 'cmd.exe', ['/d', '/s', '/c', cmdLine], {
        ...opts,
        windowsVerbatimArguments: true,
      });
      return { status: res.status, stdout: res.stdout ?? '', stderr: res.stderr ?? '', error: res.error };
    }
    const res = spawnSync(resolved, [...args], opts);
    return { status: res.status, stdout: res.stdout ?? '', stderr: res.stderr ?? '', error: res.error };
  }
  const res = spawnSync('gh', [...args], opts);
  return {
    status: res.status,
    stdout: res.stdout ?? '',
    stderr: res.stderr ?? '',
    error: res.error,
  };
}

function neutralizeAtMentions(text: string): string {
  // Replace @handle pings outside backticks with backticked `@handle`.
  const parts = text.split('`');
  for (let i = 0; i < parts.length; i += 2) {
    parts[i] = parts[i].replace(/(^|[\s(])(@[A-Za-z0-9][A-Za-z0-9-]*)/g, '$1`$2`');
  }
  return parts.join('`');
}

function validateCiResultJson(raw: string): { ok: true; value: CiLintResult } | { ok: false; message: string } {
  if (raw.trim() === '') return { ok: false, message: 'RESULT_JSON is empty' };
  if (Buffer.byteLength(raw, 'utf8') > MAX_OUTPUT_BYTES) {
    return { ok: false, message: `RESULT_JSON exceeds ${MAX_OUTPUT_BYTES} bytes` };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    return { ok: false, message: `invalid JSON: ${err instanceof Error ? err.message : String(err)}` };
  }
  if (!isObj(parsed)) return { ok: false, message: 'RESULT_JSON must be a JSON object' };

  const allowedTopKeys = new Set(['schemaVersion', 'issueNumber', 'status', 'authorClass', 'findings', 'truncatedFindingsCount']);
  for (const k of Object.keys(parsed)) {
    if (!allowedTopKeys.has(k)) return { ok: false, message: `unexpected RESULT_JSON key "${k}"` };
  }

  if (parsed.schemaVersion !== 1) return { ok: false, message: 'schemaVersion must be 1' };
  if (typeof parsed.issueNumber !== 'number' || !Number.isInteger(parsed.issueNumber) || parsed.issueNumber <= 0) {
    return { ok: false, message: 'issueNumber must be a positive integer' };
  }
  if (parsed.status !== 'pass' && parsed.status !== 'fail') return { ok: false, message: 'status must be "pass" or "fail"' };
  if (parsed.authorClass !== 'internal' && parsed.authorClass !== 'external') {
    return { ok: false, message: 'authorClass must be "internal" or "external"' };
  }
  if (parsed.truncatedFindingsCount !== undefined) {
    if (typeof parsed.truncatedFindingsCount !== 'number' || !Number.isInteger(parsed.truncatedFindingsCount) || parsed.truncatedFindingsCount < 1) {
      return { ok: false, message: 'truncatedFindingsCount must be a positive integer' };
    }
  }
  if (!Array.isArray(parsed.findings)) return { ok: false, message: 'findings must be an array' };

  const allowedFindingKeys = new Set(['ruleId', 'severity', 'line', 'templateId']);
  const findings: CiLintFinding[] = [];
  for (let i = 0; i < parsed.findings.length; i += 1) {
    const f = parsed.findings[i];
    if (!isObj(f)) return { ok: false, message: `findings[${i}] must be an object` };
    for (const k of Object.keys(f)) {
      if (!allowedFindingKeys.has(k)) return { ok: false, message: `findings[${i}] has unexpected key "${k}"` };
    }
    if (typeof f.ruleId !== 'string' || !Object.hasOwn(RULE_TEMPLATES, f.ruleId)) {
      return { ok: false, message: `findings[${i}].ruleId is not in closed static template catalog` };
    }
    if (typeof f.templateId !== 'string' || f.templateId !== f.ruleId || !Object.hasOwn(RULE_TEMPLATES, f.templateId)) {
      return { ok: false, message: `findings[${i}].templateId must match a known rule template` };
    }
    if (f.severity !== 'error' && f.severity !== 'warning') {
      return { ok: false, message: `findings[${i}].severity must be "error" or "warning"` };
    }
    if (f.line !== null && (typeof f.line !== 'number' || !Number.isInteger(f.line) || f.line < 1)) {
      return { ok: false, message: `findings[${i}].line must be null or a positive integer` };
    }
    findings.push({
      ruleId: f.ruleId,
      severity: f.severity,
      line: f.line,
      templateId: f.templateId,
    });
  }

  const value: CiLintResult =
    parsed.truncatedFindingsCount !== undefined
      ? {
          schemaVersion: 1,
          issueNumber: parsed.issueNumber,
          status: parsed.status,
          authorClass: parsed.authorClass,
          findings,
          truncatedFindingsCount: parsed.truncatedFindingsCount,
        }
      : {
          schemaVersion: 1,
          issueNumber: parsed.issueNumber,
          status: parsed.status,
          authorClass: parsed.authorClass,
          findings,
        };

  return { ok: true, value };
}

function renderStaticComment(result: CiLintResult): string {
  if (result.status === 'pass') {
    return `${COMMENT_MARKER}\nstatus: pass\n\nAll RFC-0041 issue governance checks now pass.\n`;
  }

  const lines: string[] = [COMMENT_MARKER, 'status: fail', '', 'RFC-0041 issue governance check reported findings on this internal issue:', ''];
  for (const f of result.findings) {
    const tpl = RULE_TEMPLATES[f.templateId];
    const loc = f.line !== null ? `, line ${f.line}` : '';
    lines.push(`- **${f.ruleId}** (${f.severity}${loc}): ${tpl.summary} Owner: author. Fix: ${tpl.fix} Retest: \`${tpl.retest}\`.`);
  }
  if (result.truncatedFindingsCount !== undefined && result.truncatedFindingsCount > 0) {
    lines.push('');
    lines.push(
      `Note: ${result.truncatedFindingsCount} additional finding(s) were truncated to keep CI output <= 16 KiB. Run \`npm run check:issue\` locally for the full list.`,
    );
  }
  return neutralizeAtMentions(`${lines.join('\n')}\n`);
}

/** Job 1 handler (`ci:issue-lint`): validates webhook event and emits bounded ASCII JSON to GITHUB_OUTPUT. */
export function runCiLint(opts: {
  eventFile: string;
  outputFile?: string;
  root?: string;
  io?: { stdout?: (s: string) => void; stderr?: (s: string) => void };
}): {
  exitCode: number;
  result?: CiLintResult;
  resultJson?: string;
  shouldComment?: boolean;
} {
  const err = opts.io?.stderr ?? ((s: string) => process.stderr.write(s));
  const root = opts.root ?? REPO_ROOT;

  const evRes = parseActionsEventFile(opts.eventFile, root);
  if (!evRes.ok) {
    err(`ci:issue-lint: ${stripAnsiAndT8(evRes.message)}. Owner: workflow maintainer. Fix: verify GITHUB_EVENT_PATH. Retest: npm run check.\n`);
    return { exitCode: 2 };
  }

  let lintRes: ReturnType<typeof lintIssue>;
  try {
    lintRes = lintIssue(evRes.event.input);
  } catch (e) {
    const safeMsg = redactP11(e instanceof Error ? e.message : String(e)).slice(0, 300);
    err(`ci:issue-lint: internal error (${safeMsg}). Owner: workflow maintainer. Fix: verify tools/repo-check schemas. Retest: npm run check.\n`);
    return { exitCode: 3 };
  }

  for (const notice of lintRes.stderrNotices) {
    err(`${notice}\n`);
  }

  const allFindings: CiLintFinding[] = lintRes.findings.map((f) => ({
    ruleId: f.ruleId,
    severity: f.severity,
    line: f.line,
    templateId: f.ruleId,
  }));

  let result: CiLintResult = {
    schemaVersion: 1,
    issueNumber: evRes.event.issueNumber,
    status: lintRes.status,
    authorClass: lintRes.authorClass,
    findings: allFindings,
  };
  let resultJson = toSingleLinePrintableAsciiJson(result);

  if (Buffer.byteLength(resultJson, 'utf8') > MAX_OUTPUT_BYTES) {
    // Binary search for the largest prefix of findings fitting within MAX_OUTPUT_BYTES.
    let lo = 0;
    let hi = allFindings.length;
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      const truncated = allFindings.length - mid;
      const candidate: CiLintResult = {
        schemaVersion: 1,
        issueNumber: evRes.event.issueNumber,
        status: lintRes.status,
        authorClass: lintRes.authorClass,
        findings: allFindings.slice(0, mid),
        ...(truncated > 0 ? { truncatedFindingsCount: truncated } : {}),
      };
      const candidateJson = toSingleLinePrintableAsciiJson(candidate);
      if (Buffer.byteLength(candidateJson, 'utf8') <= MAX_OUTPUT_BYTES) {
        lo = mid;
      } else {
        hi = mid - 1;
      }
    }
    const truncatedCount = allFindings.length - lo;
    result = {
      schemaVersion: 1,
      issueNumber: evRes.event.issueNumber,
      status: lintRes.status,
      authorClass: lintRes.authorClass,
      findings: allFindings.slice(0, lo),
      truncatedFindingsCount: truncatedCount,
    };
    resultJson = toSingleLinePrintableAsciiJson(result);
    err(
      `ci:issue-lint: warning: result_json exceeded 16 KiB and truncated ${truncatedCount} finding(s). ` +
        'Owner: workflow maintainer. Fix: inspect schema bloat in tools/repo-check/src/issue-ci.ts. Retest: npm run check.\n',
    );
  }

  // Strictly true for internal profiles only (enables fail -> pass comment updates; never writes on external authors).
  const shouldComment = lintRes.authorClass === 'internal';

  if (opts.outputFile !== undefined && opts.outputFile !== '') {
    try {
      fs.appendFileSync(opts.outputFile, `result_json=${resultJson}\nshould_comment=${shouldComment ? 'true' : 'false'}\n`, 'utf8');
    } catch (e) {
      const safeMsg = stripAnsiAndT8(e instanceof Error ? e.message : String(e)).slice(0, 240);
      err(`ci:issue-lint: cannot write GITHUB_OUTPUT (${safeMsg}). Owner: workflow maintainer. Fix: check runner permissions. Retest: npm run check.\n`);
      return { exitCode: 3 };
    }
  }

  return {
    exitCode: lintRes.exitCode,
    result,
    resultJson,
    shouldComment,
  };
}

/** Job 2 handler (`ci:issue-comment`): validates RESULT_JSON and upserts static template comment for internal authors only. */
export function runCiComment(opts: {
  resultJsonRaw: string;
  repo: string;
  root?: string;
  execGh?: (args: readonly string[], input?: string) => GhExecResult;
  io?: { stdout?: (s: string) => void; stderr?: (s: string) => void };
}): { exitCode: number; action: 'skipped' | 'created' | 'updated' | 'noop' | 'error'; commentBody?: string } {
  const err = opts.io?.stderr ?? ((s: string) => process.stderr.write(s));

  if (!isValidRepoSlug(opts.repo)) {
    err(
      `ci:issue-comment: invalid repo slug "${stripAnsiAndT8(opts.repo)}". Owner: workflow maintainer. Fix: pass valid GITHUB_REPOSITORY. Retest: npm run check.\n`,
    );
    return { exitCode: 2, action: 'error' };
  }

  const validated = validateCiResultJson(opts.resultJsonRaw);
  if (!validated.ok) {
    err(
      `ci:issue-comment: invalid RESULT_JSON (${stripAnsiAndT8(validated.message)}). Owner: workflow maintainer. Fix: verify Job 1 result_json output. Retest: npm run check.\n`,
    );
    return { exitCode: 2, action: 'error' };
  }

  const result = validated.value;
  if (result.authorClass !== 'internal') {
    return { exitCode: 0, action: 'skipped' };
  }

  let trustedBots: ReadonlySet<string>;
  try {
    trustedBots = new Set(loadIssueGovernanceSchemas(opts.root ?? REPO_ROOT).ref004105.trustedBots);
  } catch (e) {
    const safeMsg = redactP11(e instanceof Error ? e.message : String(e)).slice(0, 300);
    err(
      `ci:issue-comment: failed to load REF-0041-05 trustedBots (${safeMsg}). Owner: workflow maintainer. Fix: verify tools/repo-check schemas. Retest: npm run check.\n`,
    );
    return { exitCode: 3, action: 'error' };
  }

  const execGh = opts.execGh ?? defaultExecGh;
  const [owner, name] = opts.repo.split('/');
  const listRes = execGh(['api', '--paginate', '--slurp', `repos/${owner}/${name}/issues/${result.issueNumber}/comments`]);
  if (listRes.error !== undefined || listRes.status !== 0) {
    const detail = stripAnsiAndT8(listRes.error !== undefined ? listRes.error.message : listRes.stderr.trim() || `exit ${String(listRes.status ?? 1)}`).slice(
      0,
      240,
    );
    err(
      `ci:issue-comment: failed to list comments (${detail}). Owner: workflow maintainer. Fix: inspect token permissions and retry. Retest: npm run check.\n`,
    );
    return { exitCode: 3, action: 'error' };
  }

  let parsedComments: unknown;
  try {
    parsedComments = JSON.parse(listRes.stdout.trim() || '[]');
  } catch (e) {
    const detail = stripAnsiAndT8(e instanceof Error ? e.message : String(e)).slice(0, 240);
    err(`ci:issue-comment: invalid JSON from comments API (${detail}). Owner: workflow maintainer. Fix: inspect gh api output. Retest: npm run check.\n`);
    return { exitCode: 3, action: 'error' };
  }

  if (!Array.isArray(parsedComments)) {
    err(
      'ci:issue-comment: REQ-HRN-071 unexpected non-array comments API payload; aborting without writes. ' +
        'Owner: workflow maintainer. Fix: inspect gh api --paginate --slurp comments output. Retest: npm run check.\n',
    );
    return { exitCode: 3, action: 'error' };
  }

  const isSlurped = parsedComments.some((entry) => Array.isArray(entry));
  if (isSlurped && !parsedComments.every((page) => Array.isArray(page))) {
    err(
      'ci:issue-comment: REQ-HRN-071 unexpected non-array page in slurped comments API payload; aborting without writes. ' +
        'Owner: workflow maintainer. Fix: inspect gh api --paginate --slurp comments output. Retest: npm run check.\n',
    );
    return { exitCode: 3, action: 'error' };
  }

  const rawList: unknown[] = isSlurped ? parsedComments.flat() : parsedComments;
  let existingId: number | undefined;
  let skippedMalformed = 0;
  for (const item of rawList) {
    if (!isObj(item)) {
      skippedMalformed += 1;
      continue;
    }
    if (existingId !== undefined) continue;
    const authorLogin = isObj(item.user) && typeof item.user.login === 'string' ? item.user.login : '';
    if (
      typeof item.id === 'number' &&
      Number.isInteger(item.id) &&
      item.id > 0 &&
      typeof item.body === 'string' &&
      trustedBots.has(authorLogin) &&
      item.body.includes(COMMENT_MARKER)
    ) {
      existingId = item.id;
    }
  }
  if (skippedMalformed > 0) {
    err(
      `ci:issue-comment: REQ-HRN-071 skipped ${skippedMalformed} malformed non-object comment ${skippedMalformed === 1 ? 'entry' : 'entries'} from comments API. ` +
        'Owner: workflow maintainer. Fix: inspect gh api --paginate --slurp comments output. Retest: npm run check.\n',
    );
  }

  if (result.status === 'pass' && existingId === undefined) {
    return { exitCode: 0, action: 'noop' };
  }

  const commentBody = renderStaticComment(result);
  const payload = JSON.stringify({ body: commentBody });

  if (existingId !== undefined) {
    const patchRes = execGh(['api', '-X', 'PATCH', `repos/${owner}/${name}/issues/comments/${existingId}`, '--input', '-'], payload);
    if (patchRes.error !== undefined || patchRes.status !== 0) {
      const detail = stripAnsiAndT8(
        patchRes.error !== undefined ? patchRes.error.message : patchRes.stderr.trim() || `exit ${String(patchRes.status ?? 1)}`,
      ).slice(0, 240);
      err(
        `ci:issue-comment: failed to update comment (${detail}). Owner: workflow maintainer. Fix: inspect issues:write permissions. Retest: npm run check.\n`,
      );
      return { exitCode: 3, action: 'error' };
    }
    return { exitCode: 0, action: 'updated', commentBody };
  }

  const postRes = execGh(['api', '-X', 'POST', `repos/${owner}/${name}/issues/${result.issueNumber}/comments`, '--input', '-'], payload);
  if (postRes.error !== undefined || postRes.status !== 0) {
    const detail = stripAnsiAndT8(postRes.error !== undefined ? postRes.error.message : postRes.stderr.trim() || `exit ${String(postRes.status ?? 1)}`).slice(
      0,
      240,
    );
    err(`ci:issue-comment: failed to create comment (${detail}). Owner: workflow maintainer. Fix: inspect issues:write permissions. Retest: npm run check.\n`);
    return { exitCode: 3, action: 'error' };
  }
  return { exitCode: 0, action: 'created', commentBody };
}

export function runCli(
  argv: readonly string[],
  deps?: {
    io?: { stdout?: (s: string) => void; stderr?: (s: string) => void };
    env?: NodeJS.ProcessEnv;
    execGh?: (args: readonly string[], input?: string) => GhExecResult;
    root?: string;
  },
): number {
  const out = deps?.io?.stdout ?? ((s: string) => process.stdout.write(s));
  const err = deps?.io?.stderr ?? ((s: string) => process.stderr.write(s));
  const env = deps?.env ?? process.env;

  let mode: 'lint' | 'comment' | undefined;
  let eventFile: string | undefined;
  let outputFile: string | undefined;
  let repo: string | undefined;
  let root = deps?.root ?? REPO_ROOT;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      out(USAGE);
      return 0;
    }
    if (arg === '--lint') {
      mode = 'lint';
    } else if (arg === '--comment') {
      mode = 'comment';
    } else if (arg === '--event-file') {
      const val = argv[++i];
      if (val === undefined || val === '') {
        err(`issue-ci: --event-file requires a path.\n\n${USAGE}`);
        return 2;
      }
      eventFile = val;
    } else if (arg === '--output-file') {
      const val = argv[++i];
      if (val === undefined || val === '') {
        err(`issue-ci: --output-file requires a path.\n\n${USAGE}`);
        return 2;
      }
      outputFile = val;
    } else if (arg === '--repo') {
      const val = argv[++i];
      if (val === undefined || val === '') {
        err(`issue-ci: --repo requires <owner/name>.\n\n${USAGE}`);
        return 2;
      }
      repo = val;
    } else if (arg === '--root') {
      const val = argv[++i];
      if (val === undefined || val === '') {
        err(`issue-ci: --root requires a directory path.\n\n${USAGE}`);
        return 2;
      }
      root = path.resolve(val);
    } else {
      err(`issue-ci: unknown argument "${arg}".\n\n${USAGE}`);
      return 2;
    }
  }

  if (mode === undefined) {
    err(`issue-ci: expected --lint or --comment.\n\n${USAGE}`);
    return 2;
  }

  if (mode === 'lint') {
    const resolvedEvent = eventFile ?? env.GITHUB_EVENT_PATH;
    if (resolvedEvent === undefined || resolvedEvent === '') {
      err(
        'ci:issue-lint: missing GITHUB_EVENT_PATH (or --event-file). Owner: workflow maintainer. Fix: ensure GITHUB_EVENT_PATH is set. Retest: npm run check.\n',
      );
      return 2;
    }
    const resolvedOut = outputFile ?? env.GITHUB_OUTPUT;
    return runCiLint({ eventFile: resolvedEvent, outputFile: resolvedOut, root, io: deps?.io }).exitCode;
  }

  const rawJson = env.RESULT_JSON ?? '';
  const envRepo = env.GITHUB_REPOSITORY !== undefined && env.GITHUB_REPOSITORY !== '' ? env.GITHUB_REPOSITORY : env.GH_REPO;
  const resolvedRepo = repo ?? envRepo ?? '';
  return runCiComment({ resultJsonRaw: rawJson, repo: resolvedRepo, root, execGh: deps?.execGh, io: deps?.io }).exitCode;
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = runCli(process.argv.slice(2));
  } catch (e) {
    const safeMsg = redactP11(e instanceof Error ? e.message : String(e)).slice(0, 300);
    process.stderr.write(
      `issue-ci: internal error (${safeMsg}). Owner: workflow maintainer. Fix: inspect tools/repo-check/src/issue-ci.ts. Retest: npm run check.\n`,
    );
    process.exitCode = 3;
  }
}
