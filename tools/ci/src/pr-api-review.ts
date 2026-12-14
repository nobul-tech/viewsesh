// `npm run ci:pr-api-review`: the limited-scope automated pull request
// review through the Anthropic API, RFC-0016 REQ-DLV-070 to REQ-DLV-075
// (D65ce-024). Interface stub for the test-first RED commit: every export of
// the design's module interface is declared with neutral behaviour and no
// logic, so tools/ci/test/pr-api-review.test.ts fails by assertion. The
// implementation replaces each body.

export interface HttpRequest {
  method: string;
  url: string;
  headers: Record<string, string>;
  body?: string;
}

export interface HttpResponse {
  status: number;
  text: string;
}

export interface ReviewIo {
  env: Record<string, string | undefined>;
  /** Main checkout root; repository files are read from here. */
  repoRoot: string;
  http(req: HttpRequest): Promise<HttpResponse>;
  /** Throws when the file is missing. */
  readFile(absPath: string): string;
  /** Appends to the job summary. */
  appendFile(absPath: string, data: string): void;
  stdout(line: string): void;
  stderr(line: string): void;
}

/** GitHub REST JSON, unmodified. */
export interface RawPrData {
  /** GET /repos/{r}/pulls/{n} */
  pr: unknown;
  /** GET /repos/{r}/issues/{n}/comments (all pages) */
  comments: unknown[];
  /** GET /repos/{r}/pulls/{n}/reviews (all pages) */
  reviews: unknown[];
  /** GET /repos/{r}/pulls/{n}/comments (all pages) */
  reviewComments: unknown[];
  /** GET /repos/{r}/pulls/{n}/files (all pages) */
  files: unknown[];
}

export interface Usage {
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens: number;
  cache_read_input_tokens: number;
}

export const MARKER_PREFIX = '<!-- viewsesh-pr-api-review';
export const RFC_PATH = 'rfcs/0016-change-delivery-lifecycle.md';
export const RFC_SECTION = 'Pull request contract';
export const PR_SHIP_PATH = 'agents/skills/pr-ship/SKILL.md';
export const DEFAULT_MODEL = 'claude-opus-5-5';
export const INPUT_CAP_TOKENS = 30000;
export const MAX_OUTPUT_TOKENS = 8000;
export const MAX_RUN_USD = 0.5;
export const MAX_RUNS_PER_PR = 10;

/** USD per million tokens; the implementation fills in the published prices. */
export const PRICES: Record<string, { input: number; output: number; cacheWrite: number; cacheRead: number }> = {};

export function estimateTokens(_text: string): number {
  return 0;
}

export function extractSection(_markdown: string, _heading: string): string | undefined {
  return undefined;
}

export function escapeData(_text: string): string {
  return '';
}

export function buildRequest(
  _raw: RawPrData,
  _rules: { prShip: string; rfcSection: string },
  _opts: { repo: string; model: string; excludeCommentIds?: number[] },
): { body: Record<string, unknown>; staticText: string; userText: string; inputHash: string; estimatedTokens: number } {
  return { body: {}, staticText: '', userText: '', inputHash: '', estimatedTokens: 0 };
}

export function computeCost(_model: string, _usage: Usage): number {
  return 0;
}

export function sanitizeOutput(_text: string): string {
  return '';
}

export function parseMarker(_commentBody: string): { runs: number; input: string; head: string } | undefined {
  return undefined;
}

export async function runReview(_argv: string[], _io: ReviewIo): Promise<number> {
  return 99;
}

export function main(_argv?: string[]): Promise<number> {
  return Promise.resolve(99);
}
