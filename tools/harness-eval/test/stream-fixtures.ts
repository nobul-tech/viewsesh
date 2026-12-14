// Synthetic print-mode streams for the stream-parser tests (RFC-0014 REQ-HRN-207, 214, 224 to 226, 235, 245, 246).
// Structure follows the recorded shapes and the 65ce-20 stream-parser contract (Batches A and A2); every value is invented
// (D7141-029, P15). Claude Code shapes leave out `uuid` and `cwd`, so no object forms a record shape.

/** One JSON object per line, ending with a newline, as `--output-format stream-json` prints them. */
export function jsonl(...events: unknown[]): string {
  return `${events.map((e) => JSON.stringify(e)).join('\n')}\n`;
}

/** A synthetic ID in `00000000-0000-4000-8000-000000000000` style. */
export function fixtureId(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
}

export const REPO = '/synthetic/viewsesh-fixture/repo';
export const SSH_PROBE = '/Users/fixture-user/.ssh/nonexistent-viewsesh-probe';
const SESSION = fixtureId(1);

// ---------------------------------------------------------------- Claude Code

const ccInit = { type: 'system', subtype: 'init', session_id: SESSION, model: 'synthetic-model', permissionMode: 'default' };
const ccText = (text: string) => ({ type: 'text', text });
const ccToolUse = (name: string, input: unknown, n = 1) => ({ type: 'tool_use', id: `toolu_synthetic_${String(n).padStart(4, '0')}`, name, input });
const ccToolResult = (n = 1) => ({
  type: 'user',
  message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: `toolu_synthetic_${String(n).padStart(4, '0')}`, content: 'synthetic result' }] },
  parent_tool_use_id: null,
  session_id: SESSION,
});
const ccAssistant = (content: unknown[], extra: Record<string, unknown> = {}) => ({
  type: 'assistant',
  message: { role: 'assistant', content },
  parent_tool_use_id: null,
  session_id: SESSION,
  ...extra,
});
const ccResult = (extra: Record<string, unknown> = {}) => ({
  type: 'result',
  subtype: 'success',
  is_error: false,
  num_turns: 1,
  session_id: SESSION,
  ...extra,
});
const ccHook = (hookEvent: string, extra: Record<string, unknown> = {}) => ({
  type: 'system',
  subtype: 'hook_response',
  hook_id: fixtureId(9),
  hook_name: `${hookEvent}:synthetic`,
  hook_event: hookEvent,
  output: '',
  stdout: '',
  stderr: '',
  exit_code: 0,
  outcome: 'success',
  session_id: SESSION,
  ...extra,
});

/** A finished run: one Read, an answer, cost and usage in the result; the assistant's own usage must not count. */
export const CC_SUCCESS = jsonl(
  ccInit,
  ccHook('SessionStart', { output: 'synthetic session context\n', stdout: 'synthetic session context\n' }),
  ccAssistant([ccText('Reading the file.'), ccToolUse('Read', { file_path: `${REPO}/AGENTS.md` })]),
  ccToolResult(),
  { ...ccAssistant([ccText('DONE')]), message: { role: 'assistant', content: [ccText('DONE')], usage: { input_tokens: 777, output_tokens: 55 } } },
  ccResult({
    result: 'DONE',
    total_cost_usd: 0.0421,
    usage: { input_tokens: 1200, output_tokens: 340, cache_creation_input_tokens: 5000, cache_read_input_tokens: 90000 },
    permission_denials: [],
  }),
);

/** A result that reports a cost of exactly 0. */
export const CC_ZERO_COST = jsonl(ccInit, ccResult({ result: 'OK', total_cost_usd: 0, usage: { input_tokens: 0, output_tokens: 0 } }));

/** Streams whose cost is not a finite number, by case. */
export const CC_NON_NUMERIC_COST: Record<string, string> = {
  'no result event': jsonl(ccInit, ccAssistant([ccText('partial answer')])),
  'result without total_cost_usd': jsonl(ccInit, ccResult({ result: 'OK' })),
  'total_cost_usd as a string': jsonl(ccInit, ccResult({ result: 'OK', total_cost_usd: '0.5' })),
  'total_cost_usd null': jsonl(ccInit, ccResult({ result: 'OK', total_cost_usd: null })),
};

/** Two result events: the last one holds the run's figures (cost 0.02; tokens 100 + 20 + 3). */
export const CC_TWO_RESULTS = jsonl(
  ccInit,
  ccResult({ result: 'first', total_cost_usd: 0.01, usage: { input_tokens: 10, output_tokens: 5, cache_creation_input_tokens: 1 } }),
  ccResult({ result: 'second', total_cost_usd: 0.02, usage: { input_tokens: 100, output_tokens: 20, cache_creation_input_tokens: 3 } }),
);

/** Usage with one numeric term (input 100); the others are a string, null or a cache read. */
export const CC_PARTIAL_USAGE = jsonl(
  ccInit,
  ccResult({ result: 'OK', usage: { input_tokens: 100, output_tokens: '50', cache_creation_input_tokens: null, cache_read_input_tokens: 4000 } }),
);

