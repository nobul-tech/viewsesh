// Tests for tools/repo-check harness permissions checks:
// - RFC-0005 legacy permission-allow checks (#309): checked-in permissions.allow entries in
//   .claude/settings.json and .cursor/cli.json, preserved credential-read
//   denies (RFC-0004 REQ-SEC-155) and zero release-action deny entries.
// - RFC-0008 REQ-BLD-116: absence of checked-in release-action deny entries
//   in harness settings, with actionable remediation pointing to server-side
//   rulesets (npm run repo:settings), protected environments and token RBAC.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import {
  CLAUDE_REQUIRED_ALLOW,
  CLAUDE_SETTINGS,
  CURSOR_REQUIRED_ALLOW,
  CURSOR_SETTINGS,
  checkHarnessPermissions,
  checkNoReleaseActionDenies,
  isReleaseActionDeny,
} from '../src/harness-permissions.ts';
import { REPO_ROOT, assertChecked, assertFinding, assertNoFinding, fixtureRepo, json } from './fixture-repo.ts';
import type { Tree } from './fixture-repo.ts';

const REQ_ALLOW = 'REQ-HRN-282';
const REQ_SERVER_SIDE = 'REQ-BLD-116';

const SAMPLE_CLAUDE_DENY = ['Read(//**/.env)', 'Read(~/.config/gh/hosts.yml)', 'Read(~/.npmrc)'];
const SAMPLE_CURSOR_DENY = ['Read(**/.env)', 'Read(~/.config/gh/hosts.yml)', 'Read(~/.npmrc)'];

function validTree(): Tree {
  return {
    [CLAUDE_SETTINGS]: json({
      permissions: {
        allow: [...CLAUDE_REQUIRED_ALLOW],
        deny: [...SAMPLE_CLAUDE_DENY],
      },
    }),
    [CURSOR_SETTINGS]: json({
      permissions: {
        allow: [...CURSOR_REQUIRED_ALLOW],
        deny: [...SAMPLE_CURSOR_DENY],
      },
    }),
  };
}

function repo(t: TestContext, overrides: Tree = {}): string {
  return fixtureRepo(t, { ...validTree(), ...overrides });
}

// Legacy permission-allow checks (#309) unit tests over generated fixture repositories.

// check-refs-allow: REQ-HRN-282 — legacy permission-allow test awaiting #309 REQ-HRN-080 reconciliation
test('REQ-HRN-282 valid Claude Code and Cursor permission files pass and both files are checked', (t) => {
  const r = checkHarnessPermissions(repo(t));
  assert.deepEqual(r.findings, []);
  assertChecked(r, [CLAUDE_SETTINGS, CURSOR_SETTINGS]);
});

// check-refs-allow: REQ-HRN-282 — legacy permission-allow test awaiting #309 REQ-HRN-080 reconciliation
test('REQ-HRN-282 missing a required Claude Code permissions.allow entry fails, naming file, rule and fix', (t) => {
  const withoutMerge = CLAUDE_REQUIRED_ALLOW.filter((rule) => rule !== 'Bash(gh pr merge:*)');
  const root = repo(t, {
    [CLAUDE_SETTINGS]: json({ permissions: { allow: withoutMerge, deny: SAMPLE_CLAUDE_DENY } }),
  });
  assertFinding(checkHarnessPermissions(root), REQ_ALLOW, CLAUDE_SETTINGS, 'Bash(gh pr merge:*)', 'restore');
});

// check-refs-allow: REQ-HRN-282 — legacy permission-allow test awaiting #309 REQ-HRN-080 reconciliation
test('REQ-HRN-282 missing mcp__github__* in .claude/settings.json fails, naming file, rule and fix', (t) => {
  const withoutMcp = CLAUDE_REQUIRED_ALLOW.filter((rule) => rule !== 'mcp__github__*');
  const root = repo(t, {
    [CLAUDE_SETTINGS]: json({ permissions: { allow: withoutMcp, deny: SAMPLE_CLAUDE_DENY } }),
  });
  assertFinding(checkHarnessPermissions(root), REQ_ALLOW, CLAUDE_SETTINGS, 'mcp__github__*', 'restore');
});

