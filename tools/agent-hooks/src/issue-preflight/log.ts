// Daily-partitioned compliance logger for issue-preflight
// (RFC-0042 REQ-HOK-609; RFC-0013 REQ-SEC-502, REQ-LOG-023; REQ-HRN-044,
// D65ce-043, D65ce-071, D8326-015, D40ff-008).

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { cleanGitEnv } from '../agy-hook.ts';
import type { IssuePreflightHarness, IssuePreflightOperation, IssuePreflightSurface } from './pre-emission.ts';

export const MAX_LOG_FILE_BYTES = 16 * 1024 * 1024; // 16 MiB
export const MAX_LOG_DIR_BYTES = 128 * 1024 * 1024; // 128 MiB
export const LOG_RETENTION_DAYS = 30;

export interface IssuePreflightLogRecord {
  schemaVersion: 1;
  timestamp: string;
  harness: IssuePreflightHarness;
  surface: IssuePreflightSurface;
  operation: IssuePreflightOperation;
  decision: 'allow' | 'deny' | 'warn-allow';
  exitCode: number;
  ruleIds: string[];
  validationOutcome: 'pass' | 'withheld';
  durationMs: number;
  repoScope: 'viewsesh' | 'ambiguous';
}

const DEFAULT_HOOK_REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..', '..');
const DAILY_FILE_RE = /^issue-preflight-(\d{4})-(\d{2})-(\d{2})\.jsonl$/;
const SAFE_RULE_ID_RE = /^[A-Z0-9][A-Z0-9_-]{0,63}$/;
const MS_PER_DAY = 86_400_000;

const VALID_HARNESSES: ReadonlySet<IssuePreflightHarness> = new Set(['claude-code', 'cursor', 'antigravity', 'codex', 'opencode']);
const VALID_SURFACES: ReadonlySet<IssuePreflightSurface> = new Set(['cli', 'tui', 'app', 'desktop']);
const VALID_OPERATIONS: ReadonlySet<IssuePreflightOperation> = new Set(['create', 'edit', 'mcp']);
const VALID_DECISIONS: ReadonlySet<IssuePreflightLogRecord['decision']> = new Set(['allow', 'deny', 'warn-allow']);
const VALID_OUTCOMES: ReadonlySet<IssuePreflightLogRecord['validationOutcome']> = new Set(['pass', 'withheld']);
const VALID_SCOPES: ReadonlySet<IssuePreflightLogRecord['repoScope']> = new Set(['viewsesh', 'ambiguous']);

