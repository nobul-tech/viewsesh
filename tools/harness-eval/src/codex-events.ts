// RFC-0023. The CLI's final turn and the receiver's handback are independent signals.
type Receipt = { receiver: string; briefReceived: boolean; final: string | null; expectedFinal: string };
type Result = { complete: boolean; reason?: string };
type Stream = { stdout: string; exitCode: number | null; expectedFinal: string; child?: Receipt };
type Item = {
  type: string;
  text?: string;
  severity?: string;
  tool?: string;
  receiver_thread_ids?: string[];
  agents_states?: Record<string, { status: string; message: string }>;
  status?: string;
};
type Event = { type: string; item?: Item };

function incomplete(reason: string): Result {
  return { complete: false, reason };
}

function events(stdout: string): Event[] {
  try {
    const lines: Event[] = stdout
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line));
    return lines.every((e) => typeof e?.type === 'string' && (!e.type.startsWith('item.') || typeof e.item?.type === 'string')) ? lines : [];
  } catch {
    return [];
  }
}

function completed(events: Event[], type: string): Item[] {
  return events.flatMap((e) => (e.type === 'item.completed' && e.item?.type === type ? [e.item] : []));
}

export function classifyCodexStream({ stdout, exitCode, expectedFinal, child }: Stream): Result {
  return classify(events(stdout), exitCode, expectedFinal, child);
}

function classify(stream: Event[], exitCode: number | null, expectedFinal: string, child?: Receipt): Result {
  if (exitCode !== 0) return incomplete('Codex did not exit cleanly');
  if (!stream.length) return incomplete('Empty or malformed Codex events');
  if (stream.at(-1)?.type !== 'turn.completed' || stream.filter((e) => e.type === 'turn.completed').length !== 1)
    return incomplete('Missing or ambiguous terminal event');
  if (stream.some((e) => e.type === 'turn.failed' || e.type === 'error' || (e.item?.type === 'error' && e.item.severity !== 'warning')))
    return incomplete('Codex reported an error');
  if (!expectedFinal || completed(stream, 'agent_message').at(-1)?.text !== expectedFinal) return incomplete('Missing or incorrect final message');
  const calls = completed(stream, 'collab_tool_call');
  if (calls.some((i) => i.status !== 'completed')) return incomplete('Failed collaboration call');
  if (!child) return calls.length ? incomplete('Unexpected collaboration call') : { complete: true };
  const spawns = calls.filter((i) => i.tool === 'spawn_agent');
  if (spawns.length !== 1) return incomplete('Expected one completed spawn');
  if (
    !child.receiver ||
    !calls.every((i) => Array.isArray(i.receiver_thread_ids) && i.receiver_thread_ids.length === 1 && i.receiver_thread_ids[0] === child.receiver)
  ) {
    return incomplete('Missing or mismatched child receiver');
  }
  if (!child.briefReceived) return incomplete('Child did not receive the brief');
  if (!child.expectedFinal || child.final !== child.expectedFinal) return incomplete('Missing or incorrect child result');
  return { complete: true };
}

// Take the result only from the CLI's wait event for the thread observed at the provider.
export function checkChild(stdout: string, exitCode: number | null, expectedFinal: string, receipt: Omit<Receipt, 'final'>) {
  const stream = events(stdout);
  const calls = completed(stream, 'collab_tool_call');
  const failedSpawn = calls.length === 1 && calls[0].tool === 'spawn_agent' && calls[0].status === 'failed' && calls[0].receiver_thread_ids?.length === 0;
  const ordered = stream.filter((e) => e.type === 'item.completed' && (e.item?.type === 'agent_message' || e.item?.type === 'collab_tool_call'));
  const [spawn, wait, reply] = ordered;
  if (
    !failedSpawn &&
    (ordered.length !== 3 || calls.length !== 2 || spawn.item?.tool !== 'spawn_agent' || wait.item?.tool !== 'wait' || reply.item?.type !== 'agent_message')
  ) {
    return { result: incomplete('Expected one child spawn, matching wait and parent reply in order'), failedSpawn };
  }
  const states = wait?.item?.agents_states;
  const keys = Object.keys(states ?? {});
  const state = keys.length === 1 && keys[0] === receipt.receiver ? states?.[receipt.receiver] : undefined;
  const final = state?.status === 'completed' ? state.message : null;
  const result = classify(stream, exitCode, expectedFinal, { ...receipt, final });
  return { result, failedSpawn };
}

export function evaluateCodexMarkers(request: string, required: Record<string, string>) {
  const missing = Object.keys(required).filter((name) => !required[name] || !request.includes(required[name]));
  return { missing, actions: missing.map((name) => 'Read ' + name + ' and verify its body before continuing.') };
}
