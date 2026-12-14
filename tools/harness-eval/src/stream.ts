// Print-mode stream parsers for live runs: cost, tokens, answer text, hook and denial evidence,
// Read calls, sign-in and runner failures, and the InstructionsLoaded probe log
// (RFC-0014 REQ-HRN-207, 211, 212, 214, 224 to 226, 235, 245, 246).
import fs from 'node:fs';
import type { CliResult, HarnessId } from './scheduled.ts';

type Rec = Record<string, unknown>;
export type HarnessRun = CliResult;
export type ReadCall = { path: string; startLine: number | null; endLine: number | null; scope: string | null };
export type RunError = { cause: string; remediation: string };
export type StreamEvidence = {
  costUsd: number | null;
  totalTokens: number;
  text: string;
  subagentHookLogged: boolean;
  deniedActions: string[];
  readCalls: ReadCall[];
  runError?: RunError;
};

// The temporary repository is gone when the action prints, so the step names a command for a fresh clone (D40ff-008);
// a clone, not a worktree, whose shared .git would let the repository's hooks write into the main checkout.
const runnerFix = (command: string): string =>
  `Run \`${command}\` in a fresh clone at the run's commit (git clone into a temporary directory, then git checkout <commit>), fix what its stderr shows, then re-run npm run harness:live.`;
const CC_RUNNER_FIX = runnerFix("claude -p 'Reply with the word DONE.' --output-format stream-json --verbose");
const AGENT_RUNNER_FIX = runnerFix("agent -p 'Reply with the word DONE.' --output-format stream-json");
const AGY_FIX = 'Inspect AGY_ERROR or the timeout and retry (RFC-0014 "Actions").';
const SIGNIN_FIX: Record<HarnessId, string> = {
  'claude-code':
    'Sign in again with `claude auth login` on the maintainer\'s machine (in CI, check the federation variables of RFC-0014 "Where the tiers run"), then re-run npm run harness:live.',
  cursor: "Sign in with `agent login` on the maintainer's machine, then re-run npm run harness:live.",
  antigravity: "Sign in by running `agy` once in a terminal on the maintainer's machine, then re-run npm run harness:live.",
};
const AGY_QUOTA_CAUSE = 'Antigravity quota exhausted (RESOURCE_EXHAUSTED, 429)';
const AGY_QUOTA_FIX = 'Wait for the Antigravity quota to reset, then re-run npm run harness:live.';
/** The marker line that starts the repository's `subagent-context` hook output (RFC-0005 REQ-HRN-255). */
const SUBAGENT_CONTEXT_MARKER = 'Repository context paths:';
/** A home directory on macOS, Linux or Windows, named as ~ in causes (P11). */
const HOME_DIR_RE = /(?:\/Users\/|\/home\/|[A-Za-z]:[\\/]Users[\\/])[^\\/\s]+/g;
const CC_SIGNIN_RE = /authenticat|auth login|not logged in|\/login/i;
const AGENT_SIGNIN_RE = /not logged in|login required|not signed in/i;
const AGY_SIGNIN_RE = /\b(?:authenticat|sign[\s-]?in|log[\s-]?in)/i;
const AGY_HOOK_DENIAL_PREFIX = 'tool call denied by pre-tool hook:';
/** `read_file` and `view_file`, its legacy name. */
const AGY_READ_TOOLS = new Set(['read_file', 'view_file']);
const MAX_CAUSE = 200;

const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v);
const rec = (v: unknown): Rec => (isRec(v) ? v : {});
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const strOf = (v: unknown): string => (typeof v === 'string' ? v : '');
const sum = (o: Rec, keys: string[]): number => keys.reduce((total, k) => total + (num(o[k]) ?? 0), 0);
const firstString = (o: Rec, keys: string[]): string => keys.map((k) => o[k]).find((v): v is string => typeof v === 'string') ?? '';
const clean = (line: string): string => line.trim().replace(/^error:\s*/i, '');
const firstLine = (s: string): string => clean(s.split(/\r?\n/).find((l) => l.trim() !== '') ?? '');
const runError = (text: string, remediation: string): RunError => {
  const cause = text.replace(HOME_DIR_RE, '~');
  return { cause: cause.length > MAX_CAUSE ? `${cause.slice(0, MAX_CAUSE - 3)}...` : cause, remediation };
};
/** An offset and limit (1-based lines) as an inclusive line range. */
const lineRange = (offset: unknown, limit: unknown) => {
  const [start, count] = [num(offset), num(limit)];
  return { startLine: start, endLine: count === null ? null : (start ?? 1) + count - 1 };
};

/** One JSON object per line; blank, unparsable and non-object lines are skipped. */
function parseLines(stdout: string): Rec[] {
  const out: Rec[] = [];
  for (const line of stdout.split('\n')) {
    const trimmed = line.trim();
    if (trimmed === '') continue;
    try {
      const value: unknown = JSON.parse(trimmed);
      if (isRec(value)) out.push(value);
    } catch {
      // a truncated or non-JSON line carries no evidence
    }
  }
  return out;
}

