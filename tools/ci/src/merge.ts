// `npm run ci:merge`: curated web and mobile squash-merge stages for
// `.github/workflows/merge.yml` (RFC-0008 REQ-BLD-113 to 115; D40ff-008, D40ff-009).

export interface ProcResult {
  status: number;
  stdout: string;
  stderr: string;
}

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

export interface MergeIo {
  env: Record<string, string | undefined>;
  runGh(args: string[], input?: string): ProcResult;
  runAttest(args: string[]): ProcResult;
  http(req: HttpRequest): Promise<HttpResponse>;
  readFile(filePath: string): string;
  appendFile(filePath: string, data: string): void;
  makeTempDir(): string;
  removeDir(dirPath: string): void;
  nowSeconds(): number;
  out(line: string): void;
  err(line: string): void;
}

/** Parses concatenated JSON values produced by `gh api --paginate`. */
export function parsePaginatedJsonValues(_text: string, _what: string): unknown[] {
  return [];
}

/** Signs a short-lived RS256 GitHub App JWT using `node:crypto`. */
export function mintAppJwt(_appId: string, _privateKeyPem: string, _nowSeconds?: number): string {
  return '';
}

/** Executes one stage of `ci:merge` (`--authorize`, `--report-block`, `--execute`) and returns the exit code. */
export async function runMerge(_argv: string[], _io: MergeIo): Promise<number> {
  return 99;
}