function formatUtcDate(d: Date): string {
  const y = String(d.getUTCFullYear()).padStart(4, '0');
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function utcDayMs(year: number, month1: number, day: number): number {
  return Date.UTC(year, month1 - 1, day);
}

function makeCapWarning(): string {
  return (
    'issue-preflight warning (REQ-HOK-609): compliance log cap reached; skipped log append. ' +
    'Owner: hook maintainer. Fix: inspect and prune viewsesh issue-preflight log volume. Retest: npm run check.'
  );
}

function makeWriteWarning(detail: string): string {
  return (
    `issue-preflight warning (REQ-HOK-609): compliance log write failed (${detail}); continuing fail-open. ` +
    'Owner: hook maintainer. Fix: inspect viewsesh issue-preflight log directory permissions and path. Retest: npm run check.'
  );
}

function makeBlankLogDirWarning(): string {
  return (
    'issue-preflight warning (REQ-HRN-071): VIEWSESH_HOOK_LOG_DIR is blank or whitespace-only; refusing git-common-dir fallback and continuing fail-open. ' +
    'Owner: hook maintainer. Fix: set VIEWSESH_HOOK_LOG_DIR to a valid directory path or unset it. Retest: npm run check.'
  );
}

function isBlankDefinedLogDir(env: Readonly<Record<string, string | undefined>>): boolean {
  return typeof env.VIEWSESH_HOOK_LOG_DIR === 'string' && env.VIEWSESH_HOOK_LOG_DIR.trim() === '';
}

function sanitizeRecord(record: IssuePreflightLogRecord, now: Date): { record: IssuePreflightLogRecord; warnings: string[] } {
  const warnings: string[] = [];
  const defaultedFields: string[] = [];

  const timestampValid = typeof record.timestamp === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(record.timestamp);
  const timestamp = timestampValid ? record.timestamp : now.toISOString();
  if (!timestampValid) defaultedFields.push('timestamp');

  const harnessValid = VALID_HARNESSES.has(record.harness);
  const harness = harnessValid ? record.harness : 'claude-code';
  if (!harnessValid) defaultedFields.push('harness');

  const surfaceValid = VALID_SURFACES.has(record.surface);
  const surface = surfaceValid ? record.surface : 'cli';
  if (!surfaceValid) defaultedFields.push('surface');

  const operationValid = VALID_OPERATIONS.has(record.operation);
  const operation = operationValid ? record.operation : 'create';
  if (!operationValid) defaultedFields.push('operation');

  const decisionValid = VALID_DECISIONS.has(record.decision);
  const decision = decisionValid ? record.decision : 'warn-allow';
  if (!decisionValid) defaultedFields.push('decision');

  const exitCodeValid = Number.isInteger(record.exitCode);
  const exitCode = exitCodeValid ? record.exitCode : 3;
  if (!exitCodeValid) defaultedFields.push('exitCode');

  const validationOutcomeValid = VALID_OUTCOMES.has(record.validationOutcome);
  const validationOutcome = validationOutcomeValid ? record.validationOutcome : 'pass';
  if (!validationOutcomeValid) defaultedFields.push('validationOutcome');

  const durationMsValid = Number.isFinite(record.durationMs) && record.durationMs >= 0;
  const durationMs = durationMsValid ? Math.round(record.durationMs) : 0;
  if (!durationMsValid) defaultedFields.push('durationMs');

  const repoScopeValid = VALID_SCOPES.has(record.repoScope);
  const repoScope = repoScopeValid ? record.repoScope : 'ambiguous';
  if (!repoScopeValid) defaultedFields.push('repoScope');

  const ruleIds: string[] = [];
  if (!Array.isArray(record.ruleIds)) {
    warnings.push(
      'issue-preflight warning (REQ-HRN-071): non-array ruleIds field defaulted to empty array during compliance log sanitization. ' +
        'Owner: hook maintainer. Fix: pass a string array of closed ruleIds to appendComplianceLog. Retest: npm run check.',
    );
  } else {
    let rejectedRuleIdCount = 0;
    for (const id of record.ruleIds) {
      if (typeof id === 'string' && SAFE_RULE_ID_RE.test(id)) {
        if (!ruleIds.includes(id)) ruleIds.push(id);
      } else {
        rejectedRuleIdCount += 1;
      }
    }
    if (rejectedRuleIdCount > 0) {
      warnings.push(
        `issue-preflight warning (REQ-HRN-071): rejected ${rejectedRuleIdCount} invalid ruleIds ${rejectedRuleIdCount === 1 ? 'entry' : 'entries'} during compliance log sanitization. ` +
          'Owner: hook maintainer. Fix: emit only safe closed ruleIds to appendComplianceLog. Retest: npm run check.',
      );
    }
  }

  if (defaultedFields.length > 0) {
    warnings.push(
      `issue-preflight warning (REQ-HRN-071): defaulted invalid compliance log field(s): ${defaultedFields.join(', ')}. ` +
        'Owner: hook maintainer. Fix: pass closed-enum compliance log fields to appendComplianceLog. Retest: npm run check.',
    );
  }

  return {
    record: {
      schemaVersion: 1,
      timestamp,
      harness,
      surface,
      operation,
      decision,
      exitCode,
      ruleIds,
      validationOutcome,
      durationMs,
      repoScope,
    },
    warnings,
  };
}

/**
 * Resolves the viewsesh compliance log directory (REQ-HOK-609):
 * - When `VIEWSESH_HOOK_LOG_DIR` is set to a non-blank path (e.g. via `test-isolation.ts`),
 *   uses that path directly; when defined as blank/whitespace-only, returns `null` rather
 *   than falling back to `<git-common-dir>`.
 * - Otherwise (when unset) resolves `<git-common-dir>` strictly from the viewsesh checkout
 *   hosting `issue-preflight` (`hookRepoRoot ?? DEFAULT_HOOK_REPO_ROOT`, NEVER from `input.cwd`).
 */
export function resolveLogDir(env: Readonly<Record<string, string | undefined>>, hookRepoRoot?: string): string | null {
  const override = env.VIEWSESH_HOOK_LOG_DIR;
  if (typeof override === 'string') {
    const trimmed = override.trim();
    if (trimmed === '') return null;
    return path.resolve(trimmed);
  }

  const checkoutRoot = hookRepoRoot !== undefined && hookRepoRoot.trim() !== '' ? path.resolve(hookRepoRoot) : DEFAULT_HOOK_REPO_ROOT;
  const r = spawnSync('git', ['-C', checkoutRoot, 'rev-parse', '--git-common-dir'], {
    env: cleanGitEnv(env as NodeJS.ProcessEnv),
    encoding: 'utf8',
  });
  if (r.error || r.status !== 0) return null;
  const rawCommon = r.stdout.trim();
  if (rawCommon === '') return null;

  const resolvedCommon = path.resolve(checkoutRoot, rawCommon);
  let canonicalCommon = resolvedCommon;
  try {
    canonicalCommon = fs.realpathSync.native(resolvedCommon);
  } catch {
    // Keep resolvedCommon if realpath fails.
  }
  return path.join(canonicalCommon, 'viewsesh', 'issue-preflight');
}

function ensureSafeLogDir(logDir: string): { ok: true } | { ok: false; warning: string } {
  try {
    let st: fs.Stats | null = null;
    try {
      st = fs.lstatSync(logDir);
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
        return { ok: false, warning: makeWriteWarning('cannot stat log directory') };
      }
    }

    if (st !== null) {
      if (st.isSymbolicLink()) {
        return { ok: false, warning: makeWriteWarning('log directory is a symlink or junction') };
      }
      if (!st.isDirectory()) {
        return { ok: false, warning: makeWriteWarning('log directory path is not a directory') };
      }
      if (process.platform !== 'win32' && (st.mode & 0o777) !== 0o700) {
        fs.chmodSync(logDir, 0o700);
      }
      return { ok: true };
    }

    fs.mkdirSync(logDir, { recursive: true, mode: 0o700 });
    const createdSt = fs.lstatSync(logDir);
    if (createdSt.isSymbolicLink() || !createdSt.isDirectory()) {
      return { ok: false, warning: makeWriteWarning('created log path is not a regular directory') };
    }
    if (process.platform !== 'win32' && (createdSt.mode & 0o777) !== 0o700) {
      fs.chmodSync(logDir, 0o700);
    }
    return { ok: true };
  } catch {
    return { ok: false, warning: makeWriteWarning('unable to create or secure log directory') };
  }
}

