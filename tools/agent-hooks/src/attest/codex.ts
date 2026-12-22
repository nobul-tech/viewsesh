// Manual Codex attestation (REQ-HCD-007, RFC-0007). Only the thread ID
// comes from Codex. Track declarations independently of their values.

import { hasUnsafeTrailerChars } from './trailers.ts';

type CodexTrailers = { ok: true; block: string; warning?: string } | { ok: false; error: string };

const OS = `${process.platform}-${process.arch}`;
const CODEX_VERSION = /^codex\/\d+(?:\.\d+)*(?:[-+][A-Za-z0-9]+(?:[.+-][A-Za-z0-9]+)*)?$/;
const MODEL_ID = /^[A-Za-z0-9][A-Za-z0-9_-]*(?:\.\d[A-Za-z0-9_-]*)*$/;

/** Build the entire trailer block or report all bad fields without echoing their contents. */
export function formatCodexTrailers(env: NodeJS.ProcessEnv): CodexTrailers {
  const harness = env.VIEWSESH_AGENT_HARNESS;
  const model = env.VIEWSESH_AGENT_MODEL;
  const effort = env.VIEWSESH_AGENT_EFFORT;
  const role = env.VIEWSESH_AGENT_ROLE ?? 'session';
  const agent = env.VIEWSESH_AGENT_AGENT;
  const ci = env.CI?.trim().toLowerCase();
  const runEnv = env.VIEWSESH_AGENT_ENV ?? (ci && ci !== '0' && ci !== 'false' ? 'ci' : 'local');
  const observed = env.CODEX_THREAD_ID;
  const declared = env.VIEWSESH_AGENT_SESSION;
  const session = observed ?? declared;

  const errors: string[] = [];
  for (const val of [harness, model, effort, role, agent, runEnv, observed, declared]) {
    if (val !== undefined && hasUnsafeTrailerChars(val)) {
      errors.push('remove control, semicolon, or bidi/invisible characters from attestation environment variables');
      break;
    }
  }
  if (!harness || !CODEX_VERSION.test(harness)) errors.push('set VIEWSESH_AGENT_HARNESS to codex/<version>');
  if (!model || !MODEL_ID.test(model) || model.toLowerCase() === 'auto') {
    errors.push('set VIEWSESH_AGENT_MODEL to the session model ID');
  }
  if (!session || !/^[A-Za-z0-9._-]{16,}$/.test(session) || session.includes('..')) {
    errors.push(observed === undefined ? 'set VIEWSESH_AGENT_SESSION to the full session ID' : 'use a session with a valid CODEX_THREAD_ID');
  }
  if (effort !== undefined && !/^[a-z]+$/.test(effort)) errors.push('set VIEWSESH_AGENT_EFFORT to a reasoning level or remove it');
  if (!['local', 'cloud', 'ci'].includes(runEnv)) errors.push('set VIEWSESH_AGENT_ENV to local, cloud or ci');
  if (role !== 'session' && role !== 'subagent') errors.push('set VIEWSESH_AGENT_ROLE to session or subagent');
  if (agent !== undefined && (role !== 'subagent' || !/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(agent))) {
    errors.push('set VIEWSESH_AGENT_AGENT to a mission ID with VIEWSESH_AGENT_ROLE=subagent or remove it');
  } else if (agent !== undefined && session !== undefined && agent.toLowerCase() === session.toLowerCase()) {
    errors.push('set VIEWSESH_AGENT_AGENT to a child ID distinct from the parent session or remove it');
  }
  if (errors.length) return { ok: false, error: 'Missing or invalid Codex provenance. Before retrying, ' + errors.join(', then ') + '.' };

  const self = ['harness', 'model'];
  const parts = ['v=1', `harness=${harness}`, `model=${model}`];
  if (effort !== undefined) {
    parts.push(`effort=${effort}`);
    self.push('effort');
  }
  parts.push(`env=${runEnv}`, `os=${OS}`, `role=${role}`);
  if (env.VIEWSESH_AGENT_ENV !== undefined) self.push('env');
  if (env.VIEWSESH_AGENT_ROLE !== undefined) self.push('role');
  if (agent !== undefined) {
    parts.push(`agent=${agent}`);
    self.push('agent');
  }
  if (observed === undefined) self.push('session');
  parts.push(`self=${self.join(',')}`);
  const block = `Assisted-by: codex:${model}\nAgent-Session: ${session}\nAgent-Attestation: ${parts.join('; ')}`;
  if (observed !== undefined && declared !== undefined && observed !== declared) {
    return { ok: true, block, warning: 'Using CODEX_THREAD_ID. Correct or remove the conflicting VIEWSESH_AGENT_SESSION fallback.' };
  }
  return { ok: true, block };
}
