// Line-ending check: REQ-BLD-007 (RFC-0008, "Repository and workspaces";
// Design, "Toolchain", "Line endings").
// Stub: the tests are committed red first (RFC-0008 REQ-BLD-043).

import type { CheckResult } from './types.ts';

/** Checks `.gitattributes` and the line endings of the tracked files at `root`. */
export function checkLineEndings(root: string): CheckResult {
  return { findings: [], checked: [] };
}
