// `npm run features:check`: verifies every `passing` feature in `docs/features.json`
// has existing, passing tests (RFC-0008 REQ-BLD-049; D40ff-008).
//
// CLI: node tools/features/src/features-check.ts [--root <dir>] [--help]
// Exit codes: 0 clean, 1 findings, 2 usage error, 3 internal error.

export interface FeatureEntry {
  id: string;
  title?: string;
  requirements: string[];
  status: 'passing' | 'failing';
  tests: string[];
  note?: string;
}

export interface FeatureFinding {
  req: 'REQ-BLD-049';
  featureId?: string;
  path: string;
  message: string;
}

export interface TestRunResult {
  code: number;
  output: string;
  durationMs: number;
}

export type TestFileRunner = (absPath: string, root: string) => Promise<TestRunResult>;

export interface CheckFeaturesOptions {
  runTestFile?: TestFileRunner;
  concurrency?: number;
}

export interface CheckFeaturesResult {
  findings: FeatureFinding[];
  passingFeatures: number;
  skippedFailingFeatures: number;
  executedTests: string[];
  durationMs: number;
}

export interface CliStreams {
  stdout: (chunk: string) => void;
  stderr: (chunk: string) => void;
}

export interface MainOptions {
  cwd?: string;
  runTestFile?: TestFileRunner;
  streams?: CliStreams;
}

export async function runNodeTestFile(_absPath: string, _root: string): Promise<TestRunResult> {
  return { code: 99, output: 'not implemented', durationMs: 0 };
}

export async function checkFeatures(_root: string, _options?: CheckFeaturesOptions): Promise<CheckFeaturesResult> {
  return {
    findings: [{ req: 'REQ-BLD-049', featureId: '__stub__', path: '__stub__', message: 'not implemented' }],
    passingFeatures: -1,
    skippedFailingFeatures: -1,
    executedTests: [],
    durationMs: -1,
  };
}

export async function main(_argv: string[], _options?: MainOptions): Promise<number> {
  return 99;
}

if (import.meta.main) {
  process.exitCode = await main(process.argv.slice(2));
}
