// Stop check hook (RFC-0005 REQ-HRN-009, 012, 044, 273).

import type { AgyHookResult } from './agy-hook.ts';

export interface CheckOnStopDeps {
  runCheck?: (repoRoot: string) => { exitCode: number; output: string };
}

export function runCheckOnStop(_stdin: string, _env?: Record<string, string | undefined>, _deps?: CheckOnStopDeps): AgyHookResult {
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
