// Pins check: REQ-BLD-093 (RFC-0008, "Toolchain pins"). Compares the values
// workflows pin, and the values tool-evaluation records pin, with
// .github/tool-pins.json. This is the red-phase stub: it returns a neutral
// result, and the next commit adds the check.

import type { CheckResult } from './types.ts';

/** Checks the workflows and records of the repository at `root` against `.github/tool-pins.json`. */
export function checkPins(_root: string): CheckResult {
  return { findings: [], checked: [] };
}
