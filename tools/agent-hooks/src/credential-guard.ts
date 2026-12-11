// Antigravity PreToolUse credential-read guard (RFC-0004 REQ-SEC-164;
// RFC-0005 REQ-HRN-273, 274, 044; D7141-064, D40ff-001, D40ff-008).

import type { AgyHookResult } from './agy-hook.ts';

export function matchCredentialPath(_rawPath: string, _env?: Record<string, string | undefined>, _cwd?: string): string | null {
  return null;
}

export function runCredentialGuard(_stdin: string, _env?: Record<string, string | undefined>): AgyHookResult {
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
