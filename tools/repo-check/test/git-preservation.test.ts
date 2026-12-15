// The default test globs include this file. Keep the real OS boundary
// trials in test/e2e so a protected suite cannot recursively sandbox itself.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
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
