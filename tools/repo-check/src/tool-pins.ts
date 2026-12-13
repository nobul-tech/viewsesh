// Single-source toolchain pins and approvedPackages check (RFC-0008 REQ-BLD-132, D717a-013, D40ff-008).

import type { CheckResult } from './types.ts';

export type CliIo = { stdout?: (text: string) => void; stderr?: (text: string) => void };
export type ActionStepRef = { file: string; ownerRepo: string; sha: string; withVersion?: string };

export function isSafeEvalRecordPath(_rel: string | undefined): _rel is string {
  return false;
}

export function parseWorkflowActionUses(_file: string, _yamlText: string): { refs: ActionStepRef[]; errors: string[] } {
  return { refs: [], errors: [] };
}

export function checkToolPins(_root: string): CheckResult {
  return { findings: [{ req: 'STUB', path: '', message: 'not implemented' }], checked: [] };
}

export function runCli(_argv: readonly string[], _io?: CliIo): number {
  return 99;
}
