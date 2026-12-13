// Stop check hook (RFC-0005 REQ-HRN-009, 012, 044, 273).
//
// Run with Node 26: node tools/agent-hooks/src/check-on-stop.ts --via agy

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import {
  type AgyHookResult,
  agyAllow,
  agyStopContinue,
  findRepoRoot,
  gitCommonDir,
  parseJsonObject,
  safeSessionFilePath,
  sanitizeErrorMessage,
} from './agy-hook.ts';

type Harness = 'agy' | 'claude' | 'cursor';

const str = (v: unknown): string => (typeof v === 'string' ? v : '');

function parseVia(argv: string[]): Harness | null {
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const v = a?.startsWith('--via=') ? a.slice(6) : a === '--via' ? argv[i + 1] : undefined;
    if (v === 'agy' || v === 'claude' || v === 'cursor') return v;
  }
  return null;
}

function detectHarness(via: Harness | null, raw: Record<string, unknown>): Harness {
  if (via !== null) return via;
  if ('cursor_version' in raw || Array.isArray(raw.workspace_roots) || raw.hook_event_name === 'stop') return 'cursor';
  if ('conversationId' in raw || 'rootConversationId' in raw || 'fullyIdle' in raw || 'continuationActive' in raw) return 'agy';
  return 'claude';
}

function shouldSkipStop(harness: Harness, raw: Record<string, unknown>, sessionId: string): boolean {
  if (harness === 'agy') {
    const rootId = str(raw.rootConversationId);
    return raw.fullyIdle !== true || raw.continuationActive === true || (sessionId !== '' && rootId !== '' && sessionId !== rootId);
  }
  if (harness === 'cursor') {
    return (typeof raw.loop_count === 'number' && raw.loop_count >= 3) || raw.status === 'aborted' || raw.status === 'error';
  }
  return raw.stop_hook_active === true || raw.stopHookActive === true || str(raw.agent_id) !== '';
}

export interface CheckOnStopDeps {
  runCheck?: (repoRoot: string) => { exitCode: number; output: string };
}

const MAX_FAILING_LINES = 40;

function stopStateFilePath(repoRoot: string, sessionId: string): string | null {
  if (sessionId === '') return null;
  const common = gitCommonDir(repoRoot);
  if (common === null) return null;
  const attPath = safeSessionFilePath(common, sessionId);
  if (attPath === null) return null;
  return path.join(path.dirname(attPath), `${path.basename(attPath, '.json')}.stop.json`);
}

function readLastFailureHash(statePath: string | null): string | null {
  if (statePath === null) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(statePath, 'utf8')) as unknown;
    if (parsed !== null && typeof parsed === 'object' && typeof (parsed as { lastFailureHash?: unknown }).lastFailureHash === 'string') {
      return (parsed as { lastFailureHash: string }).lastFailureHash;
    }
  } catch {
    // Missing or unreadable state file means no prior recorded failure.
  }
  return null;
}

function writeLastFailureHash(statePath: string | null, hash: string): void {
  if (statePath === null) return;
  // Let I/O errors propagate to runCheckOnStop's top-level catch so REQ-HRN-012
  // reports a sanitized error on stderr and fails open instead of looping.
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  fs.writeFileSync(statePath, `${JSON.stringify({ lastFailureHash: hash })}\n`, 'utf8');
}

const VOLATILE_DURATION_RE = /\b\d+(?:\.\d+)?\s*(?:µs|us|ms|s)\b/g;

function normalizeForHash(summary: string): string {
  return summary.replace(VOLATILE_DURATION_RE, '<dur>');
}

function clearLastFailureHash(statePath: string | null): void {
  if (statePath === null) return;
  try {
    fs.rmSync(statePath, { force: true });
  } catch {
    // Ignore cleanup errors.
  }
}

function defaultRunCheck(repoRoot: string): { exitCode: number; output: string } {
  const r = spawnSync('npm', ['run', 'check'], {
    cwd: repoRoot,
    encoding: 'utf8',
    shell: process.platform === 'win32',
    timeout: 55_000,
  });
  if (r.error) throw r.error;
  return {
    exitCode: r.status ?? 1,
    output: `${r.stdout ?? ''}\n${r.stderr ?? ''}`,
  };
}

export function runCheckOnStop(stdin: string, env: Record<string, string | undefined> = {}, deps: CheckOnStopDeps = {}, argv: string[] = []): AgyHookResult {
  try {
    const raw = parseJsonObject(stdin);
    const via = parseVia(argv);
    if (via === 'claude' && 'cursor_version' in raw) return agyAllow();
    const harness = detectHarness(via, raw);
    const sessionId = str(raw.conversationId) || str(raw.session_id) || str(raw.conversation_id) || str(raw.sessionId);
    if (shouldSkipStop(harness, raw, sessionId)) {
      return agyAllow();
    }

    const roots = Array.isArray(raw.workspace_roots) ? raw.workspace_roots : [];
    const base = str(raw.cwd) || str(roots[0]) || str(raw.workspaceRoot) || str(env.CLAUDE_PROJECT_DIR) || str(env.CURSOR_PROJECT_DIR) || process.cwd();
    const repoRoot = findRepoRoot(base);
    const statePath = stopStateFilePath(repoRoot, sessionId);
    const runCheck = deps.runCheck ?? defaultRunCheck;
    const result = runCheck(repoRoot);
    if (result.exitCode === 0) {
      clearLastFailureHash(statePath);
      return agyAllow();
    }

    const lines = result.output
      .split(/\r?\n/)
      .map((l) => l.trimEnd())
      .filter((l) => l.trim() !== '')
      .slice(0, MAX_FAILING_LINES)
      .map((l) => sanitizeErrorMessage(l));

    const summary = lines.length > 0 ? lines.join('\n') : 'npm run check exited non-zero.';
    const failureHash = createHash('sha256').update(normalizeForHash(summary)).digest('hex');
    if (readLastFailureHash(statePath) === failureHash) {
      return agyAllow();
    }
    writeLastFailureHash(statePath, failureHash);
    const reason = `npm run check failed (first ${lines.length} lines; REQ-HRN-009):\n${summary}`;
    if (harness === 'agy') return agyStopContinue(reason);
    if (harness === 'cursor') return { exitCode: 0, stdout: `${JSON.stringify({ followup_message: reason })}\n`, stderr: '' };
    return { exitCode: 0, stdout: `${JSON.stringify({ decision: 'block', reason })}\n`, stderr: '' };
  } catch (e) {
    return { exitCode: 0, stdout: '', stderr: `check-on-stop: ${sanitizeErrorMessage(e)}\n` };
  }
}

export function main(
  argv: string[],
  env: Record<string, string | undefined>,
  readStdin: () => string,
  write: (s: string) => void,
  writeErr: (s: string) => void,
): number {
  try {
    const res = runCheckOnStop(readStdin(), env, {}, argv);
    write(res.stdout);
    writeErr(res.stderr);
    return res.exitCode;
  } catch (e) {
    writeErr(`check-on-stop: ${sanitizeErrorMessage(e)}\n`);
    return 0;
  }
}

if (import.meta.main) {
  process.exitCode = main(
    process.argv.slice(2),
    process.env,
    () => fs.readFileSync(0, 'utf8'),
    (s) => process.stdout.write(s),
    (s) => process.stderr.write(s),
  );
}
