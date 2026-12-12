// README supported-platform check (RFC-0008 REQ-BLD-067).

import type { CheckResult } from './types.ts';

export type CliIo = { stdout?: (text: string) => void; stderr?: (text: string) => void };

export function checkReadmePlatforms(_root: string): CheckResult {
  return { findings: [{ req: 'STUB', path: '', message: 'not implemented' }], checked: [] };
}

export function runCli(_argv: readonly string[], _io?: CliIo): number {
  return 3;
}
