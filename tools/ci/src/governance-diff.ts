// Diff-derived five-entity PR transition checker (RFC-0040 REQ-GOV-090 to REQ-GOV-092; D2ffd-005).
// Typed no-op stub for TDD Commit 1; full implementation lands in Commit 2.

import path from 'node:path';
import { fileURLToPath } from 'node:url';

export type ParsedGitRange = { base: string; head: string; dots: '..' | '...' };

export type GovernanceDiffFinding = {
  req: string;
  file: string;
  entity?: string;
  defect: string;
  owner: string;
  action: string;
};

export type GovernanceDiffAuditNotice = {
  req: string;
  file: string;
  decisionId: string;
  message: string;
};

export type GovernanceDiffOptions = {
  root: string;
  range: string;
  prBody: string;
  prAuthorLogin?: string;
  botAuthorsPath?: string;
  draft?: boolean;
};

export type GovernanceDiffResult = {
  ok: boolean;
  exitCode: 0 | 1 | 2 | 3;
  findings: GovernanceDiffFinding[];
  auditNotices: GovernanceDiffAuditNotice[];
  botExemptRevoked: boolean;
  governanceChanged: boolean;
  stdout: string;
  stderr: string;
};

export function parseGitRange(_range: string): ParsedGitRange | null {
  return null;
}

export function isGovernanceOrBotListPath(_relPath: string): boolean {
  return false;
}

export function runGovernanceDiff(_options: GovernanceDiffOptions): GovernanceDiffResult {
  return {
    ok: true,
    exitCode: 0,
    findings: [],
    auditNotices: [],
    botExemptRevoked: false,
    governanceChanged: false,
    stdout: '',
    stderr: '',
  };
}

export function runCli(_argv: readonly string[], _io?: { stdout?: (text: string) => void; stderr?: (text: string) => void }): number {
  return 0;
}

if (import.meta.main || (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))) {
  process.exitCode = runCli(process.argv.slice(2));
}
