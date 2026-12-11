// SessionStart context and attestation hook (RFC-0005 REQ-HRN-010, 012, 044,
// 056, 255, 256, 273, 279; RFC-0007 REQ-HRN-103).

import type { AgyHookResult } from './agy-hook.ts';

export function runSessionContext(_stdin: string, _env?: Record<string, string | undefined>): AgyHookResult {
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
