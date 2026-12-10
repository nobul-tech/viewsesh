// Workflow checks: REQ-BLD-009, 010, 030, 053 and 095 (RFC-0008, "CI
// workflows"; contract 305f-15-ci 3.2). This is the stub of the red test
// commit: it returns no findings and lists nothing as checked, so every test
// of test/workflows.test.ts fails by assertion. The check arrives in the next
// commit.

import type { CheckResult } from './types.ts';

/** Checks the workflows and composite actions of the repository at `root`. */
export function checkWorkflows(_root: string): CheckResult {
  return { findings: [], checked: [] };
}
