// macOS metadata files: REQ-BLD-181 and 184 (RFC-0008, "macOS metadata
// files"; D65ce-036). A metadata file is one named `.DS_Store` (Finder's
// folder settings) or whose name starts with `._` (an AppleDouble file,
// written beside a file copied to a volume without extended attributes).
//
// - isMacosMetadata(name): the one predicate every directory walker of the
//   repository tools uses (REQ-BLD-184); the fixture generators import it
//   by relative path (REQ-BLD-183).
// - checkMacosMetadata(root): one REQ-BLD-181 finding per tracked metadata
//   file, naming it and the `git rm --cached` that removes it from the index.
//   Its test runs it over the repository in `npm run check` and CI's `check`
//   job, as the line-ending check runs.

import { trackedFiles } from './repo.ts';
import type { CheckResult, Finding } from './types.ts';

/** The `.gitignore` patterns of the metadata files (REQ-BLD-180). */
export const MACOS_METADATA_PATTERNS = ['.DS_Store', '._*'] as const;

/**
 * True when the last segment of `name`, split on `/` and `\`, is
 * `.DS_Store` or starts with `._`.
 */
export function isMacosMetadata(name: string): boolean {
  const base = name.slice(Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\')) + 1);
  return base === '.DS_Store' || base.startsWith('._');
}

// The path as one shell word: quoted when it holds a character a shell
// would split or expand.
function shellWord(rel: string): string {
  return /^[\w./@+-]+$/.test(rel) ? rel : `"${rel.replace(/(["\\$`])/g, '\\$1')}"`;
}

/** Checks that the repository at `root` tracks no metadata file (REQ-BLD-181). */
export function checkMacosMetadata(root: string): CheckResult {
  const findings: Finding[] = [];
  const checked = trackedFiles(root);
  for (const rel of checked) {
    if (!isMacosMetadata(rel)) continue;
    findings.push({
      req: 'REQ-BLD-181',
      path: rel,
      message: `${rel} is a tracked macOS metadata file, which no repository holds (D65ce-036); remove it from the index with: git rm --cached ${shellWord(rel)}`,
    });
  }
  return { findings, checked };
}