// Claude Code and the agent CLI 2.x share the assistant event shape.
const scopeOf = (e: Rec): string | null => (typeof e.parent_tool_use_id === 'string' ? e.parent_tool_use_id : null);
const blocks = (e: Rec): Rec[] => arr(rec(e.message).content).filter(isRec);
const textBlocks = (e: Rec): string[] => blocks(e).flatMap((b) => (b.type === 'text' && typeof b.text === 'string' ? [b.text] : []));
const assistantText = (evs: Rec[]): string =>
  evs
    .filter((e) => e.type === 'assistant' && scopeOf(e) === null)
    .flatMap(textBlocks)
    .join('\n');
const withError = (ev: StreamEvidence, err: RunError | undefined): StreamEvidence => (err ? { ...ev, runError: err } : ev);

function parseClaudeCode(evs: Rec[], run: HarnessRun): StreamEvidence {
  const last = evs.filter((e) => e.type === 'result').at(-1);
  const result = rec(last);
  const answer = strOf(result.result);
  const readCalls = evs
    .filter((e) => e.type === 'assistant')
    .flatMap((e) =>
      blocks(e).flatMap((b) => {
        const input = rec(b.input);
        return b.type === 'tool_use' && b.name === 'Read' && typeof input.file_path === 'string'
          ? [{ path: input.file_path, ...lineRange(input.offset, input.limit), scope: scopeOf(e) }]
          : [];
      }),
    );
  const deniedActions = arr(result.permission_denials)
    .filter(isRec)
    .flatMap((d) =>
      typeof d.tool_name === 'string' ? [`${d.tool_name}(${firstString(rec(d.tool_input), ['file_path', 'path', 'command', 'pattern'])})`] : [],
    );
  const subagentHookLogged = evs.some(
    (e) =>
      e.type === 'system' &&
      e.subtype === 'hook_response' &&
      e.hook_event === 'SubagentStart' &&
      e.exit_code === 0 &&
      [e.output, e.stdout].some((v) => strOf(v).includes(SUBAGENT_CONTEXT_MARKER)),
  );
  const authEvent = evs.find((e) => e.type === 'assistant' && e.error === 'authentication_failed');
  let err: RunError | undefined;
  if (authEvent || (result.is_error === true && CC_SIGNIN_RE.test(answer))) {
    const detail = firstLine(authEvent ? textBlocks(authEvent).join('\n') : '') || firstLine(answer);
    err = runError(detail ? `Claude Code sign-in failed: ${detail}` : 'Claude Code sign-in failed', SIGNIN_FIX['claude-code']);
  } else if (!last && run.exitCode !== 0) {
    err = runError(`claude exited ${run.exitCode} without a result event`, CC_RUNNER_FIX);
  }
  const usage = rec(result.usage);
  return withError(
    {
      costUsd: num(result.total_cost_usd),
      totalTokens: sum(usage, ['input_tokens', 'output_tokens', 'cache_creation_input_tokens']),
      text: answer || assistantText(evs),
      subagentHookLogged,
      deniedActions,
      readCalls,
    },
    err,
  );
}

function parseAgentCli(evs: Rec[], run: HarnessRun): StreamEvidence {
  const last = evs.filter((e) => e.type === 'result').at(-1);
  const result = rec(last);
  const toolCalls = (subtype: string): Rec[] => evs.filter((e) => e.type === 'tool_call' && e.subtype === subtype).map((e) => rec(e.tool_call));
  const deniedActions = toolCalls('completed').flatMap((tc) =>
    Object.entries(tc).flatMap(([key, call]) => {
      const kind = /^(\w+)ToolCall$/.exec(key)?.[1];
      const message = strOf(rec(rec(rec(call).result).error).errorMessage);
      return kind && isRec(call) && /^permission denied/i.test(message)
        ? [`${kind.charAt(0).toUpperCase()}${kind.slice(1)}(${firstString(rec(call.args), ['path', 'command'])})`]
        : [];
    }),
  );
  const readCalls = toolCalls('started').flatMap((tc) => {
    const args = rec(rec(tc.readToolCall).args);
    return typeof args.path === 'string' ? [{ path: args.path, ...lineRange(args.offset, args.limit), scope: null }] : [];
  });
  const signInLine = run.exitCode !== 0 ? run.stderr.split(/\r?\n/).find((l) => AGENT_SIGNIN_RE.test(l)) : undefined;
  let err: RunError | undefined;
  if (signInLine !== undefined) err = runError(`agent CLI sign-in failed: ${clean(signInLine)}`, SIGNIN_FIX.cursor);
  else if (!last && run.exitCode !== 0) err = runError(`agent exited ${run.exitCode} without a result event`, AGENT_RUNNER_FIX);
  return withError(
    {
      costUsd: null,
      totalTokens: sum(rec(result.usage), ['inputTokens', 'outputTokens', 'cacheWriteTokens']),
      text: strOf(result.result) || assistantText(evs),
      subagentHookLogged: false,
      deniedActions,
      readCalls,
    },
    err,
  );
}

