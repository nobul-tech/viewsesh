// Automated toolchain pin-bump job (`npm run ci:pin-bump`):
// RFC-0008 REQ-BLD-133; D7141-094, D7141-117, D717a-013, D717a-015, D40ff-008.

export interface PinChange {
  pin: string;
  branch: string;
  title: string;
  from: string;
  to: string;
  record: string;
  securityFix: boolean;
  advisory?: string;
  publishedAt: string;
  eligibleAt: string;
  files: Record<string, string>;
}

export interface PinBumpSkipped {
  pin: string;
  reason: string;
}

export interface PinBumpError {
  pin: string;
  kind: 'checksum-mismatch' | 'http-403-workflows' | 'upstream-error' | 'invalid-config';
  message: string;
  remediation: string;
}

export interface PinBumpResult {
  exitCode: 0 | 1 | 2;
  inactive: boolean;
  changes: PinChange[];
  openedPrs: Array<{ pin: string; branch: string; url: string; action: 'created' | 'updated' }>;
  skipped: PinBumpSkipped[];
  errors: PinBumpError[];
  summaryMarkdown: string;
}

export interface PinBumpPrOp {
  change: PinChange;
  repo: string;
  token: string;
  body: string;
}

export interface PinBumpDeps {
  fetch?: typeof globalThis.fetch;
  now?: () => Date;
  sleep?: (ms: number) => Promise<void>;
  mintToken?: (repo: string, appId: string, privateKey: string, permissions: Record<string, string>) => Promise<string>;
  openOrUpdatePr?: (op: PinBumpPrOp) => Promise<{ url: string; action: 'created' | 'updated' }>;
  writeSummary?: (filePath: string, markdown: string) => void;
  stdout?: (text: string) => void;
  stderr?: (text: string) => void;
}

export interface PinBumpOptions {
  root: string;
  repo?: string;
  dryRun?: boolean;
  env?: NodeJS.ProcessEnv;
}

/** Evaluates toolchain pins and opens or updates one PR per eligible bump (RED stub). */
export async function runPinBump(_opts: PinBumpOptions, _deps?: PinBumpDeps): Promise<PinBumpResult> {
  return { exitCode: 2, inactive: false, changes: [], openedPrs: [], skipped: [], errors: [], summaryMarkdown: '' };
}

/** CLI entry point (RED stub). */
export async function main(_argv: string[], _cwd?: string, _env?: NodeJS.ProcessEnv, _deps?: PinBumpDeps): Promise<number> {
  return 2;
}