// check-refs-allow: REQ-HRN-282 — legacy permission-allow test awaiting #309 REQ-HRN-080 reconciliation
test('REQ-HRN-282 missing a required Cursor permissions.allow entry fails, naming file, rule and fix', (t) => {
  const withoutRepoSettings = CURSOR_REQUIRED_ALLOW.filter((rule) => rule !== 'Shell(npm run repo:settings)');
  const root = repo(t, {
    [CURSOR_SETTINGS]: json({ permissions: { allow: withoutRepoSettings, deny: SAMPLE_CURSOR_DENY } }),
  });
  assertFinding(checkHarnessPermissions(root), REQ_ALLOW, CURSOR_SETTINGS, 'Shell(npm run repo:settings)', 'restore');
});

// check-refs-allow: REQ-HRN-282 — legacy permission-allow test awaiting #309 REQ-HRN-080 reconciliation
test('REQ-HRN-282 empty permissions.allow in .cursor/cli.json fails for every required rule', (t) => {
  const root = repo(t, {
    [CURSOR_SETTINGS]: json({ permissions: { allow: [], deny: SAMPLE_CURSOR_DENY } }),
  });
  const r = checkHarnessPermissions(root);
  assert.equal(r.findings.length, CURSOR_REQUIRED_ALLOW.length);
  assertFinding(r, REQ_ALLOW, CURSOR_SETTINGS, 'Shell(gh pr create)', 'restore');
});

// check-refs-allow: REQ-HRN-282 — legacy permission-allow test awaiting #309 REQ-HRN-080 reconciliation
test('REQ-HRN-282 missing permissions.allow array fails, naming the file and remediation', (t) => {
  const root = repo(t, {
    [CLAUDE_SETTINGS]: json({ permissions: { deny: SAMPLE_CLAUDE_DENY } }),
  });
  assertFinding(checkHarnessPermissions(root), REQ_ALLOW, CLAUDE_SETTINGS, 'permissions.allow', 'restore');
});

// check-refs-allow: REQ-HRN-282 — legacy permission-allow test awaiting #309 REQ-HRN-080 reconciliation
test('REQ-HRN-282 removing all Read(...) credential denies fails, naming the file and REQ-SEC-155', (t) => {
  const root = repo(t, {
    [CLAUDE_SETTINGS]: json({ permissions: { allow: [...CLAUDE_REQUIRED_ALLOW], deny: [] } }),
  });
  assertFinding(checkHarnessPermissions(root), REQ_ALLOW, CLAUDE_SETTINGS, 'REQ-SEC-155', 'restore');
});

// check-refs-allow: REQ-HRN-282 — legacy permission-allow test awaiting #309 REQ-HRN-080 reconciliation
test('REQ-HRN-282 adding a release-action deny rule in .claude/settings.json fails, naming file, rule and fix', (t) => {
  const root = repo(t, {
    [CLAUDE_SETTINGS]: json({
      permissions: {
        allow: [...CLAUDE_REQUIRED_ALLOW],
        deny: [...SAMPLE_CLAUDE_DENY, 'Bash(gh release:*)'],
      },
    }),
  });
  assertFinding(checkHarnessPermissions(root), REQ_ALLOW, CLAUDE_SETTINGS, 'Bash(gh release:*)', 'remove release-action denies');
});

// check-refs-allow: REQ-HRN-282 — legacy permission-allow test awaiting #309 REQ-HRN-080 reconciliation
test('REQ-HRN-282 adding a GitHub MCP deny rule in .cursor/cli.json fails, naming file, rule and fix', (t) => {
  const root = repo(t, {
    [CURSOR_SETTINGS]: json({
      permissions: {
        allow: [...CURSOR_REQUIRED_ALLOW],
        deny: [...SAMPLE_CURSOR_DENY, 'Mcp(github:merge_pull_request)'],
      },
    }),
  });
  assertFinding(checkHarnessPermissions(root), REQ_ALLOW, CURSOR_SETTINGS, 'Mcp(github:merge_pull_request)', 'remove release-action denies');
});

