// PostToolUse format, lint and decisions/principles reminder hook
// (RFC-0005 REQ-HRN-008, 012, 028, 044, 273).

import type { AgyHookResult } from './agy-hook.ts';

export interface FormatOnEditDeps {
  runBiome?: (repoRoot: string, filePath: string) => string[];
  runMarkdownLint?: (repoRoot: string, filePath: string) => string[];
}

export function runFormatOnEdit(_stdin: string, _env?: Record<string, string | undefined>, _deps?: FormatOnEditDeps): AgyHookResult {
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
