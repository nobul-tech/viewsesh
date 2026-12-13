// Public API and main command dispatcher for @viewsesh/cli (RFC-0001 REQ-CLI-001..028; RFC-0013 REQ-CLI-100..113; agents/rules/cli.md CLI-1..6).

import type { BuildFlavour, Platform } from '@viewsesh/core';
import type { LocationCheckDeps } from './location.ts';
import { EXIT_CODE, type ExitCode } from './output.ts';

export * from './library.ts';
export * from './location.ts';
export * from './output.ts';

export const CLI_VERSION = '0.0.0';
export const JSONL_SCHEMA_VERSION = 1 as const;

export interface CliIo {
  readonly stdout: (text: string) => void;
  readonly stderr: (text: string) => void;
  readonly stdoutIsTTY: boolean;
  readonly stderrIsTTY: boolean;
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly cwd: string;
  readonly homedir: string;
  readonly platform: Platform;
  readonly flavour?: BuildFlavour;
  readonly version?: string;
  readonly buildHash?: string;
  readonly locationDeps?: LocationCheckDeps;
  readonly targetSchemaVersion?: number;
  readonly now?: () => Date;
}

/**
 * Executes a `viewsesh` CLI invocation over `@viewsesh/core` with strict exit-code precedence, stream discipline, hostile-text escaping, and RFC-0013 location/logging guards (REQ-CLI-001..028, REQ-CLI-100..113, CLI-1..6).
 *
 * @pre `argv` holds command-line arguments after the executable and script name; optional `io` overrides streams, TTY flags, env, paths, and probes for deterministic testing.
 * @post Parses arguments before opening any log file, enforces `--raw` terminal refusal (`exit 2`, zero output), applies RFC-0013 location guards, routes results to stdout and diagnostics/errors to stderr, appends log path on non-0/non-2 exits, and returns the resolved `ExitCode`.
 * @undefinedBehaviour Never throws uncaught exceptions; unexpected internal failures log and return `EXIT_CODE.FAILURE` (`1`).
 */
export async function runCli(_argv: readonly string[], _io?: Partial<CliIo>): Promise<ExitCode> {
  return EXIT_CODE.FAILURE;
}
