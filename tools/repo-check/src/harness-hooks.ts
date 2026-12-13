// Cross-harness hook wiring checks (RFC-0005 REQ-HRN-007..010, 025, 026,
// 061, 255, 272..274, 279; D717a-003, D40ff-008).

import type { CheckResult } from './types.ts';

export const CLAUDE_SETTINGS = '.claude/settings.json';
export const CURSOR_HOOKS = '.cursor/hooks.json';
export const AGY_HOOKS = '.agents/hooks.json';

/** Checks `.claude/settings.json`, `.cursor/hooks.json`, and `.agents/hooks.json` hook wiring. */
export function checkHarnessHooks(_root: string): CheckResult {
  return {
    findings: [{ req: 'UNIMPLEMENTED', path: CLAUDE_SETTINGS, message: 'checkHarnessHooks is not yet implemented' }],
    checked: [],
  };
}
