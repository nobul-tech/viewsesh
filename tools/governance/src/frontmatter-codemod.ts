// Deterministic RFC YAML frontmatter migration codemod (RFC-0040 REQ-GOV-065; D2ffd-004).
// Typed no-op stub for TDD Commit 1; full implementation lands in Commit 2.

export type ManifestEntry = {
  description: string;
  target: string[];
  requires: string[];
};

export type FrontmatterManifest = {
  schemaVersion: 1;
  rfcs: Record<string, ManifestEntry>;
};

export type DecisionHint = {
  id: string;
  date: string;
  decision: string;
};

export type MigrateRfcResult =
  | {
      ok: true;
      content: string;
      alreadyMigrated: boolean;
      summarySha256Before: string;
      summarySha256After: string;
    }
  | {
      ok: false;
      error: string;
    };

export type SummaryParityResult = {
  ok: boolean;
  beforeHash: string | null;
  afterHash: string | null;
  firstDiffByteOffset: number | null;
};

export type CodemodFileResult = {
  rfc: string;
  file: string;
  status: 'migrated' | 'already-migrated';
  summarySha256Before: string;
  summarySha256After: string;
  parityOk: boolean;
};

export type CodemodOptions = {
  root: string;
  manifestPath?: string;
  dryRun?: boolean;
  check?: boolean;
};

export type CodemodResult = {
  ok: boolean;
  exitCode: 0 | 1 | 2 | 3;
  files: CodemodFileResult[];
  diagnostics: string[];
  stdout: string;
  stderr: string;
};

export type CliIo = {
  stdout?: (text: string) => void;
  stderr?: (text: string) => void;
};

export function hashFromSummary(_content: string | Buffer): string | null {
  return null;
}

export function verifySummaryParity(_before: string | Buffer, _after: string | Buffer): SummaryParityResult {
  return { ok: false, beforeHash: null, afterHash: null, firstDiffByteOffset: null };
}

export function migrateRfcContent(
  _raw: string | Buffer,
  _file: string,
  _manifestEntry: ManifestEntry,
  _options?: { decisions?: ReadonlyMap<string, DecisionHint> },
): MigrateRfcResult {
  return { ok: false, error: 'not implemented' };
}

export function runFrontmatterCodemod(_options: CodemodOptions): CodemodResult {
  return {
    ok: false,
    exitCode: 1,
    files: [],
    diagnostics: ['not implemented'],
    stdout: '',
    stderr: 'not implemented\n',
  };
}

export function runCli(_argv: readonly string[], io?: CliIo): number {
  const err = io?.stderr ?? ((text: string) => process.stderr.write(text));
  err('not implemented\n');
  return 1;
}

if (import.meta.main) {
  process.exitCode = runCli(process.argv.slice(2));
}