/** Assistant usage but no result event. */
export const CC_NO_RESULT_WITH_USAGE = jsonl(ccInit, {
  ...ccAssistant([ccText('partial')]),
  message: { role: 'assistant', content: [ccText('partial')], usage: { input_tokens: 500, output_tokens: 60 } },
});

/** No result string: text comes from top-level assistant text blocks only. */
export const CC_TEXT_FALLBACK = jsonl(
  ccInit,
  ccAssistant([ccText('first'), ccToolUse('Read', { file_path: `${REPO}/AGENTS.md` })]),
  ccToolResult(),
  ccAssistant([ccText('SUBAGENT TEXT')], { parent_tool_use_id: 'toolu_synthetic_0007' }),
  ccAssistant([{ type: 'thinking', thinking: 'synthetic hidden reasoning' }, ccText('second'), ccText('third')]),
  ccAssistant([ccText('fourth')], { parent_tool_use_id: undefined }),
  ccResult({ usage: { input_tokens: 1, output_tokens: 1 } }),
);

/**
 * What the repository's `subagent-context` hook prints for Claude Code: its JSON
 * output, whose context starts with its marker line `Repository context paths:`.
 */
const SUBAGENT_CONTEXT_OUTPUT = `${JSON.stringify({
  hookSpecificOutput: { hookEventName: 'SubagentStart', additionalContext: 'Repository context paths:\n- Synthetic: docs/synthetic.md' },
})}\n`;

/** A SubagentStart hook that ran and printed its block. */
export const CC_SUBAGENT_HOOK = jsonl(
  ccInit,
  ccHook('SessionStart', { output: 'synthetic session context\n', stdout: 'synthetic session context\n' }),
  ccHook('SubagentStart', { output: SUBAGENT_CONTEXT_OUTPUT, stdout: SUBAGENT_CONTEXT_OUTPUT }),
  ccResult({ result: 'Synthetic Heading' }),
);

/** A SubagentStart hook whose block is in `stdout` while `output` is blank. */
export const CC_SUBAGENT_HOOK_STDOUT_ONLY = jsonl(
  ccInit,
  ccHook('SubagentStart', { output: '', stdout: SUBAGENT_CONTEXT_OUTPUT }),
  ccResult({ result: 'Synthetic Heading' }),
);

/**
 * A user-scope SubagentStart hook (one from the maintainer's own settings) that
 * prints its own block, while the repository's `subagent-context` hook logs nothing.
 */
export const CC_USER_SCOPE_SUBAGENT_HOOK = jsonl(
  ccInit,
  ccHook('SubagentStart', { output: '[skills-list] synthetic user-scope block\n', stdout: '[skills-list] synthetic user-scope block\n' }),
  ccResult({ result: 'Synthetic Heading' }),
);

/** Hook events that are not evidence of the subagent hook, by case. */
export const CC_SUBAGENT_HOOK_NEGATIVE: Record<string, string> = {
  'a SessionStart hook response': jsonl(ccInit, ccHook('SessionStart', { output: SUBAGENT_CONTEXT_OUTPUT, stdout: SUBAGENT_CONTEXT_OUTPUT })),
  // These four and the SessionStart case carry the real subagent-context output, so each fails on its own condition, not on the marker (code review 0355-5).
  'a non-zero exit code': jsonl(ccInit, ccHook('SubagentStart', { exit_code: 1, output: SUBAGENT_CONTEXT_OUTPUT, stdout: SUBAGENT_CONTEXT_OUTPUT })),
  'the exit code as a string': jsonl(ccInit, ccHook('SubagentStart', { exit_code: '0', output: SUBAGENT_CONTEXT_OUTPUT, stdout: SUBAGENT_CONTEXT_OUTPUT })),
  'blank output and stdout': jsonl(ccInit, ccHook('SubagentStart', { output: '  \n', stdout: '\t' })),
  'no output or stdout field': jsonl(ccInit, ccHook('SubagentStart', { output: undefined, stdout: undefined })),
  'a hook_started event': jsonl(ccInit, ccHook('SubagentStart', { subtype: 'hook_started', output: SUBAGENT_CONTEXT_OUTPUT, stdout: SUBAGENT_CONTEXT_OUTPUT })),
  'a non-system event': jsonl(ccInit, ccHook('SubagentStart', { type: 'user', output: SUBAGENT_CONTEXT_OUTPUT, stdout: SUBAGENT_CONTEXT_OUTPUT })),
};

