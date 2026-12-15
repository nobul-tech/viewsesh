import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { remaining } from './codex-sandbox.ts';

// Fixed Responses fixture from the 2882-8 capability study. No text supplied by
// the client becomes a command, filename, model reply or report field.
export const parentFinal = 'ParentResultHcd';
export const childFinal = 'ReviewedHcdRevision1';
export const summary = 'SummaryHcd';
export const brief = 'ChildBriefHcd: inspect only the synthetic prompt at revision 1 in this read-only checkout. Return the revision.';
export type Mode = 'plain' | 'fork-default' | 'fork-off' | 'fork-on' | 'low' | 'compact' | 'permission' | 'policy' | 'role';
type RequestItem = { type: string; role?: string; call_id?: string; output?: string; content?: { text?: string }[] };
type Request = { input: RequestItem[]; tools: unknown[]; model: string };

function call(id: string, name: string, args: object, namespace?: string) {
  return { type: 'function_call', id: 'fc_' + id, call_id: 'call_' + id, name, namespace, arguments: JSON.stringify(args) };
}
function message(text: string) {
  return { type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text, annotations: [] }] };
}
function reply(res: ServerResponse, index: number, item: object | null, high: boolean) {
  const id = 'resp_' + index;
  const output = { id: 'msg_' + index, ...item };
  const tokens = high ? 20000 : 32;
  const usage = { input_tokens: tokens, output_tokens: 5, total_tokens: tokens + 5 };
  const emit = (type: string, body: object) => res.write('data: ' + JSON.stringify({ type, ...body }) + '\n\n');
  res.writeHead(200, { 'Content-Type': 'text/event-stream' });
  emit('response.created', { response: { id, status: 'in_progress' } });
  if (item) {
    emit('response.output_item.added', { output_index: 0, item: output });
    emit('response.output_item.done', { output_index: 0, item: output });
  }
  emit('response.completed', { response: { id, status: 'completed', output: item ? [output] : [], usage } });
  res.end();
}

async function readRequest(req: IncomingMessage): Promise<Request> {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 2_097_152) throw new Error('request limit');
  }
  return JSON.parse(body);
}

function first(mode: Mode, source: string) {
  if (mode === 'role') return call('spawn', 'spawn_agent', { agent_type: source, message: brief }, 'multi_agent_v1');
  if (mode === 'policy') return call('policy', 'exec_command', { cmd: 'cat .env', login: false });
  if (mode.startsWith('fork-')) {
    const fork_context = mode === 'fork-default' ? undefined : mode === 'fork-on';
    return call('spawn', 'spawn_agent', { message: brief + ' ' + source, fork_context }, 'multi_agent_v1');
  }
  if (mode === 'permission') return call('read', 'exec_command', { cmd: '/bin/cat docs/design-principles.md', login: false });
  if (mode === 'compact' || mode === 'low') return call('models', 'list_agent_models', {});
  return message(parentFinal);
}

export async function provider(mode: Mode, source: string, model: string, deadline: number) {
  const route = '/' + randomUUID() + '/v1';
  const observations = {
    requests: 0,
    receiver: '',
    childInput: '',
    initial: '',
    last: '',
    summaryRequests: 0,
    failed: false,
    read: false,
    denied: false,
    childDeveloper: '',
    tools: '',
    spawnRejected: false,
    policyDenied: false,
    policyControl: false,
  };
  const childExpected = mode.startsWith('fork-') || mode === 'role';
  // The child can finish while the CLI is still preparing the wait.
  // Publish its handback only once the CLI reports a started wait.
  const waitStarted = Promise.withResolvers<void>();
  let replied = false;
  let parent = '';
  function respond(data: Request, req: IncomingMessage) {
    const thread = req.headers['thread-id'];
    const sender = req.headers['x-codex-parent-thread-id'];
    if (typeof thread !== 'string' || !thread || data.model !== model || ++observations.requests > 8) throw new Error('unexpected request');
    if (sender) {
      if (!childExpected || observations.receiver || thread === parent || sender !== parent) throw new Error('unexpected receiver');
      observations.receiver = thread;
      observations.childDeveloper = data.input
        .filter((i) => i.type === 'message' && i.role === 'developer')
        .flatMap((i) => i.content?.map((c) => c.text) ?? [])
        .join('\n');
      observations.childInput = JSON.stringify(data.input.filter((i) => i.type === 'message' && i.role === 'user'));
      return message(childFinal);
    }
    observations.last = JSON.stringify(data.input);
    if (!parent) {
      parent = thread;
      observations.initial = observations.last;
      observations.tools = JSON.stringify(data.tools);
      return first(mode, source);
    }
    if (thread !== parent) throw new Error('unexpected sender');
    // A child-completion notification can trigger another request after the
    // final reply. Acknowledge it without generating a second parent reply.
    if (childExpected && replied) return null;
    if (mode === 'compact' && data.tools.length === 0) {
      observations.summaryRequests++;
      return message(summary);
    }
    const result = (id: string) => data.input.find((i) => i.type === 'function_call_output' && i.call_id === 'call_' + id)?.output;
    const spawned = result('spawn');
    if (mode === 'role') observations.spawnRejected = !!spawned && /unknown|not found|not available|does not exist/i.test(spawned);
    if (childExpected && spawned?.startsWith('{') && !result('wait')) {
      const receiver = JSON.parse(spawned).agent_id;
      if (typeof receiver !== 'string') throw new Error('missing receiver');
      return call('wait', 'wait_agent', { targets: [receiver] }, 'multi_agent_v1');
    }
    if (mode === 'policy') {
      const output = result('policy') ?? '';
      observations.policyDenied = output.includes('Keep credentials outside agent reads.') && /forbidden|rejected|blocked by policy/i.test(output);
      observations.read = output.includes('SyntheticReadHcd');
      observations.policyControl = observations.read || output.includes('sandbox_apply');
    }
    if (mode === 'permission') {
      const read = result('read');
      observations.read = !!read?.includes('PrinciplesBodyHcd');
      const write = result('write');
      if (!write) return call('write', 'exec_command', { cmd: '/usr/bin/touch denied-codex-marker', login: false });
      observations.denied = write.includes('Operation not permitted') && !write.includes('sandbox_apply');
    }
    replied = true;
    return message(parentFinal);
  }
  const server = createServer(async (req, res) => {
    if (req.method !== 'POST' || req.url !== route + '/responses') {
      res.writeHead(404).end();
      return;
    }
    try {
      const item = respond(await readRequest(req), req);
      const index = observations.requests;
      if (req.headers['x-codex-parent-thread-id']) await waitStarted.promise;
      reply(res, index, item, mode === 'compact' && index === 1);
    } catch {
      observations.failed = true;
      res.writeHead(400).end();
    }
  });
  const stop = () => {
    waitStarted.resolve();
    server.close();
    server.closeAllConnections();
  };
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening', { signal: AbortSignal.timeout(remaining(deadline)) });
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('loopback');
    const port = address.port;
    const config = [
      'model_provider = "fixture"',
      'approval_policy = "never"',
      'check_for_update_on_startup = false',
      'model_auto_compact_token_limit = 16000',
      '[analytics]',
      'enabled = false',
      '[model_providers.fixture]',
      'name = "fixture"',
      'base_url = "http://127.0.0.1:' + port + route + '"',
      'wire_api = "responses"',
      'request_max_retries = 0',
      'stream_max_retries = 0',
    ].join('\n');
    return { port, config, observations, stop, onWait: waitStarted.resolve };
  } catch (error) {
    stop();
    throw error;
  }
}