// check-refs-allow: REQ-HRN-282 — legacy permission-allow test awaiting #309 REQ-HRN-080 reconciliation
test('REQ-HRN-282 missing or invalid JSON settings files fail and name the file', (t) => {
  const files = validTree();
  delete files[CLAUDE_SETTINGS];
  files[CURSOR_SETTINGS] = '{ invalid json\n';
  const r = checkHarnessPermissions(fixtureRepo(t, files));
  assertFinding(r, REQ_ALLOW, CLAUDE_SETTINGS, 'missing');
  assertFinding(r, REQ_ALLOW, CURSOR_SETTINGS, 'not a JSON object');
});

// REQ-BLD-116 unit tests over generated fixture repositories.

test('REQ-BLD-116 credential-read denies for gh hosts.yml and .npmrc do not trip the release-action deny check', () => {
  assert.equal(isReleaseActionDeny('Read(~/.config/gh/hosts.yml)'), false);
  assert.equal(isReleaseActionDeny('Read(~/.npmrc)'), false);
  assert.equal(isReleaseActionDeny('Bash(gh release:*)'), true);
  assert.equal(isReleaseActionDeny('Shell(npm publish)'), true);
  assert.equal(isReleaseActionDeny('mcp__github__create_release'), true);
  assert.equal(isReleaseActionDeny('Mcp(github:create_release)'), true);
});

test('REQ-BLD-116 clean harness settings with zero release-action denies pass', (t) => {
  const r = checkNoReleaseActionDenies(repo(t));
  assertNoFinding(r, REQ_SERVER_SIDE);
  assertChecked(r, [CLAUDE_SETTINGS, CURSOR_SETTINGS]);
});

test('REQ-BLD-116 a checked-in release-action deny rule fails, naming file, rule and npm run repo:settings remediation', (t) => {
  const root = repo(t, {
    [CLAUDE_SETTINGS]: json({
      permissions: {
        allow: [...CLAUDE_REQUIRED_ALLOW],
        deny: [...SAMPLE_CLAUDE_DENY, 'Bash(npm publish:*)'],
      },
    }),
    [CURSOR_SETTINGS]: json({
      permissions: {
        allow: [...CURSOR_REQUIRED_ALLOW],
        deny: [...SAMPLE_CURSOR_DENY, 'Shell(gh secret)'],
      },
    }),
  });
  const r = checkNoReleaseActionDenies(root);
  assertFinding(r, REQ_SERVER_SIDE, CLAUDE_SETTINGS, 'Bash(npm publish:*)', 'npm run repo:settings');
  assertFinding(r, REQ_SERVER_SIDE, CURSOR_SETTINGS, 'Shell(gh secret)', 'npm run repo:settings');
});

// Real repository tests.

// check-refs-allow: REQ-HRN-282 — legacy permission-allow test awaiting #309 REQ-HRN-080 reconciliation
test('REQ-HRN-282 the repository .claude/settings.json and .cursor/cli.json include every documented permissions.allow entry and zero release-action denies', () => {
  const r = checkHarnessPermissions(REPO_ROOT);
  assertNoFinding(r, REQ_ALLOW);
  assertChecked(r, [CLAUDE_SETTINGS, CURSOR_SETTINGS]);
});

test('REQ-BLD-116 the repository checked-in harness settings contain zero release-action deny rules', () => {
  const r = checkNoReleaseActionDenies(REPO_ROOT);
  assertNoFinding(r, REQ_SERVER_SIDE);
  assertChecked(r, [CLAUDE_SETTINGS, CURSOR_SETTINGS]);
});

// Defensive schema-error tests covering both checkHarnessPermissions (legacy permission-allow checks, #309)
// and checkNoReleaseActionDenies (REQ-BLD-116).

// check-refs-allow: REQ-HRN-282 — legacy permission-allow test awaiting #309 REQ-HRN-080 reconciliation
test('REQ-HRN-282 REQ-BLD-116 invalid JSON in harness settings fails both checks with actionable findings', (t) => {
  const root = repo(t, { [CLAUDE_SETTINGS]: '{ invalid json\n', [CURSOR_SETTINGS]: '{ also invalid\n' });
  const allowResult = checkHarnessPermissions(root);
  assertFinding(allowResult, REQ_ALLOW, CLAUDE_SETTINGS, 'not a JSON object', 'restore');
  assertFinding(allowResult, REQ_ALLOW, CURSOR_SETTINGS, 'not a JSON object', 'restore');
  const denyResult = checkNoReleaseActionDenies(root);
  assertFinding(denyResult, REQ_SERVER_SIDE, CLAUDE_SETTINGS, 'not a JSON object', 'npm run repo:settings');
  assertFinding(denyResult, REQ_SERVER_SIDE, CURSOR_SETTINGS, 'not a JSON object', 'npm run repo:settings');
});

