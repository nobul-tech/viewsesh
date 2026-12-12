// Governance file checks for agents/risk-tiers.json (RFC-0015 REQ-PRC-006),
// .github/CODEOWNERS (RFC-0008 REQ-BLD-070) and .github/PULL_REQUEST_TEMPLATE.md
// (RFC-0015 REQ-PRC-005).

import type { CheckResult } from './types.ts';

export type CliIo = { stdout?: (text: string) => void; stderr?: (text: string) => void };

function stub(): CheckResult {
  return { findings: [{ req: 'STUB', path: '', message: 'not implemented' }], checked: [] };
}

export function checkRiskTiers(_root: string): CheckResult {
  return stub();
}

export function checkCodeowners(_root: string): CheckResult {
  return stub();
}

export function checkPrTemplate(_root: string): CheckResult {
  return stub();
}

export function checkGovernanceFiles(_root: string): CheckResult {
  return stub();
}

export function runCli(_argv: readonly string[], _io?: CliIo): number {
  return 3;
}
