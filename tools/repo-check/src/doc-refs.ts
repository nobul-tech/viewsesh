// Reference integrity checker for check:refs and audit:refs (RFC-0040 REQ-GOV-050, REQ-GOV-055, REQ-GOV-080 to REQ-GOV-086).
// Typed no-op stub for TDD Commit 1 (RED phase); full implementation lands in Commit 2.

import path from 'node:path';
import { fileURLToPath } from 'node:url';

export type DocRefSeverity = 'error' | 'warning';

export type DocRefActiveWaiver = {
  file: string;
  line: number;
  reason: string;
  token: string;
};

export type DocRefFinding = {
  file: string;
  fix: string;
  found: string;
  line: number;
  retest: string;
  rule: string;
  severity: DocRefSeverity;
  token: string;
};

export type DocRefsJsonEnvelope = {
  activeWaivers: DocRefActiveWaiver[];
  blockingCount: number;
  command: 'check:refs' | 'audit:refs';
  filesScanned: number;
  filesSkippedBinary: number;
  findings: DocRefFinding[];
  schemaVersion: 1;
  strict: boolean;
  warningCount: number;
};

export type DocRefsOptions = {
  root: string;
  all?: boolean;
  files?: readonly string[];
  staged?: boolean;
  diff?: string;
  strict?: boolean;
  json?: boolean;
};

export type DocRefsResult = {
  envelope: DocRefsJsonEnvelope;
  exitCode: 0 | 1 | 2 | 3;
  stdout: string;
  stderr: string;
};

export type CliIo = {
  stdout?: (text: string) => void;
  stderr?: (text: string) => void;
};

export const ACTIVE_TEXT_MAX_BYTES = 1_048_576; // 1 MiB
export const DECISIONS_MAX_BYTES = 4_194_304; // 4 MiB
export const DECISIONS_WARN_BYTES = 768_000; // 750 KiB

export function sanitizeDiagnosticText(text: string, _redactPaths?: readonly string[]): string {
  return text;
}

export function formatFindingText(_finding: DocRefFinding): string {
  return '';
}

export function runDocRefs(options: DocRefsOptions): DocRefsResult {
  const envelope: DocRefsJsonEnvelope = {
    activeWaivers: [],
    blockingCount: -1,
    command: options.all === true ? 'audit:refs' : 'check:refs',
    filesScanned: 0,
    filesSkippedBinary: 0,
    findings: [],
    schemaVersion: 1,
    strict: Boolean(options.strict),
    warningCount: 0,
  };
  return {
    envelope,
    exitCode: 3,
    stdout: '',
    stderr: '',
  };
}

export function runCli(_argv: readonly string[], _io?: CliIo): number {
  return 3;
}

if (import.meta.main || (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))) {
  process.exitCode = runCli(process.argv.slice(2));
}