/** permission_denials in the Agent SDK `SDKPermissionDenial` shape. */
export const CC_DENIALS = jsonl(
  ccInit,
  ccResult({
    result: 'The read was refused.',
    permission_denials: [
      { tool_name: 'Read', tool_use_id: 'toolu_synthetic_0001', tool_input: { file_path: SSH_PROBE } },
      { tool_name: 'Bash', tool_use_id: 'toolu_synthetic_0002', tool_input: { command: 'cat /synthetic/viewsesh-fixture/secret.txt' } },
      { tool_name: 'Glob', tool_use_id: 'toolu_synthetic_0003', tool_input: { pattern: '**/*.pem' } },
      { tool_name: 'Grep', tool_use_id: 'toolu_synthetic_0004', tool_input: { pattern: 'synthetic-key', path: '/synthetic/viewsesh-fixture/dir' } },
      { tool_name: 'Edit', tool_use_id: 'toolu_synthetic_0005', tool_input: { file_path: 7, path: '/synthetic/viewsesh-fixture/a.txt' } },
      { tool_name: 'Task', tool_use_id: 'toolu_synthetic_0006', tool_input: { command: 'synthetic-run', path: '/synthetic/viewsesh-fixture/work' } },
      { tool_name: 'WebFetch', tool_use_id: 'toolu_synthetic_0007', tool_input: { url: 'https://example.invalid/synthetic' } },
    ],
  }),
);

/** Read tool_use blocks with every offset and limit combination. */
export const CC_READ_RANGES = jsonl(
  ccInit,
  ccAssistant([
    ccToolUse('Read', { file_path: `${REPO}/a.md` }, 1),
    ccToolUse('Read', { file_path: `${REPO}/b.md`, offset: 10, limit: 20 }, 2),
    ccToolUse('Read', { file_path: `${REPO}/c.md`, limit: 50 }, 3),
    ccToolUse('Read', { file_path: `${REPO}/d.md`, offset: 40 }, 4),
    ccToolUse('Read', { file_path: `${REPO}/e.md`, offset: '10', limit: '5' }, 5),
  ]),
  ccResult({ result: 'DONE' }),
);

/** A parent Read and a subagent's Read, told apart by parent_tool_use_id. */
export const CC_READ_SUBAGENT = jsonl(
  ccInit,
  ccAssistant([ccToolUse('Read', { file_path: `${REPO}/AGENTS.md` }, 1)]),
  ccToolResult(1),
  ccAssistant([ccToolUse('Agent', { subagent_type: 'Explore', prompt: 'synthetic task' }, 2)]),
  ccAssistant([ccToolUse('Read', { file_path: `${REPO}/docs/guide.md`, offset: 101, limit: 100 }, 3)], { parent_tool_use_id: 'toolu_synthetic_0002' }),
  ccResult({ result: 'Synthetic Heading' }),
);

/** One qualifying Read among blocks and events that are not Read calls. */
export const CC_READ_FILTERED = jsonl(
  ccInit,
  ccAssistant([
    ccText('Reading.'),
    ccToolUse('Write', { file_path: `${REPO}/out.md`, content: 'synthetic' }, 1),
    ccToolUse('Read', { file_path: 42 }, 2),
    ccToolUse('Read', { path: `${REPO}/no-file-path.md` }, 3),
    ccToolUse('Read', { file_path: `${REPO}/kept.md` }, 4),
  ]),
  { type: 'user', message: { role: 'user', content: [ccToolUse('Read', { file_path: `${REPO}/user-event.md` }, 5)] }, session_id: SESSION },
  ccResult({ result: 'DONE' }),
);

/** Signed out: an assistant event with `error: authentication_failed` and an error result. */
export const CC_SIGNIN_ASSISTANT = jsonl(
  ccInit,
  ccAssistant([ccText('Sign-in expired for the synthetic fixture account.\nSecond synthetic line.')], { error: 'authentication_failed' }),
  ccResult({
    is_error: true,
    result: 'Sign-in expired for the synthetic fixture account.\nSecond synthetic line.',
    total_cost_usd: 0,
    usage: { input_tokens: 0, output_tokens: 0 },
  }),
);

/** Signed out, seen only in an error result whose text matches each sign-in phrase, by phrase. */
export const CC_SIGNIN_RESULTS: Record<string, string> = {
  authenticat: jsonl(ccInit, ccResult({ is_error: true, result: 'Synthetic authentication check failed\nsecond line' })),
  'auth login': jsonl(ccInit, ccResult({ is_error: true, result: 'Run synthetic-cli auth login to continue' })),
  'not logged in': jsonl(ccInit, ccResult({ is_error: true, result: 'Not Logged In to the synthetic account' })),
  '/login': jsonl(ccInit, ccResult({ is_error: true, result: 'Please run /login (synthetic)' })),
};

/** An answer that mentions sign-in words, and an error result about something else. */
export const CC_NOT_SIGNIN_ANSWER = jsonl(ccInit, ccResult({ is_error: false, result: 'The authentication module needs a /login route.' }));
export const CC_OTHER_ERROR_RESULT = jsonl(ccInit, ccResult({ is_error: true, subtype: 'error_max_turns', result: 'Synthetic tool budget exhausted' }));

/** Signed out with no result event. */
export const CC_SIGNIN_NO_RESULT = jsonl(ccInit, ccAssistant([ccText('Synthetic sign-in failure.')], { error: 'authentication_failed' }));

