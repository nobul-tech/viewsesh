// Harness permissions checks: RFC-0005 REQ-HRN-080 / legacy permission-allow
// checks (#309) (explicit checked-in permissions.allow entries and preserved
// credential-read denies) and RFC-0008 REQ-BLD-116 (absence of checked-in
// release-action deny rules in favor of server-side rulesets, protected
// environments and token RBAC).
//
// Antigravity follows the same cross-harness allow intent under turbo mode
// without a checked-in permissions.allow file (D717a-002, D717a-003); its
// credential-read denies live in .agents/hooks.json (RFC-0004 REQ-SEC-164).

import { isDisallowedGitHubMcpDeny } from '../../repo-settings/src/schema.ts';
import { isObject, readManifest } from './repo.ts';
import type { CheckResult, Finding } from './types.ts';

const REQ_ALLOW = 'REQ-HRN-282';
const REQ_SERVER_SIDE = 'REQ-BLD-116';

export const CLAUDE_SETTINGS = '.claude/settings.json';
export const CURSOR_SETTINGS = '.cursor/cli.json';

/** Documented permissions.allow entries for Claude Code (RFC-0005 REQ-HRN-080; legacy permission-allow checks, #309). */
export const CLAUDE_REQUIRED_ALLOW: readonly string[] = [
  'Bash(gh pr create:*)',
  'Bash(gh pr merge:*)',
  'Bash(gh release:*)',
  'Bash(gh api:*)',
  'Bash(gh repo edit:*)',
  'Bash(gh secret:*)',
  'Bash(gh variable:*)',
  'Bash(npm publish:*)',
  'Bash(npm run repo:settings:*)',
  'mcp__github__*',
];

/** Documented permissions.allow entries for Cursor agent CLI 1.x (RFC-0005 REQ-HRN-080; legacy permission-allow checks, #309, under D717a-002). */
export const CURSOR_REQUIRED_ALLOW: readonly string[] = [
  'Shell(gh pr create)',
  'Shell(gh pr merge)',
  'Shell(gh release)',
  'Shell(gh api)',
  'Shell(gh repo edit)',
  'Shell(gh secret)',
  'Shell(gh variable)',
  'Shell(npm publish)',
  'Shell(npm run repo:settings)',
];

interface HarnessSpec {
  path: string;
  requiredAllow: readonly string[];
}

const HARNESS_SPECS: readonly HarnessSpec[] = [
  { path: CLAUDE_SETTINGS, requiredAllow: CLAUDE_REQUIRED_ALLOW },
  { path: CURSOR_SETTINGS, requiredAllow: CURSOR_REQUIRED_ALLOW },
];

