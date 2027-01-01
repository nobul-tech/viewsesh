// Repository tests for RFC-0044 REQ-AGT-001 to 003 and 005 to 008 (D2f16-001 to 004, D2f16-021, D2f16-046, D2f16-047):
// the "Real sources" note of TC-0044-01. Each test reads this repository's roster, prompts and definitions as they stand
// on disk against the requirement it is named for, and runs `npm run agents:sync -- --check` over this repository, so a
// passing feature rests on the real sources. The fixture cases are in agent-types-roster.test.ts and
// agent-types-keys.test.ts; REQ-AGT-009 is under tools/governance/test/ and REQ-AGT-010 in the agent-dispatch tests.

import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { Expectations, REPO_ROOT, type RosterEntry, type Run, readRoster, repositoryOracles, SYNC_SCRIPT } from './agent-types-helpers.ts';

let checkRun: Run | undefined;

/** `npm run agents:sync -- --check` over this repository, run once for the file. */
function repositoryCheck(): Run {
  if (checkRun === undefined) {
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
    const r = spawnSync(process.execPath, [SYNC_SCRIPT, '--root', REPO_ROOT, '--check'], { encoding: 'utf8', env, maxBuffer: 16 * 1024 * 1024 });
    checkRun = { status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
  }
  return checkRun;
}

/** Reads the roster by assertion, records every breach the oracle finds, and expects the check to pass. */
function expectRepositoryHolds(oracle: (root: string, roster: readonly RosterEntry[]) => string[]): void {
  const roster = readRoster(REPO_ROOT);
  const x = new Expectations();
  for (const problem of oracle(REPO_ROOT, roster)) x.ok(false, problem);
  x.passes('npm run agents:sync -- --check over this repository', repositoryCheck());
  x.assertNone();
}

test('REQ-AGT-001 this repository holds one definition per roster type at each path and none without a roster type', () => {
  expectRepositoryHolds(repositoryOracles.definitions);
});

test('REQ-AGT-002 every dispatch reference in the agent sources of this repository names a roster type', () => {
  expectRepositoryHolds(repositoryOracles.dispatchReferences);
});

test('REQ-AGT-003 the definitions of this repository carry the tool keys of each path', () => {
  expectRepositoryHolds(repositoryOracles.toolKeys);
});

test('REQ-AGT-005 the definitions of this repository carry the model value of each path', () => {
  expectRepositoryHolds(repositoryOracles.models);
});

test('REQ-AGT-006 the Antigravity descriptions of this repository end with the launch sentence of their type', () => {
  expectRepositoryHolds(repositoryOracles.launchSentences);
});

test('REQ-AGT-007 no saved prompt or profile of this repository links the prompt or profile its definitions inline', () => {
  expectRepositoryHolds(repositoryOracles.selfReads);
});

test('REQ-AGT-008 every new roster type of this repository names its own existing agent RFC', () => {
  expectRepositoryHolds(repositoryOracles.agentRfcs);
});
