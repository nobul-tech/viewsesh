// Requirement traceability check and generator (RFC-0000, RFC-0008 REQ-BLD-037 to 042).

import path from 'node:path';
import { fileURLToPath } from 'node:url';

export type RfcStatus = 'Proposed' | 'Accepted' | 'Implemented' | 'Rejected' | 'Superseded';

export type FindingCode = 'REQ-BLD-037' | 'REQ-BLD-038' | 'REQ-BLD-039' | 'REQ-BLD-040' | 'REQ-BLD-041';

export type Finding = {
  code: FindingCode;
  message: string;
  action: string;
};

export type TestIdMatch = {
  id: string;
  file: string;
  line: number;
};

export type TraceOptions = {
  root: string;
  check?: boolean;
  write?: boolean;
};

export type TraceResult = {
  exitCode: 0 | 1 | 2 | 3;
  findings: Finding[];
  untestedAccepted: string[];
  markdown: string;
  stdout: string;
  stderr: string;
};

export type CliIo = {
  stdout?: (text: string) => void;
  stderr?: (text: string) => void;
};

export function scanTestFile(_source: string, _filePath: string): TestIdMatch[] {
  return [];
}

export function runTrace(_options: TraceOptions): TraceResult {
  return {
    exitCode: 3,
    findings: [],
    untestedAccepted: [],
    markdown: '',
    stdout: '',
    stderr: 'trace: not implemented\n',
  };
}

export function runCli(_argv: readonly string[], io?: CliIo): number {
  const err = io?.stderr ?? ((text: string) => process.stderr.write(text));
  err('trace: not implemented\n');
  return 3;
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = runCli(process.argv.slice(2));
}