// Matches command deny entries targeting release, repository administration or
// PR actions (superseded REQ-BLD-073), without matching Read(...) credential
// deny rules (RFC-0004 REQ-SEC-155). GitHub MCP rules are checked through the
// shared exact four-tool allow-list owned by tools/repo-settings/src/schema.ts
// (RFC-0041 REQ-ISS-015(1)).
const RELEASE_COMMAND_DENY_RE = /^(?:Bash|Shell)\(\s*(?:gh\s+(?:pr|release|api|repo\s+edit|secret|variable)|npm\s+(?:publish|run\s+repo:settings)|curl)\b/i;

/** True when a permissions.deny entry denies a release, repo-admin or disallowed GitHub MCP action. */
export function isReleaseActionDeny(rule: string, settingsPath?: string): boolean {
  const trimmed = rule.trim();
  return RELEASE_COMMAND_DENY_RE.test(trimmed) || isDisallowedGitHubMcpDeny(rule, settingsPath);
}

function stringArray(value: unknown): string[] | undefined {
  if (!Array.isArray(value) || !value.every((entry) => typeof entry === 'string')) return undefined;
  return value as string[];
}

function readPermissionsObject(root: string, rel: string, req: string, remediation: string, findings: Finding[]): Record<string, unknown> | undefined {
  const doc = readManifest(root, rel);
  if (doc === 'missing') {
    findings.push({ req, path: rel, message: `${rel} is missing; ${remediation}` });
    return undefined;
  }
  if (doc === 'invalid') {
    findings.push({ req, path: rel, message: `${rel} is not a JSON object; ${remediation}` });
    return undefined;
  }
  if (!isObject(doc.permissions)) {
    findings.push({ req, path: rel, message: `${rel}: permissions is not a JSON object; ${remediation}` });
    return undefined;
  }
  return doc.permissions;
}

/**
 * Checks `.claude/settings.json` and `.cursor/cli.json` for RFC-0005
 * REQ-HRN-080 / legacy permission-allow checks (#309): required
 * permissions.allow entries, preserved Read(...) credential denies, and zero
 * release-action deny rules.
 */
export function checkHarnessPermissions(root: string): CheckResult {
  const findings: Finding[] = [];
  const checked: string[] = [];
  const restoreAllow = 'restore the documented permissions.allow entries and remove release-action denies before merge';

  for (const spec of HARNESS_SPECS) {
    checked.push(spec.path);
    const permissions = readPermissionsObject(root, spec.path, REQ_ALLOW, restoreAllow, findings);
    if (permissions === undefined) continue;

    const allow = stringArray(permissions.allow);
    if (allow === undefined) {
      findings.push({
        req: REQ_ALLOW,
        path: spec.path,
        message: `${spec.path}: permissions.allow must be an array of strings; ${restoreAllow}`,
      });
    } else {
      const present = new Set(allow);
      for (const required of spec.requiredAllow) {
        if (!present.has(required)) {
          findings.push({
            req: REQ_ALLOW,
            path: spec.path,
            message: `${spec.path}: missing permissions.allow entry ${required}; ${restoreAllow}`,
          });
        }
      }
    }

    const deny = stringArray(permissions.deny);
    if (deny === undefined) {
      findings.push({
        req: REQ_ALLOW,
        path: spec.path,
        message: `${spec.path}: permissions.deny must be an array of strings preserving RFC-0004 REQ-SEC-155 credential denies; restore permissions.deny before merge`,
      });
      continue;
    }

    if (!deny.some((rule) => rule.startsWith('Read('))) {
      findings.push({
        req: REQ_ALLOW,
        path: spec.path,
        message: `${spec.path}: permissions.deny contains no Read(...) credential-read deny rules (RFC-0004 REQ-SEC-155); restore credential denies before merge`,
      });
    }

    for (const rule of deny) {
      if (isReleaseActionDeny(rule, spec.path)) {
        findings.push({
          req: REQ_ALLOW,
          path: spec.path,
          message: `${spec.path}: conflicting release-action deny rule ${rule}; ${restoreAllow}`,
        });
      }
    }
  }

  return { findings, checked };
}

/**
 * Checks `.claude/settings.json` and `.cursor/cli.json` for REQ-BLD-116's
 * checked-in harness-settings clause: zero release-action deny entries, so
 * release and repo-admin controls live server-side and in token RBAC.
 */
export function checkNoReleaseActionDenies(root: string): CheckResult {
  const findings: Finding[] = [];
  const checked: string[] = [];
  const remediate =
    'update the harness settings to remove release-action denies and enforce restrictions via npm run repo:settings, protected environments and token RBAC before publishing';

  for (const spec of HARNESS_SPECS) {
    checked.push(spec.path);
    const permissions = readPermissionsObject(root, spec.path, REQ_SERVER_SIDE, remediate, findings);
    if (permissions === undefined) continue;

    const deny = stringArray(permissions.deny);
    if (deny === undefined) {
      findings.push({
        req: REQ_SERVER_SIDE,
        path: spec.path,
        message: `${spec.path}: permissions.deny must be an array of strings; ${remediate}`,
      });
      continue;
    }

    for (const rule of deny) {
      if (isReleaseActionDeny(rule, spec.path)) {
        findings.push({
          req: REQ_SERVER_SIDE,
          path: spec.path,
          message: `${spec.path}: conflicting release-action deny entry ${rule}; ${remediate}`,
        });
      }
    }
  }

  return { findings, checked };
}