// check-refs-allow: REQ-HRN-282 — legacy permission-allow test awaiting #309 REQ-HRN-080 reconciliation
test('REQ-HRN-282 REQ-BLD-116 non-object JSON root in harness settings fails both checks', (t) => {
  const root = repo(t, { [CLAUDE_SETTINGS]: json([]), [CURSOR_SETTINGS]: json('not-an-object') });
  const allowResult = checkHarnessPermissions(root);
  assertFinding(allowResult, REQ_ALLOW, CLAUDE_SETTINGS, 'not a JSON object', 'restore');
  assertFinding(allowResult, REQ_ALLOW, CURSOR_SETTINGS, 'not a JSON object', 'restore');
  const denyResult = checkNoReleaseActionDenies(root);
  assertFinding(denyResult, REQ_SERVER_SIDE, CLAUDE_SETTINGS, 'not a JSON object', 'npm run repo:settings');
  assertFinding(denyResult, REQ_SERVER_SIDE, CURSOR_SETTINGS, 'not a JSON object', 'npm run repo:settings');
});

// check-refs-allow: REQ-HRN-282 — legacy permission-allow test awaiting #309 REQ-HRN-080 reconciliation
test('REQ-HRN-282 REQ-BLD-116 non-object permissions field in harness settings fails both checks', (t) => {
  const root = repo(t, { [CLAUDE_SETTINGS]: json({ permissions: [] }), [CURSOR_SETTINGS]: json({ permissions: 'allow-all' }) });
  const allowResult = checkHarnessPermissions(root);
  assertFinding(allowResult, REQ_ALLOW, CLAUDE_SETTINGS, 'permissions is not a JSON object', 'restore');
  assertFinding(allowResult, REQ_ALLOW, CURSOR_SETTINGS, 'permissions is not a JSON object', 'restore');
  const denyResult = checkNoReleaseActionDenies(root);
  assertFinding(denyResult, REQ_SERVER_SIDE, CLAUDE_SETTINGS, 'permissions is not a JSON object', 'npm run repo:settings');
  assertFinding(denyResult, REQ_SERVER_SIDE, CURSOR_SETTINGS, 'permissions is not a JSON object', 'npm run repo:settings');
});

// check-refs-allow: REQ-HRN-282 — legacy permission-allow test awaiting #309 REQ-HRN-080 reconciliation
test('REQ-HRN-282 REQ-BLD-116 non-array or non-string permissions.allow and permissions.deny fail both checks', (t) => {
  const root = repo(t, {
    [CLAUDE_SETTINGS]: json({ permissions: { allow: 'Bash(gh pr create:*)', deny: { rule: 'Read(//**/.env)' } } }),
    [CURSOR_SETTINGS]: json({ permissions: { allow: [...CURSOR_REQUIRED_ALLOW, 42], deny: ['Read(**/.env)', 7] } }),
  });
  const allowResult = checkHarnessPermissions(root);
  assertFinding(allowResult, REQ_ALLOW, CLAUDE_SETTINGS, 'permissions.allow must be an array of strings', 'restore');
  assertFinding(allowResult, REQ_ALLOW, CLAUDE_SETTINGS, 'permissions.deny must be an array of strings', 'REQ-SEC-155');
  assertFinding(allowResult, REQ_ALLOW, CURSOR_SETTINGS, 'permissions.allow must be an array of strings', 'restore');
  assertFinding(allowResult, REQ_ALLOW, CURSOR_SETTINGS, 'permissions.deny must be an array of strings', 'REQ-SEC-155');
  const denyResult = checkNoReleaseActionDenies(root);
  assertFinding(denyResult, REQ_SERVER_SIDE, CLAUDE_SETTINGS, 'permissions.deny must be an array of strings', 'npm run repo:settings');
  assertFinding(denyResult, REQ_SERVER_SIDE, CURSOR_SETTINGS, 'permissions.deny must be an array of strings', 'npm run repo:settings');
});