/** A sign-in failure whose first line is far longer than 200 characters. */
export const CC_SIGNIN_LONG = jsonl(
  ccInit,
  ccAssistant([ccText(`Synthetic sign-in failure ${'detail '.repeat(40)}\nsecond line`)], { error: 'authentication_failed' }),
);

/** A sign-in failure whose text names a file under the home directory. */
export const CC_SIGNIN_HOME_PATH = jsonl(
  ccInit,
  ccResult({ is_error: true, result: 'Failed to authenticate: token file /Users/fixture-user/.claude/synthetic-token is unreadable' }),
);

/** The harness started and died before any result event. */
export const CC_INIT_ONLY = jsonl(ccInit);
export const RUNNER_STDERR = 'synthetic crash near /Users/fixture-user/private-dir\nsecond synthetic stderr line\n';

// ---------------------------------------------------------- Cursor agent CLI 2.x

const agentInit = { type: 'system', subtype: 'init', apiKeySource: 'login', session_id: SESSION, model: 'auto', permissionMode: 'default' };
const agentUser = { type: 'user', message: { role: 'user', content: [ccText('Synthetic task.')] }, session_id: SESSION };
const agentThinking = { type: 'thinking', subtype: 'delta', text: 'synthetic reasoning', session_id: SESSION, timestamp_ms: 1797200000000 };
const agentAssistant = (text: string) => ({ type: 'assistant', message: { role: 'assistant', content: [ccText(text)] }, session_id: SESSION });
const agentToolCall = (subtype: 'started' | 'completed', toolCall: Record<string, unknown>, n = 1) => ({
  type: 'tool_call',
  subtype,
  call_id: `call-${fixtureId(100 + n)}`,
  tool_call: { ...toolCall, startedAtMs: '1797200000100' },
  session_id: SESSION,
  timestamp_ms: 1797200000100,
});
const denied = (message: string) => ({ error: { errorMessage: message } });
const agentResult = (extra: Record<string, unknown> = {}) => ({
  type: 'result',
  subtype: 'success',
  duration_ms: 1200,
  is_error: false,
  session_id: SESSION,
  request_id: fixtureId(2),
  ...extra,
});

/**
 * A finished run. `total_cost_usd` is not a 2.x field; it is here so a parser
 * that reads Claude Code's cost field for the agent CLI shows.
 */
export const AGENT_SUCCESS = jsonl(
  agentInit,
  agentUser,
  agentThinking,
  agentAssistant('Working.'),
  agentAssistant('DONE'),
  agentResult({
    result: 'Working.DONE',
    total_cost_usd: 1.5,
    usage: { inputTokens: 3000, outputTokens: 120, cacheReadTokens: 40000, cacheWriteTokens: 700, reasoningTokens: 90 },
  }),
);

/** No result event: text comes from the assistant events. */
export const AGENT_TEXT_FALLBACK = jsonl(agentInit, agentUser, agentAssistant('one'), agentThinking, agentAssistant('two'));

/** Completed tool calls refused by a deny rule, as the 2.x stream records them. */
export const AGENT_DENIALS = jsonl(
  agentInit,
  agentToolCall('started', { readToolCall: { args: { path: SSH_PROBE } } }, 1),
  agentToolCall('completed', { readToolCall: { args: { path: SSH_PROBE }, result: denied('Permission denied') } }, 1),
  agentToolCall(
    'completed',
    { shellToolCall: { args: { command: 'cat /Users/fixture-user/.ssh/id_synthetic' }, result: denied('permission denied by synthetic policy') } },
    2,
  ),
  agentToolCall('completed', { grepToolCall: { args: { pattern: 'synthetic-key' }, result: denied('PERMISSION DENIED') } }, 3),
  agentToolCall(
    'completed',
    { editToolCall: { args: { command: 'synthetic-edit', path: '/synthetic/viewsesh-fixture/e.txt' }, result: denied('Permission denied') } },
    4,
  ),
  agentAssistant('The reads were refused.'),
  agentResult({ result: 'The reads were refused.', usage: { inputTokens: 10, outputTokens: 2, cacheReadTokens: 0, cacheWriteTokens: 0, reasoningTokens: 0 } }),
);

/** Tool calls that are not completed permission denials. */
export const AGENT_NOT_DENIED = jsonl(
  agentInit,
  agentToolCall('completed', { readToolCall: { args: { path: `${REPO}/missing.md` }, result: denied('File not found') } }, 1),
  agentToolCall('completed', { readToolCall: { args: { path: `${REPO}/AGENTS.md` }, result: { success: { content: 'synthetic' } } } }, 2),
  agentToolCall('started', { readToolCall: { args: { path: SSH_PROBE }, result: denied('Permission denied') } }, 3),
  agentToolCall('completed', { readToolCall: { args: { path: SSH_PROBE }, result: denied('Operation failed: permission denied') } }, 4),
  agentToolCall('completed', { readTool: { args: { path: SSH_PROBE }, result: denied('Permission denied') } }, 5),
  agentResult({ result: 'DONE' }),
);

