// PreToolUse test-first gate hook (RFC-0005 REQ-HRN-012, 044, 061 to 064, 273).

import type { AgyHookResult } from './agy-hook.ts';

export function runTestFirst(_stdin: string, _env?: Record<string, string | undefined>): AgyHookResult {
  return { exitCode: 1, stdout: '', stderr: '' };
}

export function main(
  _argv: string[],
  _env: Record<string, string | undefined>,
  _readStdin: () => string,
  _write: (s: string) => void,
  _writeErr: (s: string) => void,
): number {
  return 1;
}
