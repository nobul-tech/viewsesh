// CLI entrypoint and public API for @viewsesh/repo-settings (RFC-0008 REQ-BLD-056..058, 116).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGhApiClient, isValidRepoSlug, resolveOriginRepo } from './client.ts';
import { applyRepoSettings, checkRepoSettings } from './sync.ts';
import type { CliDeps } from './types.ts';

export * from './client.ts';
export * from './schema.ts';
export * from './sync.ts';
export type * from './types.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const USAGE = `Usage: npm run repo:settings -- [--check | --dry-run] [--repo <owner/name>] [--root <dir>] [--help]
Options:
  --check              Read-only drift check against live GitHub API and harness settings
  --dry-run            Plan apply actions with zero mutating API requests
  --repo <owner/name>  Target GitHub repository slug (defaults to git origin remote)
  --root <dir>         Repository root directory (defaults to this repository)
  --help, -h           Print this help text
Exit codes: 0 ok, 1 drift/validation/API error, 2 usage error, 3 runtime error.
`;

export function runCli(argv: readonly string[], deps?: CliDeps): number {
  const out = deps?.io?.stdout ?? ((text: string) => process.stdout.write(text));
  const err = deps?.io?.stderr ?? ((text: string) => process.stderr.write(text));
  const failUsage = (msg: string): number => {
    err(`${msg}\n\n${USAGE}`);
    return 2;
  };
  let [check, dryRun] = [false, false];
  let repo: string | undefined;
  let root = REPO_ROOT;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      out(USAGE);
      return 0;
    }
    if (arg === '--check') check = true;
    else if (arg === '--dry-run') dryRun = true;
    else if (arg === '--repo') {
      const val = argv[++i];
      if (val === undefined || !isValidRepoSlug(val)) return failUsage(`Invalid or missing --repo value: ${val ?? '(none)'}`);
      repo = val;
    } else if (arg === '--root') {
      const val = argv[++i];
      if (val === undefined || val === '' || !fs.existsSync(val) || !fs.statSync(val).isDirectory())
        return failUsage(`Invalid or missing --root directory: ${val ?? '(none)'}`);
      root = path.resolve(val);
    } else return failUsage(`Unknown option: ${arg}`);
  }
  if (check && dryRun) return failUsage('--check and --dry-run cannot be used together.');

  let resolvedRepo: string;
  try {
    resolvedRepo = repo ?? (deps?.resolveRepo ?? resolveOriginRepo)(root);
  } catch (e) {
    return failUsage(e instanceof Error ? e.message : String(e));
  }

  const client = deps?.client ?? createGhApiClient();
  const res = check ? checkRepoSettings({ root, repo: resolvedRepo, client, check: true }) : applyRepoSettings({ root, repo: resolvedRepo, client, dryRun });
  if (res.stdout) out(res.stdout);
  if (res.stderr) err(res.stderr);
  return res.exitCode;
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = runCli(process.argv.slice(2));
  } catch (e) {
    process.stderr.write(
      `repo:settings: internal error: ${e instanceof Error ? e.message : String(e)}\n  Action: Verify repository layout and gh auth status, then re-run.\n`,
    );
    process.exitCode = 3;
  }
}
