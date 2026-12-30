// Core issue-preflight evaluator, bounded child issue-lint runner, wire
// formatter, and Claude Code / Cursor / Antigravity adapter dispatcher
// (RFC-0042 REQ-HOK-600 to REQ-HOK-609; D40ff-008, D65ce-021, D2ffd-006).

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { redactP11 } from '../../../repo-check/src/p11.ts';
import { findRepoRoot } from '../agy-hook.ts';
import { readValidatedBodyFile } from './body-file.ts';
import { validateCreateFlags, validateEditFlags } from './flags.ts';
import { appendComplianceLog, type IssuePreflightLogRecord } from './log.ts';
import { parseGhIssueShellCommand } from './parse.ts';
import {
  type IssuePreflightHarness,
  type IssuePreflightOperation,
  type IssuePreflightSurface,
  MAX_COMBINED_OUTPUT_BYTES,
  MAX_CURSOR_USER_MESSAGE_BYTES,
  MAX_WIRE_PAYLOAD_BYTES,
  staticFailOpenWire,
  stripDisallowedStep1Chars,
  validatePreEmission,
  type WireResponse,
} from './pre-emission.ts';

export const MAX_STDIN_BYTES = 1_048_576; // 1 MiB
export const DEFAULT_LINT_TIMEOUT_MS = 10_000; // 10 s

export interface IssuePreflightInput {
  harness: IssuePreflightHarness;
  surface: IssuePreflightSurface;
  toolKind: 'shell' | 'mcp';
  command?: string;
  mcpServer?: string;
  mcpTool?: string;
  cwd: string;
  env: Readonly<Record<string, string | undefined>>;
}

export interface IssuePreflightDecision {
  decision: 'allow' | 'deny' | 'warn-allow';
  operation?: IssuePreflightOperation;
  repoScope?: 'viewsesh' | 'ambiguous';
  ruleIds: string[];
  reason?: string;
  /** Semantic core/linter exit code (0 allow, 1 lint fail, 2 flag/usage/policy fail, 3 internal/timeout warn-allow). */
  exitCode: number;
  redactedBodyFile?: string;
  totalFindings?: number;
  shortSummary?: string;
  warnings?: string[];
}

export interface IssuePreflightOptions {
  lintTimeoutMs?: number;
  lintScriptPath?: string;
  hookRepoRoot?: string;
  now?: Date;
  skipLog?: boolean;
  aliasConflict?: boolean;
  /** Test-only hook to inject a corrupted raw wire payload before REQ-HOK-608 validation. */
  overrideWireForTest?: WireResponse;
}

interface ChildLintFinding {
  ruleId?: unknown;
  severity?: unknown;
  line?: unknown;
  found?: unknown;
  fix?: unknown;
  retest?: unknown;
}

interface ChildLintJson {
  schemaVersion?: unknown;
  status?: unknown;
  findings?: unknown;
}

const DEFAULT_LINT_SCRIPT = path.resolve(import.meta.dirname, '..', '..', '..', 'repo-check', 'src', 'issue-lint.ts');
const MAX_DISPLAY_FINDINGS = 10;

const SHORTHAND_REDACT_PATTERNS: readonly RegExp[] = [
  /\bM[0-9a-f]{4}-\d{3}\b/g,
  /\bmission\s+[0-9a-f]{4}-\d+\b/gi,
  /\bRFI\s+[0-9a-f]{4}-\d+\b/gi,
  /\bSession\s+[0-9a-f]{4}\b/gi,
  /\bnote\s+[0-9a-f]{4}-\d+\b/gi,
  /\bWave\s+[A-Za-z0-9]+\b/g,
];

