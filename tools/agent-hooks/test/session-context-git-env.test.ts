// Regression test for incident 65ce-10: session-context tests run by a git hook wrote fixture
// status.json and attestation files into the hook repository's common git directory (RFC-0014 REQ-HRN-244).

import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

const SESSION_CONTEXT_TESTS = path.join(import.meta.dirname, 'session-context.test.ts');

// Local copy, so the test checks the obligation rather than the production helper (REQ-BLD-098).
const cleanGitEnv = (): NodeJS.ProcessEnv => Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));

function listTree(dir: string): string[] {
  return (fs.readdirSync(dir, { recursive: true }) as string[]).map((p) => p.split(path.sep).join('/')).sort();
}

test('REQ-HRN-244 session-context tests run under a git hook environment write nothing into that repository common git directory', (t) => {
  const sentinel = fs.mkdtempSync(path.join(os.tmpdir(), 'sc-hook-repo-'));
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'sc-hook-scratch-'));
  t.after(() => {
    fs.rmSync(sentinel, { recursive: true, force: true });
    fs.rmSync(scratch, { recursive: true, force: true });
  });
  execFileSync('git', ['init', '-q', '-b', 'main'], { cwd: sentinel, env: cleanGitEnv(), stdio: 'ignore' });
  const gitDir = path.join(sentinel, '.git');
  // The variables git exports to a hook (lefthook pre-commit and pre-push run the tests through npm run check).
  const hookEnv = { GIT_DIR: gitDir, GIT_WORK_TREE: sentinel, GIT_INDEX_FILE: path.join(gitDir, 'index') };
  const childEnv: NodeJS.ProcessEnv = { ...cleanGitEnv(), ...hookEnv };
  delete childEnv.NODE_TEST_CONTEXT;
  const before = listTree(gitDir);

  // Must-fail proof: a git call that inherits the hook environment resolves the hook repository's
  // common git directory from any working directory, and a write there shows up in the listing.
  const leaked = path.resolve(scratch, execFileSync('git', ['rev-parse', '--git-common-dir'], { cwd: scratch, env: childEnv, encoding: 'utf8' }).trim());
  assert.equal(fs.realpathSync(leaked), fs.realpathSync(gitDir), 'an inherited GIT_DIR points git at the hook repository');
  const probe = path.join(leaked, 'viewsesh', 'harness-eval', 'status.json');
  fs.mkdirSync(path.dirname(probe), { recursive: true });
  fs.writeFileSync(probe, '{}\n');
  assert.notDeepEqual(listTree(gitDir), before, 'the listing detects a write into the common git directory');
  fs.rmSync(path.join(leaked, 'viewsesh'), { recursive: true, force: true });
  assert.deepEqual(listTree(gitDir), before);

  const r = spawnSync(process.execPath, ['--test', '--test-reporter=tap', SESSION_CONTEXT_TESTS], {
    cwd: sentinel,
    env: childEnv,
    encoding: 'utf8',
    timeout: 120_000,
  });
  assert.equal(r.status, 0, `session-context tests failed under the hook environment:\n${r.stdout}\n${r.stderr}`);
  const added = listTree(gitDir).filter((p) => !before.includes(p));
  assert.deepEqual(added, [], `session-context tests wrote into the hook repository common git directory: ${added.join(', ')}`);
});
