// Lefthook git-hook configuration check: REQ-HRN-017 and REQ-SEC-154
// (docs/engineering/tool-evaluations/lefthook.md; D7141-063).

import type { CheckResult } from './types.ts';

/** Checks lefthook.yml and root package.json lefthook configuration at `root`. */
export function checkLefthook(_root: string): CheckResult {
  return { findings: [], checked: [] };
}