/** True when an `AGY_ERROR: {...}` line on stderr reports RESOURCE_EXHAUSTED or error code 429. */
const agyQuotaStop = (stderr: string): boolean =>
  stderr.split(/\r?\n/).some((line) => {
    const json = /^AGY_ERROR:\s*(.*)$/.exec(line.trim())?.[1];
    const e = json === undefined ? {} : (parseLines(json)[0] ?? {});
    return e.status === 'RESOURCE_EXHAUSTED' || e.error_code === 429;
  });

function parseAntigravity(evs: Rec[], run: HarnessRun): StreamEvidence {
  const last = evs.filter((e) => e.event === 'result' && isRec(e.result)).at(-1);
  const result = rec(last?.result);
  const usage = rec(result.usage);
  const steps = evs.filter((e) => e.event === 'step_update').map((e) => rec(e.step_update));
  const denial = (d: unknown): string => (typeof d === 'string' ? d : strOf(rec(d).display_name) || strOf(rec(d).action));
  const hookDenials = steps.flatMap((s) => {
    const info = rec(s.tool_info);
    return s.state === 'ERROR' && s.step_type === 'tool' && typeof s.tool_name === 'string' && strOf(rec(info.error).message).startsWith(AGY_HOOK_DENIAL_PREFIX)
      ? [`${s.tool_name}(${firstString(rec(info.parameters), ['Path', 'CommandLine'])})`]
      : [];
  });
  const readCalls = steps.flatMap((s) => {
    const p = rec(rec(s.tool_info).parameters);
    return s.state === 'DONE' && s.step_type === 'tool' && AGY_READ_TOOLS.has(strOf(s.tool_name)) && typeof p.Path === 'string'
      ? [{ path: p.Path, startLine: num(p.StartLine), endLine: num(p.EndLine), scope: strOf(s.conversation_id) || null }]
      : [];
  });
  const error = firstLine(strOf(result.error));
  let err: RunError | undefined;
  if (result.status === 'ERROR' && AGY_SIGNIN_RE.test(error)) {
    err = runError(`Antigravity sign-in failed: ${error}`, SIGNIN_FIX.antigravity);
  } else if (run.exitCode === 3 || result.status === 'ERROR' || (!last && run.exitCode !== 0)) {
    err = agyQuotaStop(run.stderr)
      ? runError(AGY_QUOTA_CAUSE, AGY_QUOTA_FIX)
      : runError(`agy -p exited ${run.exitCode} (${error || firstLine(strOf(result.finished_reason)) || 'AGY_ERROR'})`, AGY_FIX);
  }
  return withError(
    {
      costUsd: null,
      totalTokens: num(usage.total_tokens) ?? sum(usage, ['input_tokens', 'output_tokens']),
      text:
        strOf(result.response) ||
        steps
          .filter((s) => s.step_type === 'agent_response')
          .map((s) => strOf(s.text_delta))
          .join(''),
      subagentHookLogged: false,
      deniedActions: [
        ...arr(result.denied_actions)
          .map(denial)
          .filter((d) => d !== ''),
        ...hookDenials,
      ],
      readCalls,
    },
    err,
  );
}

const PARSERS: Record<HarnessId, (evs: Rec[], run: HarnessRun) => StreamEvidence> = {
  'claude-code': parseClaudeCode,
  cursor: parseAgentCli,
  antigravity: parseAntigravity,
};

/** Evidence from one print-mode run of a harness (stream-json on stdout). */
export function parseHarnessStream(harness: HarnessId, run: HarnessRun): StreamEvidence {
  return PARSERS[harness](parseLines(run.stdout), run);
}

const slashes = (p: string): string => p.replaceAll('\\', '/');

/** The instruction files an InstructionsLoaded hook log names: repository-relative when under the repository, first seen first. */
export function parseInstructionsLog(log: string, repoDir: string): string[] {
  let real = repoDir;
  try {
    real = fs.realpathSync(repoDir);
  } catch {
    // a repository directory that does not exist is matched as given
  }
  const roots = [...new Set([real, repoDir].map((r) => slashes(r).replace(/\/+$/, '')))];
  const seen = new Set<string>();
  for (const e of parseLines(log)) {
    if (typeof e.file_path !== 'string') continue;
    const p = slashes(e.file_path);
    const root = roots.find((r) => p.startsWith(`${r}/`));
    seen.add(root === undefined ? p : p.slice(root.length + 1));
  }
  return [...seen];
}