const URL_EXTRACT_RE = /https?:\/\/[^\s"'<>]+/gi;
const WIN_DRIVE_PATH_RE = /(?<![A-Za-z0-9])[A-Za-z]:[\\/][^\s"'<>|]+/g;
const WIN_UNC_PATH_RE = /(^|[\s"'([=])(?:\\\\|\/\/)[?.A-Za-z0-9_-]+[\\/][^\s"'<>|]+/g;
const POSIX_KNOWN_ROOT_RE =
  /(^|[\s"'([=])\/(?:tmp|var|etc|opt|usr|bin|sbin|private|Volumes|System|Library|proc|sys|dev|run|mnt|root|home|Users|cygdrive|nix|srv|boot|lib)(?:\/[^\s"'<>|]*)?/gi;
const POSIX_MULTI_SEG_ABS_RE = /(^|[\s"'([=])\/[A-Za-z0-9._-]+\/[A-Za-z0-9._/-]+/g;

function isRecord(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function asString(v: unknown): string {
  return typeof v === 'string' ? v : '';
}

function parseLintScriptEnv(raw: string | undefined): { value?: string; warning?: string } {
  if (raw === undefined) return {};
  const trimmed = raw.trim();
  if (trimmed !== '') return { value: trimmed };
  return {
    warning:
      'issue-preflight warning (REQ-HRN-071): VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT is blank or whitespace-only and was ignored; falling back to default issue-lint.ts. ' +
      'Owner: hook maintainer. Fix: set VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT to a valid script path or unset it. Retest: npm run check.',
  };
}

function parsePositiveIntEnv(raw: string | undefined): { value?: number; warning?: string } {
  if (raw === undefined) return {};
  const trimmed = raw.trim();
  if (/^[1-9]\d*$/.test(trimmed)) {
    const n = Number(trimmed);
    if (Number.isSafeInteger(n) && n > 0) return { value: n };
  }
  return {
    warning:
      `issue-preflight warning (REQ-HRN-071): VIEWSESH_ISSUE_PREFLIGHT_TIMEOUT_MS has an invalid value and was ignored; falling back to default ${DEFAULT_LINT_TIMEOUT_MS} ms timeout. ` +
      'Owner: hook maintainer. Fix: set VIEWSESH_ISSUE_PREFLIGHT_TIMEOUT_MS to a positive integer in milliseconds or unset it. Retest: npm run check.',
  };
}

/**
 * Sanitizes untrusted diagnostic strings from child processes so they satisfy
 * REQ-HOK-608 steps 1, 4, and 5 (zero CR/C0/C1/bidi/surrogates, zero P11 leaks,
 * zero D8326-024 shorthand, zero non-repo absolute paths).
 */
function sanitizeDiagnosticText(text: string): string {
  let out = stripDisallowedStep1Chars(redactP11(text));

  // Protect legitimate https:// URLs while redacting any raw non-repo filesystem paths.
  const urls: string[] = [];
  out = out.replace(URL_EXTRACT_RE, (u) => {
    const idx = urls.length;
    urls.push(u);
    return `__URL_SLOT_${idx}__`;
  });

  out = out.replace(WIN_DRIVE_PATH_RE, '<body-file>');
  out = out.replace(WIN_UNC_PATH_RE, '$1<body-file>');
  out = out.replace(POSIX_KNOWN_ROOT_RE, '$1<body-file>');
  out = out.replace(POSIX_MULTI_SEG_ABS_RE, '$1<body-file>');

  for (let i = 0; i < urls.length; i += 1) {
    out = out.replace(`__URL_SLOT_${i}__`, urls[i]);
  }

  for (const re of SHORTHAND_REDACT_PATTERNS) {
    out = out.replace(re, '<redacted-id>');
  }

  return out;
}

function safeSliceIndex(text: string, idx: number): number {
  if (idx <= 0) return 0;
  if (idx >= text.length) return text.length;
  const code = text.charCodeAt(idx - 1);
  // Avoid splitting a UTF-16 surrogate pair.
  if (code >= 0xd800 && code <= 0xdbff) return idx - 1;
  return idx;
}

function fitUtf8Bytes(text: string, maxBytes: number, suffix = '...'): string {
  if (Buffer.byteLength(text, 'utf8') <= maxBytes) return text;
  const effectiveSuffix = Buffer.byteLength(suffix, 'utf8') <= maxBytes ? suffix : '';
  let lo = 0;
  let hi = text.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    const cut = safeSliceIndex(text, mid);
    const candidate = text.slice(0, cut) + effectiveSuffix;
    if (Buffer.byteLength(candidate, 'utf8') <= maxBytes) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  return text.slice(0, safeSliceIndex(text, lo)) + effectiveSuffix;
}

function fitSerializedWire(
  text: string,
  buildSerialized: (candidate: string) => string,
  maxBytes: number,
  suffix = '... (truncated; run npm run check:issue)',
): string {
  const sanitized = sanitizeDiagnosticText(text);
  if (Buffer.byteLength(buildSerialized(sanitized), 'utf8') <= maxBytes) return sanitized;

  const chosenSuffix = Buffer.byteLength(buildSerialized(suffix), 'utf8') <= maxBytes ? suffix : '...';
  let lo = 0;
  let hi = sanitized.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    const cut = safeSliceIndex(sanitized, mid);
    const candidate = sanitized.slice(0, cut) + chosenSuffix;
    if (Buffer.byteLength(buildSerialized(candidate), 'utf8') <= maxBytes) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  return sanitized.slice(0, safeSliceIndex(sanitized, lo)) + chosenSuffix;
}

function buildChildEnv(env: Readonly<Record<string, string | undefined>>): NodeJS.ProcessEnv {
  const out: NodeJS.ProcessEnv = {};
  for (const [k, v] of Object.entries(env)) {
    if (v === undefined) continue;
    if (/^GIT_/i.test(k)) continue;
    const upper = k.toUpperCase();
    if (upper === 'GH_TOKEN' || upper === 'GITHUB_TOKEN') continue;
    out[k] = v;
  }
  return out;
}

function makeFailOpenDecision(operation: 'create' | 'edit', errorClass: string): IssuePreflightDecision {
  return {
    decision: 'warn-allow',
    operation,
    repoScope: 'viewsesh',
    ruleIds: ['REQ-HOK-604'],
    exitCode: 3,
    reason:
      `issue-preflight (REQ-HOK-604): child issue-lint ${errorClass}; failing open while .github/workflows/issues.yml remains active. ` +
      'Owner: hook maintainer. Fix: inspect tools/repo-check/src/issue-lint.ts and issue-preflight logs. Retest: npm run check.',
  };
}

function formatLintFindingsDenial(
  findings: readonly ChildLintFinding[],
  operation: 'create' | 'edit',
  redactedBodyFile: string | undefined,
): IssuePreflightDecision {
  const errors = findings.filter((f) => f.severity === 'error');
  const active = errors.length > 0 ? errors : findings;
  const totalFindings = active.length;

  const ruleIds: string[] = [];
  for (const f of active) {
    if (typeof f.ruleId === 'string' && f.ruleId.trim() !== '' && !ruleIds.includes(f.ruleId.trim())) {
      ruleIds.push(f.ruleId.trim());
    }
  }

  const shown = active.slice(0, MAX_DISPLAY_FINDINGS);
  const remaining = totalFindings - shown.length;
  const lines: string[] = [];
  for (const f of shown) {
    const rid = typeof f.ruleId === 'string' ? sanitizeDiagnosticText(f.ruleId) : 'ISS-LINT';
    const linePart = typeof f.line === 'number' && Number.isInteger(f.line) ? ` L${f.line}` : '';
    const foundRaw = typeof f.found === 'string' ? sanitizeDiagnosticText(f.found).replace(/\s+/g, ' ').trim() : 'schema violation';
    const fixRaw = typeof f.fix === 'string' ? sanitizeDiagnosticText(f.fix).replace(/\s+/g, ' ').trim() : '';
    const foundShort = fitUtf8Bytes(foundRaw, 180);
    const fixShort = fixRaw !== '' ? ` | ${fitUtf8Bytes(fixRaw, 140)}` : '';
    lines.push(`- ${rid}${linePart}: ${foundShort}${fixShort}`);
  }

  const fileRetest = redactedBodyFile !== undefined ? ` -- --body-file ${redactedBodyFile}` : '';
  const overflowNote = remaining > 0 ? `(+${remaining} more; run npm run check:issue${fileRetest})` : '';
  const bodyFileRepair = redactedBodyFile !== undefined ? ` and recheck --body-file ${redactedBodyFile}` : '';
  const footerParts = [
    overflowNote,
    `Owner: author. Fix: resolve the reported issue-lint findings${bodyFileRepair}. Retest: npm run check:issue${fileRetest}.`,
  ].filter((p) => p !== '');

  const reason = `issue-preflight blocked gh issue ${operation} (${totalFindings} finding${totalFindings === 1 ? '' : 's'}):\n${lines.join('\n')}\n${footerParts.join(' ')}`;

  const topRules = ruleIds.slice(0, 3).join(', ') || 'REQ-HOK-604';
  const shortSummary = fitUtf8Bytes(
    `issue-preflight blocked gh issue ${operation} (${totalFindings} finding${totalFindings === 1 ? '' : 's'}: ${topRules}). Run npm run check:issue.`,
    MAX_CURSOR_USER_MESSAGE_BYTES,
  );

  return {
    decision: 'deny',
    operation,
    repoScope: 'viewsesh',
    ruleIds: ruleIds.length > 0 ? ruleIds : ['REQ-HOK-604'],
    reason,
    exitCode: 1,
    redactedBodyFile,
    totalFindings,
    shortSummary,
  };
}

function invokeChildIssueLint(
  operation: 'create' | 'edit',
  lintArgs: readonly string[],
  stdinText: string | undefined,
  redactedBodyFile: string | undefined,
  env: Readonly<Record<string, string | undefined>>,
  opts?: IssuePreflightOptions,
): IssuePreflightDecision {
  const scriptParsed = opts?.lintScriptPath === undefined ? parseLintScriptEnv(env.VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT) : { value: opts.lintScriptPath };
  const lintScript = scriptParsed.value ?? DEFAULT_LINT_SCRIPT;
  const timeoutParsed = opts?.lintTimeoutMs === undefined ? parsePositiveIntEnv(env.VIEWSESH_ISSUE_PREFLIGHT_TIMEOUT_MS) : { value: opts.lintTimeoutMs };
  const timeoutMs = timeoutParsed.value ?? DEFAULT_LINT_TIMEOUT_MS;
  const envWarnings: string[] = [];
  if (scriptParsed.warning !== undefined) envWarnings.push(scriptParsed.warning);
  if (timeoutParsed.warning !== undefined) envWarnings.push(timeoutParsed.warning);
  const withWarnings = (dec: IssuePreflightDecision): IssuePreflightDecision =>
    envWarnings.length === 0 ? dec : { ...dec, warnings: [...(dec.warnings ?? []), ...envWarnings] };

  if (!fs.existsSync(lintScript)) {
    return withWarnings(makeFailOpenDecision(operation, 'failed to load (lint script not found)'));
  }

  const res = spawnSync(process.execPath, [lintScript, ...lintArgs], {
    env: buildChildEnv(env),
    ...(stdinText !== undefined ? { input: stdinText } : {}),
    encoding: 'utf8',
    timeout: timeoutMs,
    killSignal: 'SIGKILL',
    maxBuffer: 4 * 1024 * 1024,
  });

  const errCode = (res.error as NodeJS.ErrnoException | undefined)?.code;
  if (errCode === 'ETIMEDOUT' || res.signal === 'SIGTERM' || res.signal === 'SIGKILL') {
    return withWarnings(makeFailOpenDecision(operation, `timed out after ${timeoutMs} ms`));
  }
  if (res.error !== undefined || res.signal !== null) {
    return withWarnings(makeFailOpenDecision(operation, 'crashed during execution'));
  }

  if (res.status === 0) {
    return withWarnings({
      decision: 'allow',
      operation,
      repoScope: 'viewsesh',
      ruleIds: [],
      exitCode: 0,
      redactedBodyFile,
    });
  }

  if (res.status === 1) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(res.stdout);
    } catch {
      return withWarnings(makeFailOpenDecision(operation, 'crashed with non-JSON exit 1 output'));
    }
    if (!isRecord(parsed) || !Array.isArray((parsed as ChildLintJson).findings)) {
      return withWarnings(makeFailOpenDecision(operation, 'crashed with malformed exit 1 JSON'));
    }
    const findings = (parsed as { findings: ChildLintFinding[] }).findings;
    return withWarnings(formatLintFindingsDenial(findings, operation, redactedBodyFile));
  }

  if (res.status === 2) {
    const cleanErr = fitUtf8Bytes(sanitizeDiagnosticText(res.stderr).replace(/\s+/g, ' ').trim(), 300);
    const detail = cleanErr !== '' ? `: ${cleanErr}` : '';
    const fileRef = redactedBodyFile ?? '<body-file>';
    return withWarnings({
      decision: 'deny',
      operation,
      repoScope: 'viewsesh',
      ruleIds: ['REQ-HOK-604'],
      exitCode: 2,
      redactedBodyFile,
      reason:
        `issue-preflight (REQ-HOK-604): issue-lint rejected CLI usage${detail}. ` +
        `Owner: author. Fix: check gh issue flags and --body-file ${fileRef}. Retest: npm run check:issue.`,
    });
  }

  const label = res.status === 3 ? 'exited with internal error (exit 3)' : `crashed (exit ${String(res.status)})`;
  return withWarnings(makeFailOpenDecision(operation, label));
}

function logDecisionIfNeeded(
  input: IssuePreflightInput,
  decision: IssuePreflightDecision,
  validationOutcome: 'pass' | 'withheld',
  durationMs: number,
  opts?: IssuePreflightOptions,
): ReturnType<typeof appendComplianceLog> | null {
  if (opts?.skipLog === true) return null;
  if (decision.operation === undefined || decision.repoScope === undefined) return null;

  const ruleIds = [...decision.ruleIds];
  if (opts?.aliasConflict === true && !ruleIds.includes('HOK-605-ALIAS-CONFLICT')) {
    ruleIds.push('HOK-605-ALIAS-CONFLICT');
  }

  const now = opts?.now ?? new Date();
  const record: IssuePreflightLogRecord = {
    schemaVersion: 1,
    timestamp: now.toISOString(),
    harness: input.harness,
    surface: input.surface,
    operation: decision.operation,
    decision: validationOutcome === 'withheld' ? 'warn-allow' : decision.decision,
    exitCode: decision.exitCode,
    ruleIds,
    validationOutcome,
    durationMs: Math.max(0, Math.round(durationMs)),
    repoScope: decision.repoScope,
  };

  return appendComplianceLog(record, input.env, { hookRepoRoot: opts?.hookRepoRoot, now });
}

/**
 * Pure TypeScript RFC-0042 core evaluator (`REQ-HOK-600` to `REQ-HOK-609`).
 * Evaluates shell commands and GitHub MCP tool calls without spawning a subshell.
 */
export function evaluateIssuePreflight(input: IssuePreflightInput, opts?: IssuePreflightOptions): IssuePreflightDecision {
  const startMs = performance.now();
  const finalize = (dec: IssuePreflightDecision): IssuePreflightDecision => {
    const logRes = logDecisionIfNeeded(input, dec, 'pass', performance.now() - startMs, opts);
    const logWarnings = logRes === null ? [] : logRes.ok ? (logRes.warnings ?? []) : [logRes.warning];
    if (logWarnings.length === 0) return dec;

    const merged: string[] = [];
    const pushSanitized = (list: readonly string[] | undefined): void => {
      if (list === undefined) return;
      for (const w of list) {
        if (typeof w !== 'string') continue;
        const clean = sanitizeDiagnosticText(w).replace(/\n+/g, ' ').trim();
        if (clean === '') continue;
        const bounded = fitUtf8Bytes(clean, MAX_COMBINED_OUTPUT_BYTES - 1);
        if (bounded === '') continue;
        if (!validatePreEmission({ harness: 'claude-code', stdout: '', stderr: `${bounded}\n` }).ok) continue;
        if (!merged.includes(bounded)) merged.push(bounded);
      }
    };
    pushSanitized(dec.warnings);
    pushSanitized(logWarnings);
    return merged.length > 0 ? { ...dec, warnings: merged } : dec;
  };

  // GitHub MCP single-path guard (REQ-HOK-606).
  if (input.toolKind === 'mcp') {
    const server = (input.mcpServer ?? '').trim().toLowerCase();
    const tool = (input.mcpTool ?? '').trim().toLowerCase();
    if (server === 'github' && (tool === 'create_issue' || tool === 'update_issue')) {
      const cliSub = tool === 'create_issue' ? 'create' : 'edit';
      return finalize({
        decision: 'deny',
        operation: 'mcp',
        repoScope: 'viewsesh',
        ruleIds: ['REQ-HOK-606'],
        exitCode: 2,
        reason:
          `issue-preflight (REQ-HOK-606): GitHub MCP ${tool} is denied so viewsesh issue mutations flow through gh issue and issue-preflight. ` +
          `Owner: author. Fix: write the body to a file and run gh issue ${cliSub} --body-file <body-file>. Retest: npm run check:issue.`,
      });
    }
    return { decision: 'allow', ruleIds: [], exitCode: 0 };
  }

  // Shell command interception (REQ-HOK-600).
  const command = input.command ?? '';
  const parsed = parseGhIssueShellCommand(command, input.cwd, input.env);

  if (parsed.kind === 'passthrough') {
    return { decision: 'allow', ruleIds: [], exitCode: 0 };
  }

  if (parsed.kind === 'deny') {
    return finalize({
      decision: 'deny',
      operation: parsed.operation,
      repoScope: parsed.repoScope,
      ruleIds: [parsed.ruleId],
      reason: parsed.reason,
      exitCode: 2,
    });
  }

  // Flag grammar validation (REQ-HOK-601 / REQ-HOK-602).
  const flagRes = parsed.operation === 'create' ? validateCreateFlags(parsed.subcommandTokens) : validateEditFlags(parsed.subcommandTokens);

  if (flagRes.kind === 'deny') {
    return finalize({
      decision: 'deny',
      operation: parsed.operation,
      repoScope: 'viewsesh',
      ruleIds: [flagRes.ruleId],
      reason: flagRes.reason,
      exitCode: 2,
    });
  }

  if (flagRes.kind === 'allow-metadata') {
    return finalize({
      decision: 'allow',
      operation: parsed.operation,
      repoScope: 'viewsesh',
      ruleIds: [],
      exitCode: 0,
    });
  }

  if (flagRes.kind === 'lint-edit-title') {
    let lastAllow: IssuePreflightDecision = {
      decision: 'allow',
      operation: 'edit',
      repoScope: 'viewsesh',
      ruleIds: [],
      exitCode: 0,
    };
    for (const num of flagRes.targetNumbers) {
      const lintArgs = [...flagRes.baseLintArgs, '--issue-number', String(num)];
      const res = invokeChildIssueLint('edit', lintArgs, undefined, undefined, input.env, opts);
      if (res.decision !== 'allow') {
        return finalize(res);
      }
      lastAllow = res;
    }
    return finalize(lastAllow);
  }

  // Body-file safety checks and single bounded read (REQ-HOK-603).
  const displayRepoRoot = findRepoRoot(parsed.effectiveCwd);
  const bodyRes = readValidatedBodyFile(flagRes.bodyFileRaw, parsed.effectiveCwd, input.env, displayRepoRoot);
  if (!bodyRes.ok) {
    return finalize({
      decision: 'deny',
      operation: parsed.operation,
      repoScope: 'viewsesh',
      ruleIds: ['REQ-HOK-603'],
      reason: bodyRes.reason,
      exitCode: 2,
    });
  }

  // Invoke RFC-0041 issue-lint.ts piping validated body buffer on stdin (--body-file -).
  const lintDecision = invokeChildIssueLint(parsed.operation, flagRes.lintArgs, bodyRes.text, bodyRes.redactedPath, input.env, opts);
  return finalize(lintDecision);
}

/**
 * Formats an `IssuePreflightDecision` into the target harness's native wire
 * response (REQ-HOK-604, REQ-HOK-605), strictly bounding the complete serialized
 * wire payload to `<= 7,168` UTF-8 bytes (and Cursor `user_message <= 200` B).
 */
export function formatWireResponse(
  via: 'claude' | 'cursor' | 'agy' | 'codex',
  decision: IssuePreflightDecision,
  context?: { cursorEvent?: 'preToolUse' | 'beforeShellExecution' },
): WireResponse {
  if (decision.decision === 'allow') {
    if (via === 'codex') return { exitCode: 0, stdout: '{}\n', stderr: '' };
    return { exitCode: 0, stdout: '', stderr: '' };
  }

  const rawReason =
    decision.reason ??
    (decision.decision === 'warn-allow'
      ? 'issue-preflight warning: failing open while .github/workflows/issues.yml remains active. Owner: hook maintainer. Retest: npm run check.'
      : 'issue-preflight denied this issue command. Owner: author. Fix: pass --body-file <body-file>. Retest: npm run check:issue.');

  if (decision.decision === 'warn-allow') {
    if (via === 'codex') {
      const fitted = fitSerializedWire(rawReason, (s) => `${JSON.stringify({ systemMessage: s })}\n`, MAX_WIRE_PAYLOAD_BYTES);
      return { exitCode: 0, stdout: `${JSON.stringify({ systemMessage: fitted })}\n`, stderr: '' };
    }
    const fitted = fitSerializedWire(rawReason, (s) => `${s}\n`, MAX_WIRE_PAYLOAD_BYTES);
    return { exitCode: 0, stdout: '', stderr: `${fitted}\n` };
  }

  // Deny wire format per adapter.
  if (via === 'claude' || (via === 'cursor' && context?.cursorEvent === 'preToolUse')) {
    const fitted = fitSerializedWire(rawReason, (s) => `${s}\n`, MAX_WIRE_PAYLOAD_BYTES);
    return { exitCode: 2, stdout: '', stderr: `${fitted}\n` };
  }

  if (via === 'cursor') {
    const defaultShort = `issue-preflight blocked gh issue ${decision.operation ?? 'mutation'} (${decision.ruleIds.slice(0, 3).join(', ') || 'REQ-HOK-604'}). Run npm run check:issue.`;
    const rawUserMsg = sanitizeDiagnosticText(decision.shortSummary ?? defaultShort)
      .replace(/\s+/g, ' ')
      .trim();
    const userMessage = fitUtf8Bytes(rawUserMsg, MAX_CURSOR_USER_MESSAGE_BYTES);
    const agentMessage = fitSerializedWire(
      rawReason,
      (am) => `${JSON.stringify({ permission: 'deny', user_message: userMessage, agent_message: am })}\n`,
      MAX_WIRE_PAYLOAD_BYTES,
    );
    return {
      exitCode: 0,
      stdout: `${JSON.stringify({ permission: 'deny', user_message: userMessage, agent_message: agentMessage })}\n`,
      stderr: '',
    };
  }

  if (via === 'agy') {
    const reason = fitSerializedWire(rawReason, (r) => `${JSON.stringify({ decision: 'deny', reason: r })}\n`, MAX_WIRE_PAYLOAD_BYTES);
    return {
      exitCode: 0,
      stdout: `${JSON.stringify({ decision: 'deny', reason })}\n`,
      stderr: '',
    };
  }

  // Codex PreToolUse deny.
  const reason = fitSerializedWire(
    rawReason,
    (r) => `${JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: r } })}\n`,
    MAX_WIRE_PAYLOAD_BYTES,
  );
  return {
    exitCode: 0,
    stdout: `${JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason } })}\n`,
    stderr: '',
  };
}

function resolvePayloadCwd(raw: Record<string, unknown>, env: Readonly<Record<string, string | undefined>>): string {
  const ws0 = Array.isArray(raw.workspace_roots) ? asString(raw.workspace_roots[0]) : '';
  return asString(raw.cwd) || asString(raw.workspaceRoot) || ws0 || env.CLAUDE_PROJECT_DIR || env.CURSOR_PROJECT_DIR || process.cwd();
}

function harnessForVia(via: 'claude' | 'cursor' | 'agy'): IssuePreflightHarness {
  if (via === 'claude') return 'claude-code';
  if (via === 'agy') return 'antigravity';
  return 'cursor';
}

function surfaceForVia(via: 'claude' | 'cursor' | 'agy'): IssuePreflightSurface {
  return via === 'agy' ? 'app' : 'cli';
}

function appendAdapterWarnings(
  wire: WireResponse,
  extraWarnings: readonly string[],
  via: 'claude' | 'cursor' | 'agy',
  harness: IssuePreflightHarness,
  cursorEvent: 'preToolUse' | 'beforeShellExecution' | undefined,
): WireResponse {
  if (extraWarnings.length === 0) return wire;
  const isSilentAllow = wire.exitCode === 0 && wire.stdout === '' && wire.stderr === '';
  const isStderrWarnAllow = wire.exitCode === 0 && wire.stdout === '' && wire.stderr !== '';
  const isJsonDeny =
    wire.exitCode === 0 && wire.stdout !== '' && wire.stderr === '' && (via === 'agy' || (via === 'cursor' && cursorEvent === 'beforeShellExecution'));
  const isStderrDeny = wire.exitCode === 2 && wire.stdout === '' && (via === 'claude' || (via === 'cursor' && cursorEvent === 'preToolUse'));
  if (!isSilentAllow && !isStderrWarnAllow && !isJsonDeny && !isStderrDeny) return wire;

  const stdoutBytes = Buffer.byteLength(wire.stdout, 'utf8');
  let currentStderr = wire.stderr === '' ? '' : wire.stderr.endsWith('\n') ? wire.stderr : `${wire.stderr}\n`;
  for (const rawWarning of extraWarnings) {
    const remainingBytes = MAX_COMBINED_OUTPUT_BYTES - stdoutBytes - Buffer.byteLength(currentStderr, 'utf8');
    if (remainingBytes < 2) break;
    const cleanLine = sanitizeDiagnosticText(rawWarning).replace(/\n+/g, ' ').trim();
    if (cleanLine === '') continue;
    const warnBody = fitUtf8Bytes(cleanLine, remainingBytes - 1);
    if (warnBody === '') continue;
    const candidateStderr = `${currentStderr}${warnBody}\n`;
    if (validatePreEmission({ harness, stdout: wire.stdout, stderr: candidateStderr, cursorEvent }).ok) {
      currentStderr = candidateStderr;
    }
  }
  return currentStderr === wire.stderr ? wire : { ...wire, stderr: currentStderr };
}

/**
 * Runs the full adapter pipeline for `--via claude|cursor|agy`:
 * 1) bounded 1 MiB stdin + JSON object parsing (empty passes through; oversized/malformed fails open);
 * 2) Cursor `cursor_version` deduplication under `--via claude` (REQ-HRN-025);
 * 3) native payload normalization + command-alias conflict detection;
 * 4) `evaluateIssuePreflight`;
 * 5) `formatWireResponse` + 5-step `validatePreEmission` (withholding corrupted output to `staticFailOpenWire`);
 * 6) daily JSONL compliance logging with fail-open warning on log error.
 */
export function runIssuePreflightAdapter(
  via: 'claude' | 'cursor' | 'agy',
  stdin: string | Buffer,
  env: Readonly<Record<string, string | undefined>> = process.env,
  opts?: IssuePreflightOptions,
): WireResponse {
  const startMs = performance.now();

  // 1) Bounded 1 MiB raw stdin cap (REQ-HOK-600, REQ-HOK-605).
  const byteLen = Buffer.isBuffer(stdin) ? stdin.length : Buffer.byteLength(stdin, 'utf8');
  if (byteLen > MAX_STDIN_BYTES) {
    return staticFailOpenWire(via, `stdin exceeded ${MAX_STDIN_BYTES}-byte limit`);
  }

  let stdinText: string;
  if (Buffer.isBuffer(stdin)) {
    try {
      stdinText = new TextDecoder('utf-8', { fatal: true }).decode(stdin);
    } catch {
      return staticFailOpenWire(via, 'invalid UTF-8 on stdin');
    }
  } else {
    stdinText = stdin;
  }

  if (stdinText.trim() === '') {
    return { exitCode: 0, stdout: '', stderr: '' };
  }

  let parsedRaw: unknown;
  try {
    parsedRaw = JSON.parse(stdinText);
  } catch {
    return staticFailOpenWire(via, 'malformed JSON on stdin');
  }
  if (!isRecord(parsedRaw)) {
    return staticFailOpenWire(via, 'non-object JSON on stdin');
  }

  // 2) Cursor duplicate suppression under `--via claude` (REQ-HRN-025).
  if (via === 'claude' && 'cursor_version' in parsedRaw && parsedRaw.cursor_version !== undefined) {
    return { exitCode: 0, stdout: '', stderr: '' };
  }

  const harness = harnessForVia(via);
  const surface = surfaceForVia(via);
  const cwd = resolvePayloadCwd(parsedRaw, env);

  let input: IssuePreflightInput;
  let aliasConflict = opts?.aliasConflict === true;
  let fallbackCommand: string | undefined;
  let cursorEvent: 'preToolUse' | 'beforeShellExecution' | undefined;

  if (via === 'agy') {
    const tc = isRecord(parsedRaw.toolCall) ? parsedRaw.toolCall : null;
    if (tc === null) return { exitCode: 0, stdout: '', stderr: '' };
    const toolName = asString(tc.name);
    const args = isRecord(tc.args) ? tc.args : {};

    if (toolName === 'run_command') {
      const primary = asString(args.CommandLine);
      const fallback = asString(args.command);
      if (primary !== '' && fallback !== '' && primary !== fallback) {
        aliasConflict = true;
        fallbackCommand = fallback;
      }
      const command = primary !== '' ? primary : fallback;
      if (command === '') return { exitCode: 0, stdout: '', stderr: '' };
      input = { harness, surface, toolKind: 'shell', command, cwd, env };
    } else if (toolName === 'call_mcp_tool') {
      const mcpServer = asString(args.ServerName) || asString(args.serverName);
      const mcpTool = asString(args.ToolName) || asString(args.toolName);
      input = { harness, surface, toolKind: 'mcp', mcpServer, mcpTool, cwd, env };
    } else {
      const eager = /^mcp__?([A-Za-z0-9-]+)__?(.+)$/i.exec(toolName);
      if (eager === null) return { exitCode: 0, stdout: '', stderr: '' };
      input = { harness, surface, toolKind: 'mcp', mcpServer: eager[1], mcpTool: eager[2], cwd, env };
    }
  } else {
    const eventName = asString(parsedRaw.hook_event_name) || asString(parsedRaw.hookEventName);
    const toolName = asString(parsedRaw.tool_name) || asString(parsedRaw.toolName);
    const toolInput = isRecord(parsedRaw.tool_input) ? parsedRaw.tool_input : isRecord(parsedRaw.toolInput) ? parsedRaw.toolInput : {};

    if (via === 'cursor') {
      cursorEvent = eventName === 'PreToolUse' || (eventName !== 'beforeShellExecution' && toolName !== '') ? 'preToolUse' : 'beforeShellExecution';
    }

    const isShellTool =
      toolName === '' || /^(?:Bash|PowerShell|Shell|run_terminal_command|run_command)$/.test(toolName) || eventName === 'beforeShellExecution';
    if (!isShellTool) {
      return { exitCode: 0, stdout: '', stderr: '' };
    }

    const primary = asString(toolInput.command);
    const fallback = asString(parsedRaw.command);
    if (primary !== '' && fallback !== '' && primary !== fallback) {
      aliasConflict = true;
      fallbackCommand = fallback;
    }
    const command = primary !== '' ? primary : fallback;
    if (command === '') return { exitCode: 0, stdout: '', stderr: '' };

    input = { harness, surface, toolKind: 'shell', command, cwd, env };
  }

  // 4) Run core evaluator (deferring compliance log until after REQ-HOK-608 validation).
  const decision = evaluateIssuePreflight(input, { ...opts, skipLog: true, aliasConflict });

  // 5) Format wire response and run 5-step inline pre-emission validation (REQ-HOK-608).
  let wire: WireResponse = opts?.overrideWireForTest ?? formatWireResponse(via, decision, { cursorEvent });
  let validationOutcome: 'pass' | 'withheld' = 'pass';

  if (wire.stdout !== '' || wire.stderr !== '') {
    const check = validatePreEmission({ harness, stdout: wire.stdout, stderr: wire.stderr, cursorEvent });
    if (!check.ok) {
      validationOutcome = 'withheld';
      wire = staticFailOpenWire(via);
    }
  }

  // 6) Append single compliance log record (REQ-HOK-609).
  let decisionForLog = decision;
  if (aliasConflict && decision.operation === undefined && fallbackCommand !== undefined) {
    const fallbackParsed = parseGhIssueShellCommand(fallbackCommand, cwd, env);
    if (fallbackParsed.kind === 'intercept' || fallbackParsed.kind === 'deny') {
      decisionForLog = {
        decision: 'allow',
        operation: fallbackParsed.operation,
        repoScope: fallbackParsed.repoScope,
        ruleIds: ['HOK-605-ALIAS-CONFLICT'],
        exitCode: 0,
      };
    }
  }

  const logRes = logDecisionIfNeeded(input, decisionForLog, validationOutcome, performance.now() - startMs, { ...opts, aliasConflict });
  const extraWarnings: string[] = [];
  const pushUniqueWarning = (list: readonly string[] | undefined): void => {
    if (list === undefined) return;
    for (const w of list) {
      if (typeof w === 'string' && w.trim() !== '' && !extraWarnings.includes(w)) {
        extraWarnings.push(w);
      }
    }
  };
  pushUniqueWarning(decision.warnings);
  if (logRes !== null) {
    if (!logRes.ok) pushUniqueWarning([logRes.warning]);
    else pushUniqueWarning(logRes.warnings);
  }
  wire = appendAdapterWarnings(wire, extraWarnings, via, harness, cursorEvent);

  return wire;
}