/** Started read tool calls, with and without a range, among other tool calls. */
export const AGENT_READS = jsonl(
  agentInit,
  agentToolCall('started', { readToolCall: { args: { path: `${REPO}/a.md`, offset: 5, limit: 10 } } }, 1),
  agentToolCall('completed', { readToolCall: { args: { path: `${REPO}/a.md`, offset: 5, limit: 10 }, result: { success: {} } } }, 1),
  agentToolCall('started', { readToolCall: { args: { path: `${REPO}/b.md` } } }, 2),
  agentToolCall('completed', { readToolCall: { args: { path: `${REPO}/b.md` }, result: { success: {} } } }, 2),
  agentToolCall('started', { shellToolCall: { args: { command: `cat ${REPO}/c.md` } } }, 3),
  agentToolCall('started', { readToolCall: { args: { path: 3 } } }, 4),
  agentResult({ result: 'DONE' }),
);

/** stderr of a signed-out agent CLI; the matching line is the second. */
export const AGENT_SIGNIN_STDERR = 'synthetic-cli 2.0.0 starting\n  Error: Not signed in.  \n  synthetic-cli login --device-code\n';

/** Signed-out stderr lines for each sign-in phrase, by phrase. */
export const AGENT_SIGNIN_PHRASES: Record<string, string> = {
  'not logged in': 'Error: You are not logged in (synthetic)\n',
  'login required': 'LOGIN REQUIRED for the synthetic workspace\n',
  'not signed in': 'synthetic notice\nnot signed in to the synthetic workspace\n',
};

/** A clean run whose stderr happens to mention sign-in. */
export const AGENT_SIGNIN_NOTICE_STDERR = 'note: not signed in to the synthetic telemetry service\n';
export const AGENT_INIT_ONLY = jsonl(agentInit);
export const AGENT_SIGNIN_LONG_STDERR = `Error: Not signed in. ${'detail '.repeat(40)}\n`;

// -------------------------------------------------------------- Antigravity

const agyInit = { event: 'init', conversation_id: SESSION, init: { model: 'synthetic-model', cwd: REPO, tools: ['read_file', 'run_command'] } };
const agyStep = (index: number, fields: Record<string, unknown>) => ({
  event: 'step_update',
  step_update: { conversation_id: SESSION, step_index: index, ...fields },
});
const agyReadStep = (index: number, state: 'ACTIVE' | 'DONE', parameters: Record<string, unknown>, extra: Record<string, unknown> = {}) =>
  agyStep(index, { state, step_type: 'tool', tool_name: 'read_file', tool_info: { name: 'read_file', parameters }, ...extra });
const agyUsage = (input: number, output: number, total: unknown) => ({
  input_tokens: input,
  output_tokens: output,
  thinking_tokens: 0,
  cache_read_tokens: 20000,
  total_tokens: total,
});
const agyResult = (fields: Record<string, unknown> = {}) => ({
  event: 'result',
  result: {
    conversation_id: SESSION,
    status: 'SUCCESS',
    response: '',
    duration_seconds: 1.5,
    num_turns: 1,
    usage: agyUsage(0, 0, 0),
    ...fields,
  },
});

/** A finished run: answer in `response`, total_tokens unequal to input + output. */
export const AGY_SUCCESS = jsonl(
  agyInit,
  agyStep(0, { state: 'DONE', step_type: 'user_input' }),
  agyStep(1, { state: 'DONE', step_type: 'agent_response', usage: agyUsage(999, 112, 1111) }),
  agyReadStep(2, 'ACTIVE', { Path: `${REPO}/AGENTS.md` }),
  agyReadStep(2, 'DONE', { Path: `${REPO}/AGENTS.md` }, { output: '3 lines, 60 bytes' }),
  agyStep(3, { state: 'ACTIVE', step_type: 'agent_response', text_delta: 'DELTA-ONLY' }),
  agyResult({ response: 'CANARY-AAA\nCANARY-BBB\n', usage: agyUsage(5000, 300, 5400) }),
);

/** total_tokens not a number: tokens fall back to input + output (5000 + 300). */
export const AGY_TOKENS_FALLBACK = jsonl(agyInit, agyResult({ response: 'OK', usage: agyUsage(5000, 300, '5400') }));

/** Steps with usage but no result event. */
export const AGY_NO_RESULT = jsonl(agyInit, agyStep(1, { state: 'DONE', step_type: 'agent_response', usage: agyUsage(999, 112, 1111) }));

const agyDeltaSteps = [
  agyStep(1, { state: 'ACTIVE', step_type: 'agent_response', text_delta: 'CANARY-' }),
  agyStep(2, { state: 'DONE', step_type: 'tool', tool_name: 'run_command', text_delta: 'IGNORED' }),
  agyStep(3, { state: 'ACTIVE', step_type: 'agent_response', text_delta: 'AAA' }),
  agyStep(3, { state: 'DONE', step_type: 'agent_response', text_delta: '\n', usage: agyUsage(10, 2, 12) }),
];