interface DailyFileEntry {
  name: string;
  fullPath: string;
  size: number;
  dayMs: number;
}

function pruneAndInspectDir(logDir: string, todayFileName: string, todayDayMs: number): { dailyFiles: DailyFileEntry[]; totalDirBytes: number } {
  const entries = fs.readdirSync(logDir);
  const dailyFiles: DailyFileEntry[] = [];
  let totalDirBytes = 0;

  for (const name of entries) {
    const fullPath = path.join(logDir, name);
    let st: fs.Stats;
    try {
      st = fs.lstatSync(fullPath);
    } catch {
      continue;
    }
    if (st.isSymbolicLink() || !st.isFile()) continue;

    const m = DAILY_FILE_RE.exec(name);
    if (m !== null) {
      const fDayMs = utcDayMs(Number(m[1]), Number(m[2]), Number(m[3]));
      const ageDays = (todayDayMs - fDayMs) / MS_PER_DAY;
      if (ageDays > LOG_RETENTION_DAYS && name !== todayFileName) {
        try {
          fs.unlinkSync(fullPath);
        } catch {
          // Concurrent process may have already unlinked the expired daily file.
        }
        continue;
      }
      dailyFiles.push({ name, fullPath, size: st.size, dayMs: fDayMs });
      totalDirBytes += st.size;
    } else {
      totalDirBytes += st.size;
    }
  }

  dailyFiles.sort((a, b) => a.name.localeCompare(b.name));
  return { dailyFiles, totalDirBytes };
}

/**
 * Appends one strict 11-key closed-enum JSONL compliance record to daily-partitioned
 * `issue-preflight-YYYY-MM-DD.jsonl` (REQ-HOK-609).
 */
