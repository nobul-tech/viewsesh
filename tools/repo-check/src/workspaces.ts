// Workspace checks: REQ-BLD-001 to 005 and REQ-BLD-074 (RFC-0008,
// "Repository and workspaces"; Design, "Package boundaries").
// Stub: the tests are committed red first (RFC-0008 REQ-BLD-043).

import type { CheckResult } from './types.ts';

/** Checks the npm workspaces of the repository at `root`. */
export function checkWorkspaces(root: string): CheckResult {
  return { findings: [], checked: [] };
}
