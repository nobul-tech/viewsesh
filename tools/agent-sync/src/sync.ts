// Harness artifact generator and checker: REQ-HRN-006, 027, 265, 268..272,
// 275, 276, 280, 281 (RFC-0005).

import path from 'node:path';
import { fileURLToPath } from 'node:url';

export type HarnessName = 'claude' | 'cursor' | 'antigravity';

export type CountedFile = {
  path: string;
  chars: number;
};

export type HarnessBudget = {
  total: number;
  files: CountedFile[];
};

export type AlwaysLoadedStats = Record<HarnessName, HarnessBudget>;

export type SyncResult = {
  ok: boolean;
  errors: string[];
  written: string[];
  removed: string[];
  alwaysLoaded: AlwaysLoadedStats;
};

export type SyncOptions = {
  check: boolean;
};

/** Synchronizes or checks generated harness artifacts for the repository at `root`. */
export function runSync(_root: string, _options: SyncOptions): SyncResult {
  return {
    ok: false,
    errors: ['agent-sync is not implemented yet'],
    written: [],
    removed: [],
    alwaysLoaded: {
      claude: { total: 0, files: [] },
      cursor: { total: 0, files: [] },
      antigravity: { total: 0, files: [] },
    },
  };
}

export function main(_args: string[]): number {
  process.stderr.write('agent-sync is not implemented yet\n');
  return 1;
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