export function appendComplianceLog(
  record: IssuePreflightLogRecord,
  env: Readonly<Record<string, string | undefined>>,
  opts?: { hookRepoRoot?: string; now?: Date; maxFileBytes?: number; maxDirBytes?: number },
): { ok: true; path: string; warnings?: string[] } | { ok: false; warning: string } {
  if (isBlankDefinedLogDir(env)) {
    return { ok: false, warning: makeBlankLogDirWarning() };
  }
  const logDir = resolveLogDir(env, opts?.hookRepoRoot);
  if (logDir === null) {
    return { ok: false, warning: makeWriteWarning('could not resolve viewsesh git common dir') };
  }

  const dirOk = ensureSafeLogDir(logDir);
  if (!dirOk.ok) return dirOk;

  const now = opts?.now ?? new Date();
  const todayStr = formatUtcDate(now);
  const todayDayMs = utcDayMs(now.getUTCFullYear(), now.getUTCMonth() + 1, now.getUTCDate());
  const todayFileName = `issue-preflight-${todayStr}.jsonl`;
  const filePath = path.join(logDir, todayFileName);
  const maxFileBytes = opts?.maxFileBytes ?? MAX_LOG_FILE_BYTES;
  const maxDirBytes = opts?.maxDirBytes ?? MAX_LOG_DIR_BYTES;

  const { record: sanitized, warnings: sanitizeWarnings } = sanitizeRecord(record, now);
  const line = `${JSON.stringify(sanitized)}\n`;
  const lineBuf = Buffer.from(line, 'utf8');
  const lineBytes = lineBuf.length;

  try {
    // Pre-check active-day file for symlinks/non-regular files and current size.
    let todaySize = 0;
    try {
      const st = fs.lstatSync(filePath);
      if (st.isSymbolicLink()) {
        return { ok: false, warning: makeWriteWarning('daily log file is a symlink') };
      }
      if (!st.isFile()) {
        return { ok: false, warning: makeWriteWarning('daily log path is not a regular file') };
      }
      todaySize = st.size;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
        return { ok: false, warning: makeWriteWarning('cannot stat daily log file') };
      }
    }

    // 30-day retention unlink + directory byte total inspection.
    const { dailyFiles, totalDirBytes: initialTotal } = pruneAndInspectDir(logDir, todayFileName, todayDayMs);

    // Check active-day file cap first.
    if (todaySize >= maxFileBytes || todaySize + lineBytes > maxFileBytes) {
      return { ok: false, warning: makeCapWarning() };
    }

    // Enforce directory cap by unlinking oldest prior-day files first (RFC-0013 REQ-LOG-023).
    let totalDirBytes = initialTotal;
    if (totalDirBytes + lineBytes > maxDirBytes) {
      for (const entry of dailyFiles) {
        if (entry.name >= todayFileName) continue;
        try {
          fs.unlinkSync(entry.fullPath);
          totalDirBytes = Math.max(0, totalDirBytes - entry.size);
        } catch {
          // Concurrent process may have already unlinked.
        }
        if (totalDirBytes + lineBytes <= maxDirBytes) break;
      }
    }

    if (totalDirBytes + lineBytes > maxDirBytes) {
      return { ok: false, warning: makeCapWarning() };
    }

    // Open with O_NOFOLLOW (POSIX) or post-lstatSync (Windows) and append atomically with 0o600.
    let fd: number;
    if (process.platform === 'win32') {
      try {
        const pre = fs.lstatSync(filePath);
        if (pre.isSymbolicLink() || !pre.isFile()) {
          return { ok: false, warning: makeWriteWarning('daily log file is a symlink or non-regular file') };
        }
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
          return { ok: false, warning: makeWriteWarning('cannot access daily log file') };
        }
      }
      fd = fs.openSync(filePath, fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_APPEND);
    } else {
      const flags = fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_APPEND | (fs.constants.O_NOFOLLOW ?? 0);
      fd = fs.openSync(filePath, flags, 0o600);
    }

    try {
      const fst = fs.fstatSync(fd);
      if (!fst.isFile()) {
        return { ok: false, warning: makeWriteWarning('opened log descriptor is not a regular file') };
      }
      if (process.platform !== 'win32' && (fst.mode & 0o777) !== 0o600) {
        fs.fchmodSync(fd, 0o600);
      }
      let written = 0;
      while (written < lineBuf.length) {
        written += fs.writeSync(fd, lineBuf, written, lineBuf.length - written);
      }
    } finally {
      try {
        fs.closeSync(fd);
      } catch {
        // Descriptor already closed.
      }
    }

    return sanitizeWarnings.length > 0 ? { ok: true, path: filePath, warnings: sanitizeWarnings } : { ok: true, path: filePath };
  } catch {
    return { ok: false, warning: makeWriteWarning('unexpected filesystem error') };
  }
}