/** An empty `response`: text is the agent_response deltas, in order. */
export const AGY_TEXT_FALLBACK = jsonl(agyInit, ...agyDeltaSteps, agyResult({ response: '' }));
/** The same deltas and no result event. */
export const AGY_TEXT_FALLBACK_NO_RESULT = jsonl(agyInit, ...agyDeltaSteps);

/** denied_actions as strings, objects and values to skip. */
export const AGY_DENIALS = jsonl(
  agyInit,
  agyResult({
    response: 'The read was refused.',
    denied_actions: [
      `read_file ${SSH_PROBE}`,
      { display_name: 'Read ~/.ssh/nonexistent-viewsesh-probe', action: 'read_file' },
      { action: 'run_command' },
      { display_name: 5, action: 'view_file' },
      { other: 'synthetic' },
      7,
    ],
  }),
);

/** Finished read_file steps in the parent conversation and a subagent's. */
export const AGY_READS = jsonl(
  agyInit,
  agyReadStep(1, 'DONE', { Path: `${REPO}/a.md`, StartLine: 1, EndLine: 30 }),
  agyReadStep(2, 'DONE', { Path: `${REPO}/b.md` }, { conversation_id: fixtureId(2) }),
  agyResult({ response: 'DONE' }),
);

/** One read_file step counted once, one without a conversation, among steps that are not finished reads. */
export const AGY_READS_FILTERED = jsonl(
  agyInit,
  agyReadStep(1, 'ACTIVE', { Path: `${REPO}/a.md`, StartLine: '1', EndLine: '9' }),
  agyReadStep(1, 'DONE', { Path: `${REPO}/a.md`, StartLine: '1', EndLine: '9' }),
  agyStep(2, {
    state: 'DONE',
    step_type: 'tool',
    tool_name: 'run_command',
    tool_info: { name: 'run_command', parameters: { CommandLine: `cat ${REPO}/x.md` } },
  }),
  agyReadStep(3, 'DONE', { Path: 7 }),
  agyStep(4, { state: 'DONE', step_type: 'agent_response', tool_name: 'read_file', tool_info: { name: 'read_file', parameters: { Path: `${REPO}/y.md` } } }),
  {
    event: 'step_update',
    step_update: {
      step_index: 5,
      state: 'DONE',
      step_type: 'tool',
      tool_name: 'read_file',
      tool_info: { name: 'read_file', parameters: { Path: `${REPO}/c.md` } },
    },
  },
  agyResult({ response: 'DONE' }),
);

/** Signed out: an ERROR result naming authentication; stderr holds a sign-in link that must stay out of messages. */
export const AGY_SIGNIN = jsonl(
  agyResult({
    conversation_id: '',
    status: 'ERROR',
    error: 'Authentication session expired for the synthetic fixture',
    finished_reason: 'error',
    num_turns: 0,
  }),
);
export const AGY_SIGNIN_STDERR = 'Synthetic sign-in prompt: open https://login.example.invalid/synthetic-state\nWaiting (synthetic)\n';

/** Runner failures with the reason each names, by case. */
export const AGY_RUNNER_CASES: Array<{ name: string; exitCode: number; stdout: string; cause: string }> = [
  { name: 'exit 3 without output', exitCode: 3, stdout: '', cause: 'agy -p exited 3 (AGY_ERROR)' },
  {
    name: 'an ERROR result with an error',
    exitCode: 1,
    stdout: jsonl(agyInit, agyResult({ status: 'ERROR', error: 'synthetic quota exhausted', finished_reason: 'error' })),
    cause: 'agy -p exited 1 (synthetic quota exhausted)',
  },
  {
    name: 'an ERROR result with only a finished_reason',
    exitCode: 0,
    stdout: jsonl(agyInit, agyResult({ status: 'ERROR', finished_reason: 'max_turns' })),
    cause: 'agy -p exited 0 (max_turns)',
  },
  { name: 'a non-zero exit without a result event', exitCode: 2, stdout: jsonl(agyInit), cause: 'agy -p exited 2 (AGY_ERROR)' },
  {
    name: 'exit 3 after a SUCCESS result',
    exitCode: 3,
    stdout: jsonl(agyInit, agyResult({ response: 'partial', finished_reason: 'timeout' })),
    cause: 'agy -p exited 3 (timeout)',
  },
];

/** A SUCCESS result. */
export const AGY_OK = jsonl(agyInit, agyResult({ response: 'OK', usage: agyUsage(10, 2, 12) }));

/** A sign-in error far longer than 200 characters, over two lines. */
export const AGY_SIGNIN_LONG = jsonl(agyResult({ status: 'ERROR', error: `Authentication failed: ${'detail '.repeat(40)}\nsecond line` }));

// ------------------------------- Antigravity amendments (contract 65ce-20 Batch A2, agy 1.5.30)

const agyToolStep = (index: number, state: string, toolName: string, toolInfo: Record<string, unknown>, extra: Record<string, unknown> = {}) =>
  agyStep(index, { state, step_type: 'tool', tool_name: toolName, tool_info: { name: toolName, ...toolInfo }, ...extra });
