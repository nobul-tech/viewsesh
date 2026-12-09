// Version check: REQ-BLD-059 (RFC-0008, "Versions and releases").
// Stub: the tests are committed red first (RFC-0008 REQ-BLD-043).

import type { CheckResult } from './types.ts';

/** Checks the root version and every workspace's version at `root`. */
export function checkVersions(root: string): CheckResult {
  return { findings: [], checked: [] };
}
