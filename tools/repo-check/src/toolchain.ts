// Toolchain checks: REQ-BLD-008, 012 and 014 (RFC-0008, "Toolchain").
// Stub: the tests are committed red first (RFC-0008 REQ-BLD-043).

import type { CheckResult } from './types.ts';

/** Checks the toolchain pins and dependency versions of the repository at `root`. */
export function checkToolchain(root: string): CheckResult {
  return { findings: [], checked: [] };
}