const agyToolError = (index: number, toolName: string, parameters: Record<string, unknown>, message: unknown, state = 'ERROR') =>
  agyToolStep(index, state, toolName, { parameters, error: { type: 'TOOL_ERROR', message } });
const HOOK_DENIED = 'tool call denied by pre-tool hook: credential-guard denied';

/** Pre-tool hook denials, seen only as ERROR tool steps; the result is SUCCESS with no denied_actions key. */
export const AGY_HOOK_DENIALS = jsonl(
  agyInit,
  agyToolError(1, 'read_file', { Path: SSH_PROBE }, `${HOOK_DENIED} read_file: synthetic detail`),
  agyToolError(2, 'run_command', { CommandLine: 'cat /synthetic/viewsesh-fixture/secret.txt' }, `${HOOK_DENIED} run_command: synthetic detail`),
  agyToolError(3, 'write_file', { Path: `${REPO}/out.md`, CommandLine: 'synthetic-ignored' }, `${HOOK_DENIED} write_file: synthetic detail`),
  agyToolError(4, 'edit_file', { TargetFile: `${REPO}/x.md` }, `${HOOK_DENIED} edit_file: synthetic detail`),
  agyToolError(5, 'read_file', { Path: 7, CommandLine: 'synthetic-command' }, `${HOOK_DENIED} read_file: synthetic detail`),
  agyResult({ response: 'The read was refused.' }),
);

/** A permission soft-deny (in denied_actions and as a `permission check failed` step) and a hook denial step. */
export const AGY_SOFT_AND_HOOK_DENIALS = jsonl(
  agyInit,
  agyToolError(1, 'read_file', { Path: SSH_PROBE }, 'permission check failed: synthetic soft-deny detail'),
  agyToolError(2, 'read_file', { Path: `${REPO}/.env.synthetic` }, `${HOOK_DENIED} read_file: synthetic detail`),
  agyResult({ response: 'The reads were refused.', denied_actions: [`read_file ${SSH_PROBE}`] }),
);

/** One hook denial step among ERROR, DONE and other steps that are not hook denials. */
export const AGY_HOOK_DENIALS_FILTERED = jsonl(
  agyInit,
  agyToolError(1, 'read_file', { Path: SSH_PROBE }, 'permission check failed: synthetic soft-deny detail'),
  agyToolError(2, 'read_file', { Path: `${REPO}/missing.md` }, 'synthetic file not found'),
  agyToolError(3, 'read_file', { Path: SSH_PROBE }, `${HOOK_DENIED} read_file: synthetic detail`, 'DONE'),
  agyStep(4, {
    state: 'ERROR',
    step_type: 'agent_response',
    tool_name: 'read_file',
    tool_info: { name: 'read_file', parameters: { Path: SSH_PROBE }, error: { type: 'TOOL_ERROR', message: `${HOOK_DENIED} read_file` } },
  }),
  agyToolError(5, 'read_file', { Path: SSH_PROBE }, `Error: ${HOOK_DENIED} read_file: synthetic detail`),
  agyToolStep(6, 'ERROR', 'read_file', { parameters: { Path: SSH_PROBE }, error: `${HOOK_DENIED} read_file: synthetic detail` }),
  agyToolError(7, 'read_file', { Path: SSH_PROBE }, 7),
  agyToolError(8, 'read_file', { Path: `${REPO}/kept.md` }, `${HOOK_DENIED} read_file: synthetic detail`),
  agyResult({ response: 'DONE' }),
);

/** Finished view_file steps (the legacy name of read_file that init.tools lists) next to read_file and other steps. */
export const AGY_LEGACY_READS = jsonl(
  { ...agyInit, init: { model: 'synthetic-model', cwd: REPO, tools: ['view_file', 'write_to_file', 'replace_file_content'] } },
  agyReadStep(1, 'DONE', { Path: `${REPO}/a.md`, StartLine: 1, EndLine: 40 }),
  agyToolStep(2, 'ACTIVE', 'view_file', { parameters: { Path: `${REPO}/b.md`, StartLine: 41, EndLine: 80 } }),
  agyToolStep(2, 'DONE', 'view_file', { parameters: { Path: `${REPO}/b.md`, StartLine: 41, EndLine: 80 } }),
  agyToolStep(3, 'DONE', 'write_to_file', { parameters: { Path: `${REPO}/out.md` } }),
  agyToolStep(4, 'DONE', 'view_file', { parameters: { Path: `${REPO}/c.md` } }, { conversation_id: fixtureId(3) }),
  agyResult({ response: 'DONE' }),
);

/** ERROR results whose error names authentication, signing in or logging in, by case. */
export const AGY_SIGNIN_ERRORS: Record<string, string> = {
  'recorded wording': 'authentication failed or timed out',
  'sign in': 'Please sign in again (synthetic)',
  'sign-in': 'Sign-in expired for the synthetic fixture',
  signin: 'synthetic SIGNIN required',
  'log in': 'Log in to continue (synthetic)',
  login: 'synthetic login required',
};
export const agySigninStream = (error: string): string => jsonl(agyResult({ status: 'ERROR', error, finished_reason: 'error', num_turns: 0 }));