// RFC-0041 REQ-ISS-015(1): shared exact-anchored four-tool GitHub MCP allow-list.

test('REQ-ISS-015 harness-permissions allows exact four-tool GitHub MCP denies per harness and rejects wildcards, release, admin, read and wrong-harness forms', (t) => {
  const claudeAllowed = ['mcp__github__create_pull_request', 'mcp__github__update_pull_request', 'mcp__github__create_issue', 'mcp__github__update_issue'];
  const cursorAllowed = ['Mcp(github:create_pull_request)', 'Mcp(github:update_pull_request)', 'Mcp(github:create_issue)', 'Mcp(github:update_issue)'];

  const isDenyWithPath = isReleaseActionDeny as (rule: string, settingsPath?: string) => boolean;
  for (const rule of claudeAllowed) {
    assert.equal(isDenyWithPath(rule, CLAUDE_SETTINGS), false, `${rule} must be allowed in ${CLAUDE_SETTINGS}`);
    assert.equal(isDenyWithPath(rule, CURSOR_SETTINGS), true, `${rule} must be rejected in ${CURSOR_SETTINGS}`);
  }
  for (const rule of cursorAllowed) {
    assert.equal(isDenyWithPath(rule, CURSOR_SETTINGS), false, `${rule} must be allowed in ${CURSOR_SETTINGS}`);
    assert.equal(isDenyWithPath(rule, CLAUDE_SETTINGS), true, `${rule} must be rejected in ${CLAUDE_SETTINGS}`);
  }

  for (const bad of ['mcp__github__*', 'mcp__github__create_issue*', 'mcp__github__create_issue:*', 'mcp__github__get_issue', 'mcp__github__create_release']) {
    assert.equal(isDenyWithPath(bad, CLAUDE_SETTINGS), true, `${bad} must be rejected in ${CLAUDE_SETTINGS}`);
  }
  for (const bad of ['Mcp(github:*)', 'Mcp(github:create_issue*)', 'Mcp( github:create_issue )', 'Mcp(github:get_issue)', 'Mcp(github:create_release)']) {
    assert.equal(isDenyWithPath(bad, CURSOR_SETTINGS), true, `${bad} must be rejected in ${CURSOR_SETTINGS}`);
  }

  const validRoot = repo(t, {
    [CLAUDE_SETTINGS]: json({ permissions: { allow: [...CLAUDE_REQUIRED_ALLOW], deny: [...SAMPLE_CLAUDE_DENY, ...claudeAllowed] } }),
    [CURSOR_SETTINGS]: json({ permissions: { allow: [...CURSOR_REQUIRED_ALLOW], deny: [...SAMPLE_CURSOR_DENY, ...cursorAllowed] } }),
  });
  assert.deepEqual(checkHarnessPermissions(validRoot).findings, []);
  assert.deepEqual(checkNoReleaseActionDenies(validRoot).findings, []);

  const wrongHarnessRoot = repo(t, {
    [CLAUDE_SETTINGS]: json({ permissions: { allow: [...CLAUDE_REQUIRED_ALLOW], deny: [...SAMPLE_CLAUDE_DENY, 'Mcp(github:create_issue)'] } }),
    [CURSOR_SETTINGS]: json({ permissions: { allow: [...CURSOR_REQUIRED_ALLOW], deny: [...SAMPLE_CURSOR_DENY, 'mcp__github__create_issue'] } }),
  });
  assertFinding(checkHarnessPermissions(wrongHarnessRoot), REQ_ALLOW, CLAUDE_SETTINGS, 'Mcp(github:create_issue)');
  assertFinding(checkHarnessPermissions(wrongHarnessRoot), REQ_ALLOW, CURSOR_SETTINGS, 'mcp__github__create_issue');
  assertFinding(checkNoReleaseActionDenies(wrongHarnessRoot), REQ_SERVER_SIDE, CLAUDE_SETTINGS, 'Mcp(github:create_issue)');
  assertFinding(checkNoReleaseActionDenies(wrongHarnessRoot), REQ_SERVER_SIDE, CURSOR_SETTINGS, 'mcp__github__create_issue');
});
