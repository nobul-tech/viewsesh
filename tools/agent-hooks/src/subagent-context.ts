// SubagentStart context hook stub (RFC-0005 REQ-HRN-255, 056, 025, 012, 044).

import type { AgyHookResult } from './agy-hook.ts';

type Env = Record<string, string | undefined>;

const PROFILES = ['session-commander', 'mission-commander', 'rfc-writer', 'code-agent', 'code-reviewer', 'doc-reviewer', 'researcher'];
export const KNOWN_PROFILES: ReadonlySet<string> = new Set(PROFILES);

export function buildSubagentContext(_agentType?: string, _repoRoot?: string): string {
  return '';
}

export function runSubagentContext(_stdin: string, _env?: Env, _argv?: string[]): AgyHookResult {
  return { exitCode: 0, stdout: '', stderr: '' };
}

export function main(_argv: string[], _env: Env, _readStdin: () => string, _write: (s: string) => void, _writeErr: (s: string) => void): number {
  return 0;
}