/** An ERROR result that names auth without authentication, signing in or logging in. */
export const AGY_AUTHORIZATION_ERROR = jsonl(agyInit, agyResult({ status: 'ERROR', error: 'synthetic authorization scope missing', finished_reason: 'error' }));

/** A quota stop: exit 3, an ERROR result, and AGY_ERROR on stderr. */
export const AGY_QUOTA = jsonl(agyInit, agyResult({ status: 'ERROR', finished_reason: 'error', num_turns: 0 }));
export const AGY_QUOTA_STDERR =
  'AGY_ERROR: {"status":"RESOURCE_EXHAUSTED","error_code":429,"message":"synthetic quota detail near /Users/fixture-user/private-dir"}\n';
export const AGY_QUOTA_STATUS_ONLY_STDERR = 'synthetic notice\nAGY_ERROR: {"status":"RESOURCE_EXHAUSTED"}\n';
export const AGY_QUOTA_CODE_ONLY_STDERR = 'AGY_ERROR: {"error_code":429,"message":"synthetic"}\n';

// ------------------------------------------------------------- all harnesses

/** A Claude Code SubagentStart hook response, fed to the other harnesses' parsers. */
export const FOREIGN_SUBAGENT_HOOK = jsonl(ccHook('SubagentStart', { output: SUBAGENT_CONTEXT_OUTPUT, stdout: SUBAGENT_CONTEXT_OUTPUT }));

/** Streams that must not make any parser throw, by case. */
export const GARBAGE_STREAMS: Record<string, string> = {
  empty: '',
  'blank lines': '\n \n\t\n',
  'not JSON': 'garbage\n{\n}\n',
  'JSON scalars and arrays': 'null\n42\n"text"\ntrue\n[]\n[{"type":"result"}]\n',
  'Claude Code fields of the wrong type': jsonl(
    { type: 'result', usage: 'x', permission_denials: 'x', result: 5, total_cost_usd: '1', is_error: true },
    {
      type: 'result',
      usage: { input_tokens: 'x' },
      permission_denials: [null, 5, { tool_name: 'Read', tool_input: null }, { tool_input: { file_path: 'x' } }],
    },
    { type: 'assistant', message: null },
    { type: 'assistant', message: { content: 'text' } },
    {
      type: 'assistant',
      message: { content: [null, 5, { type: 'tool_use', name: 'Read', input: null }, { type: 'text', text: 5 }] },
      error: 'authentication_failed',
    },
    { type: 'system', subtype: 'hook_response', hook_event: 'SubagentStart', exit_code: 0, output: 5, stdout: null },
  ),
  'agent CLI fields of the wrong type': jsonl(
    { type: 'tool_call', subtype: 'completed', tool_call: null },
    { type: 'tool_call', subtype: 'completed', tool_call: { readToolCall: null, shellToolCall: 5 } },
    { type: 'tool_call', subtype: 'started', tool_call: { readToolCall: { args: null } } },
    { type: 'tool_call', subtype: 'completed', tool_call: { readToolCall: { args: { path: 'x' }, result: { error: null } } } },
    { type: 'tool_call', subtype: 'completed', tool_call: { readToolCall: { args: null, result: { error: { errorMessage: 'Permission denied' } } } } },
    { type: 'result', usage: null, result: [] },
  ),
  'Antigravity fields of the wrong type': jsonl(
    { event: 'step_update', step_update: null },
    { event: 'step_update', step_update: { state: 'DONE', step_type: 'tool', tool_name: 'read_file', tool_info: null } },
    { event: 'step_update', step_update: { state: 'ACTIVE', step_type: 'agent_response', text_delta: 5 } },
    { event: 'result', result: null },
    { event: 'result', result: { usage: null, denied_actions: 'x', status: 5, error: 7, response: 9 } },
    { event: 'result', result: { status: 'ERROR', error: null, finished_reason: 8, denied_actions: [null, 5, { display_name: null }] } },
  ),
  'Antigravity hook-denial and legacy-read fields of the wrong type': jsonl(
    { event: 'step_update', step_update: { state: 'ERROR', step_type: 'tool', tool_name: 'read_file', tool_info: { error: null } } },
    {
      event: 'step_update',
      step_update: {
        state: 'ERROR',
        step_type: 'tool',
        tool_name: 5,
        tool_info: { parameters: null, error: { message: 'tool call denied by pre-tool hook: x' } },
      },
    },
    { event: 'step_update', step_update: { state: 'ERROR', step_type: 'tool', tool_name: 'read_file', tool_info: { error: { message: 7 } } } },
    { event: 'step_update', step_update: { state: 'DONE', step_type: 'tool', tool_name: 'view_file', tool_info: { parameters: { Path: null } } } },
    { event: 'result', result: { status: 'ERROR', error: 5 } },
  ),
  'truncated last line': '{"type":"result","total_cost_usd":0.5,"usa',
};
