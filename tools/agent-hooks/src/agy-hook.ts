// Shared Antigravity (`--via agy`) hook payload normalization, protojson output
// builders, and error sanitization (RFC-0005 REQ-HRN-287, 274, 039, 044).

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export interface AgyToolCall {
  id: string;
  name: string;
  args: Record<string, unknown>;
}

export interface NormalizedAgyHookInput {
  harness: 'agy';
  event: string;
  sessionId: string;
  rootSessionId: string;
  cwd: string;
  model: string;
  toolCall: AgyToolCall | null;
  toolName: string;
  toolArgs: Record<string, unknown>;
  filePath: string;
  command: string;
  result: string;
}

export interface AgyHookResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

const SAFE_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
const UNIX_HOME_RE = /(?:\/(?:mnt|cygdrive)\/[A-Za-z])?(?:\/System\/Volumes\/Data)?\/(?:Users|home|var\/home)\/[^\s/\\"'<>`(),;:*?|]+/gi;
const WIN_HOME_RE = /[A-Za-z]:[\\/]Users[\\/][^\s/\\"'<>`(),;:*?|]+/gi;
const UNC_HOME_RE = /\\\\[^\\\s"'/]+(?:\\[^\\\s"'/]+){0,3}\\(?:Users|home)\\[^\s/\\"'<>`(),;:*?|]+/gi;

function isRecord(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function asString(v: unknown): string {
  return typeof v === 'string' ? v : '';
}

export function hasViaAgy(argv: string[]): boolean {
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--via=agy') return true;
    if (argv[i] === '--via' && argv[i + 1] === 'agy') return true;
  }
  return false;
}

export function parseJsonObject(stdin: string): Record<string, unknown> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(stdin);
  } catch {
    throw new Error('malformed hook JSON on stdin');
  }
  if (!isRecord(parsed)) throw new Error('hook input is not a JSON object');
  return parsed;
}

export function normalizeAgyInput(stdin: string): NormalizedAgyHookInput {
  const raw = parseJsonObject(stdin);
  let toolCall: AgyToolCall | null = null;
  if (isRecord(raw.toolCall)) {
    const tc = raw.toolCall;
    toolCall = {
      id: asString(tc.id),
      name: asString(tc.name),
      args: isRecord(tc.args) ? tc.args : {},
    };
  }
  const toolArgs = toolCall?.args ?? {};
  const filePath = asString(toolArgs.Path) || asString(toolArgs.path) || asString(toolArgs.file_path);
  const command = asString(toolArgs.CommandLine) || asString(toolArgs.command);
  return {
    harness: 'agy',
    event: asString(raw.hookEventName),
    sessionId: asString(raw.conversationId),
    rootSessionId: asString(raw.rootConversationId),
    cwd: asString(raw.cwd),
    model: asString(raw.modelName),
    toolCall,
    toolName: toolCall?.name ?? '',
    toolArgs,
    filePath,
    command,
    result: asString(raw.result),
  };
}

export function isSubagent(input: NormalizedAgyHookInput): boolean {
  return input.sessionId !== '' && input.rootSessionId !== '' && input.sessionId !== input.rootSessionId;
}

export function sanitizeErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  let out = raw.replace(/[\r\n\t]+/g, ' ').trim();
  const home = os.homedir();
  if (home !== '') {
    const homeFwd = home.split(path.sep).join('/');
    for (const candidate of new Set([home, homeFwd])) {
      const escaped = candidate.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      out = out.replace(new RegExp(escaped, 'gi'), '<home>');
    }
  }
  out = out.replace(UNC_HOME_RE, '<home>').replace(WIN_HOME_RE, '<home>').replace(UNIX_HOME_RE, '<home>').replace(EMAIL_RE, '<email>');
  if (out.length > 200) out = out.slice(0, 197) + '...';
  return out === '' ? 'unexpected error' : out;
}

export function agyAllow(): AgyHookResult {
  return { exitCode: 0, stdout: '', stderr: '' };
}

export function agyDeny(reason: string): AgyHookResult {
  return {
    exitCode: 0,
    stdout: JSON.stringify({ decision: 'deny', reason }) + '\n',
    stderr: '',
  };
}

export function agyInternalErrorDeny(hookName: string, err: unknown): AgyHookResult {
  const detail = sanitizeErrorMessage(err);
  return agyDeny(
    `${hookName} blocked the tool call due to an internal error (${detail}) (REQ-HRN-274). ` + 'Inspect the hook and run `npm run check` before continuing.',
  );
}

export function agySessionInject(systemMessage: string): AgyHookResult {
  return {
    exitCode: 0,
    stdout: JSON.stringify({ injectSteps: [{ systemMessage }] }) + '\n',
    stderr: '',
  };
}

export function agyPostOverwrite(originalResult: string, addition: string): AgyHookResult {
  const combined = originalResult === '' ? addition : `${originalResult}\n\n${addition}`;
  return {
    exitCode: 0,
    stdout: JSON.stringify({ overwriteResult: combined }) + '\n',
    stderr: '',
  };
}

export function findRepoRoot(start: string): string {
  let dir = path.resolve(start);
  for (;;) {
    if (fs.existsSync(path.join(dir, '.git'))) return dir;
    const up = path.dirname(dir);
    if (up === dir) return path.resolve(start);
    dir = up;
  }
}

export function cleanGitEnv(env: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  return Object.fromEntries(Object.entries(env).filter(([k]) => !/^GIT_/i.test(k)));
}

export function prependEnvPath(env: NodeJS.ProcessEnv, dir: string, delimiter: string = path.delimiter): NodeJS.ProcessEnv {
  const out: NodeJS.ProcessEnv = { ...env };
  const pathKeys = Object.keys(out).filter((k) => /^path$/i.test(k));
  const targetKey = pathKeys[0] ?? 'PATH';
  const existingValues: string[] = [];
  for (const key of pathKeys) {
    const value = out[key];
    if (typeof value === 'string' && value !== '') existingValues.push(value);
    if (key !== targetKey) delete out[key];
  }
  const parts = dir === '' ? existingValues : [dir, ...existingValues];
  if (parts.length > 0 || pathKeys.length > 0) {
    out[targetKey] = parts.join(delimiter);
  }
  return out;
}

function gitRevParsePath(cwd: string, flag: '--git-common-dir' | '--git-dir'): string | null {
  const r = spawnSync('git', ['-C', cwd, 'rev-parse', flag], { env: cleanGitEnv(), encoding: 'utf8' });
  if (r.error || r.status !== 0) return null;
  const out = r.stdout.trim();
  return out === '' ? null : path.resolve(cwd, out);
}

export function gitCommonDir(cwd: string): string | null {
  return gitRevParsePath(cwd, '--git-common-dir');
}

export function gitDir(cwd: string): string | null {
  return gitRevParsePath(cwd, '--git-dir');
}

export function safeSessionFilePath(commonDir: string, conversationId: string): string | null {
  if (!SAFE_ID_RE.test(conversationId) || conversationId.includes('..')) return null;
  const dir = path.resolve(commonDir, 'agent-attestation');
  const file = path.resolve(dir, `${conversationId}.json`);
  if (path.dirname(file) !== dir || path.basename(file) !== `${conversationId}.json`) return null;
  return file;
}
