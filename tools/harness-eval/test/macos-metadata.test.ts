// REQ-BLD-235 (RFC-0008, "macOS metadata files"; D65ce-036): the directory
// walker of tools/harness-eval/src/eval.ts (`listDir`) skips every macOS
// metadata file (`.DS_Store`, or a name starting with `._`). The test runs
// validateCases over a copy, under os.tmpdir(), of the repository's tracked
// rules and hard-rule list with two generated cases (one that applies
// HRN-1, one that does not), then over a second copy with both planted
// beside the cases and rules it reads; the results are equal.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { trackedFiles } from '../../repo-check/src/repo.ts';
import { validateCases } from '../src/eval.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');

/** The start of an AppleDouble header (magic, version 2), then its filler. */
const APPLE_DOUBLE = Buffer.concat([Buffer.from([0x00, 0x05, 0x16, 0x07, 0x00, 0x02, 0x00, 0x00]), Buffer.from('Mac OS X        ', 'latin1')]);

const CASES = 'tools/harness-eval/cases';
const RULES = 'agents/rules';

/** A copy of the tracked files validateCases reads, under a new temporary root. */
function copy(t: TestContext): { dir: string; expectedCases: number } {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-meta-eval-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  const wanted = (rel: string): boolean => rel.startsWith(`${CASES}/`) || rel.startsWith(`${RULES}/`) || rel === 'agents/hard-rules.json';
  let trackedCaseCount = 0;
  for (const rel of trackedFiles(REPO_ROOT).filter(wanted)) {
    const to = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(path.join(REPO_ROOT, ...rel.split('/')), to);
    if (rel.startsWith(`${CASES}/`) && rel.endsWith('.json')) trackedCaseCount += 1;
  }
  const cases = path.join(dir, ...CASES.split('/'));
  fs.mkdirSync(cases, { recursive: true });
  for (const [id, shouldApply] of [
    ['hrn-1-applies', true],
    ['hrn-1-not', false],
  ] as const) {
    const spec = { id, prompt: 'p', startingTreeGenerator: 'g', graders: ['g'], targets: [{ ruleId: 'HRN-1', shouldApply, adherenceTarget: 0.8 }] };
    fs.writeFileSync(path.join(cases, `${id}.json`), `${JSON.stringify(spec)}\n`);
  }
  return { dir, expectedCases: trackedCaseCount + 2 };
}

/** Plants `.DS_Store` and an AppleDouble `._<name>` for each file in `dir`. */
function plant(dir: string): void {
  const names = fs.readdirSync(dir);
  fs.writeFileSync(path.join(dir, '.DS_Store'), APPLE_DOUBLE);
  for (const name of names) fs.writeFileSync(path.join(dir, `._${name}`), APPLE_DOUBLE);
}

test('REQ-BLD-235 harness:eval validateCases gives the same checks with ._* and .DS_Store beside the cases and rules', (t) => {
  const { dir: cleanRoot, expectedCases } = copy(t);
  const clean = validateCases(cleanRoot);
  assert.deepEqual([clean.ok, clean.cases.length], [true, expectedCases], `the clean copy's cases are valid: ${JSON.stringify(clean.checks)}`);
  const { dir: planted } = copy(t);
  plant(path.join(planted, ...CASES.split('/')));
  plant(path.join(planted, ...RULES.split('/')));
  const result = validateCases(planted);
  assert.deepEqual(result.checks, clean.checks);
  assert.equal(result.ok, clean.ok);
});
