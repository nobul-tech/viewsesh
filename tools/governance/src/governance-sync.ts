// Unified governance derived index compiler and verifier (RFC-0040 REQ-GOV-052, REQ-GOV-070 to REQ-GOV-076).
// Typed no-op stub for TDD Commit 1 (RED phase); full implementation lands in Commit 2.

export type OutputStatus = 'written' | 'unchanged' | 'drifted' | 'missing' | 'skipped';

export type GovernanceSyncOutputRecord = {
  bytes: number;
  file: string;
  status: OutputStatus;
};

export type GovernanceSyncWarning = {
  code: string;
  file: string;
  message: string;
};

export type GovernanceSyncDiagnostic = {
  code: string;
  file: string;
  fix: string;
  line: number | null;
  message: string;
};

export type GovernanceSyncJsonEnvelope = {
  command: 'governance:sync';
  diagnostics: GovernanceSyncDiagnostic[];
  exitCode: 0 | 1 | 2 | 3;
  mode: 'write' | 'check';
  ok: boolean;
  outputs: GovernanceSyncOutputRecord[];
  schemaVersion: 1;
  warnings: GovernanceSyncWarning[];
};

export type GovernanceSyncFsOps = {
  writeExclusive?: (filePath: string, content: string) => void;
  rename?: (oldPath: string, newPath: string) => void;
  unlink?: (filePath: string) => void;
  sleepSync?: (ms: number) => void;
};

export type GovernanceSyncOptions = {
  root: string;
  check?: boolean;
  json?: boolean;
  fsOps?: GovernanceSyncFsOps;
};

export type GovernanceSyncResult = {
  envelope: GovernanceSyncJsonEnvelope;
  exitCode: 0 | 1 | 2 | 3;
  stdout: string;
  stderr: string;
  compiled: {
    activeDecisionsMd: string;
    governanceIndexJson: string;
    rfcIndexJson: string;
    rfcSummaryMd: string;
  } | null;
};

export type CliIo = {
  stdout?: (text: string) => void;
  stderr?: (text: string) => void;
};

export const OUTPUT_FILES = [
  'docs/engineering/active-decisions.md',
  'docs/engineering/governance-index.json',
  'docs/engineering/rfc-index.json',
  'docs/engineering/rfc-summary.md',
] as const;

export const ACTIVE_DECISIONS_WARN_BYTES = 204_800;
export const RFC_SUMMARY_MAX_CHARS = 40_000;
export const RFC_SUMMARY_MAX_ROW_CHARS = 1_000;

export function runGovernanceSync(options: GovernanceSyncOptions): GovernanceSyncResult {
  const envelope: GovernanceSyncJsonEnvelope = {
    command: 'governance:sync',
    diagnostics: [],
    exitCode: 3,
    mode: options.check ? 'check' : 'write',
    ok: false,
    outputs: [],
    schemaVersion: 1,
    warnings: [],
  };
  return {
    envelope,
    exitCode: 3,
    stdout: options.json ? `${JSON.stringify(envelope, null, 2)}\n` : '',
    stderr: '',
    compiled: null,
  };
}

export function runCli(argv: readonly string[], io?: CliIo, _fsOps?: GovernanceSyncFsOps): number {
  const out = io?.stdout ?? ((text: string) => process.stdout.write(text));
  if (argv.includes('--json')) {
    const envelope: GovernanceSyncJsonEnvelope = {
      command: 'governance:sync',
      diagnostics: [],
      exitCode: 3,
      mode: argv.includes('--check') ? 'check' : 'write',
      ok: false,
      outputs: [],
      schemaVersion: 1,
      warnings: [],
    };
    out(`${JSON.stringify(envelope, null, 2)}\n`);
  }
  return 3;
}

if (import.meta.main) {
  process.exitCode = runCli(process.argv.slice(2));
}
