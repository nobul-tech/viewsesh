// Dependency and toolchain pin age gate (`npm run ci:dependency-gate`):
// RFC-0008 REQ-BLD-130, REQ-BLD-131, REQ-BLD-081; RFC-0004 REQ-SEC-166; D717a-013, D717a-014, D40ff-008.

export interface GateDeps {
  fetch?: typeof globalThis.fetch;
  now?: () => Date;
  sleep?: (ms: number) => Promise<void>;
  stdout?: (text: string) => void;
  stderr?: (text: string) => void;
}
export interface GateOptions {
  repo: string;
  base: string;
  head: string;
  prBody?: string;
  prAuthor?: string;
  env?: NodeJS.ProcessEnv;
}
export interface GateResult {
  exitCode: 0 | 1 | 2;
  violations: string[];
  checkedNpm: number;
  checkedPins: number;
}

export async function runDependencyGate(_opts: GateOptions, _deps?: GateDeps): Promise<GateResult> {
  return { exitCode: 99 as unknown as 0, violations: ['not implemented'], checkedNpm: -1, checkedPins: -1 };
}

export async function main(_argv: string[], _cwd?: string, _env?: NodeJS.ProcessEnv, _deps?: GateDeps): Promise<number> {
  return 99;
}
