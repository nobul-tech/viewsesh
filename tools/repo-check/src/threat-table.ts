// Threat-table coverage check (RFC-0004 REQ-SEC-150, REQ-SEC-159).
// Phase 1 RED stub: returns a stub finding and exit code 3 so every
// REQ-SEC-150 and REQ-SEC-159 test fails by assertion (RFC-0008 REQ-BLD-043).

import type { CheckResult } from './types.ts';

/** Writable streams for CLI output injection in tests. */
export type CliIo = { stdout?: (text: string) => void; stderr?: (text: string) => void };

/** Checks every active REQ-SEC ID and every threat row in rfcs/0004-threat-model.md. */
export function checkThreatTable(_root: string): CheckResult {
  return {
    findings: [{ req: 'STUB', path: '', message: 'not implemented' }],
    checked: [],
  };
}

/** CLI entry point supporting --root <dir> and --help. */
export function runCli(_argv: readonly string[], _io?: CliIo): number {
  return 3;
}
