// macOS metadata files: REQ-BLD-181 and 184 (RFC-0008, "macOS metadata
// files"; D65ce-036). Red-phase stub: the exports exist so the tests fail
// by assertion; the next commit implements them.

import type { CheckResult } from './types.ts';

/** The `.gitignore` patterns of the metadata files. */
export const MACOS_METADATA_PATTERNS = ['.DS_Store'] as const;

/** True when the last segment of `name` is a macOS metadata file name. */
export function isMacosMetadata(_name: string): boolean {
  return false;
}

/** Checks that the repository at `root` tracks no metadata file. */
export function checkMacosMetadata(_root: string): CheckResult {
  return { findings: [], checked: [] };
}
