// `npm run ci:fetch-tool -- <name>`: downloads the release binary that
// `.github/tool-pins.json` pins for a tool and the runner's OS and
// architecture, and keeps it only when its SHA-256 matches the pin
// (RFC-0008 REQ-BLD-091). Stub for the red tests: fetchTool resolves an
// empty result and the CLI exits 0 until the code commit.

export interface FetchOptions {
  name: string;
  pinsFile: string;
  destDir: string;
  platform: string;
  githubPath?: string;
}

export interface FetchResult {
  path: string;
  version: string;
}

/** An error with the exit code the CLI uses. */
export class FetchError extends Error {
  exitCode: number;

  constructor(message: string, exitCode: number) {
    super(message);
    this.name = 'FetchError';
    this.exitCode = exitCode;
  }
}

export async function fetchTool(_options: FetchOptions): Promise<FetchResult> {
  return { path: '', version: '' };
}

if (import.meta.main) {
  process.exitCode = 0;
}
