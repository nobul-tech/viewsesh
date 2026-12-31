// The default test globs include this file. Keep the real OS boundary
// trials in test/e2e so a protected suite cannot recursively sandbox itself.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { parse } from 'yaml';
import { REPO_ROOT } from './fixture-repo.ts';

test('REQ-BLD-219 REQ-BLD-210 REQ-BLD-031 the protected runner has a separate isolated Git preservation trial', () => {
  const { scripts } = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8')) as { scripts: Record<string, string> };
  assert.ok(scripts['test:protected']?.trim(), 'add the protected runner as npm run test:protected');
  const trial = scripts['test:git-preservation'] ?? '';
  assert.match(trial, /^node --import \.\/tools\/repo-check\/src\/test-isolation\.ts --test /, 'load the isolation module before the environment trial');
  assert.match(trial, /(?:^|[ "'/])tools\/repo-check\/test\/e2e\/git-preservation\.test\.ts(?:["' ]|$)/);
  for (const name of ['test:unit', 'test']) {
    assert.match(scripts[name], /^node --import \.\/tools\/repo-check\/src\/test-isolation\.ts --test /);
    assert.doesNotMatch(scripts[name], /test:protected|test:git-preservation|test\/e2e/);
  }
});

test('REQ-BLD-219 platforms runs the Git preservation trial as a macOS step of the best-effort test-macos job', () => {
  const workflow = parse(fs.readFileSync(path.join(REPO_ROOT, '.github/workflows/platforms.yml'), 'utf8')) as {
    jobs: Record<
      string,
      {
        'runs-on'?: unknown;
        strategy?: { matrix?: { os?: unknown } };
        steps?: { run?: string; if?: string; 'continue-on-error'?: boolean }[];
      }
    >;
  };
  const job = workflow.jobs['test-macos'];
  assert.ok(job !== undefined, 'add the best-effort test-macos job (REQ-BLD-237) that runs the Git preservation trial');
  const runsOn = job['runs-on'];
  const matrixOs = job.strategy?.matrix?.os;
  const runners = typeof runsOn === 'string' && /matrix\.os/.test(runsOn) ? (Array.isArray(matrixOs) ? matrixOs : []) : [runsOn];
  assert.deepEqual(runners, ['xcode-27'], 'run test-macos on the macOS runner xcode-27');
  const trials = (job.steps ?? []).filter((step) => step.run?.trim() === 'npm run test:git-preservation');
  assert.equal(trials.length, 1, 'add npm run test:git-preservation to the platforms test-macos job');
  const gate = trials[0].if;
  assert.ok(gate === undefined || /^(?:runner\.os == 'macOS'|\$\{\{\s*runner\.os == 'macOS'\s*\}\})$/.test(gate), `run the trial on macOS; got if: ${gate}`);
  assert.equal(trials[0]['continue-on-error'] ?? false, false);
});
