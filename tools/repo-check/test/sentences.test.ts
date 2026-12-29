// Property and contract tests for unified linear O(n) countSentences()
// (RFC-0041 REQ-ISS-005, REQ-ISS-015(5); RFC-0040 REQ-GOV-051, REQ-GOV-070; D1062-005).
//
// Uses an existence-guarded dynamic import so commit 1 fails strictly by
// AssertionError (REQ-BLD-043) and commit 2 passes without modifying this file.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { REPO_ROOT } from './fixture-repo.ts';

const MOD_PATH = path.join(REPO_ROOT, 'tools', 'repo-check', 'src', 'sentences.ts');

interface SentencesModule {
  countSentences(text: string): number;
}

async function loadSentences(): Promise<SentencesModule> {
  assert.equal(fs.existsSync(MOD_PATH), true, `expected ${MOD_PATH} to exist`);
  const mod = (await import(pathToFileURL(MOD_PATH).href)) as Partial<SentencesModule>;
  assert.equal(typeof mod.countSentences, 'function', 'sentences.ts must export countSentences');
  return mod as SentencesModule;
}

function lcg(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

test('REQ-ISS-005 property: unified linear O(n) countSentences handles soft-wrapped paragraphs, six abbreviations, versions, decimals, dotted filenames, quotes/brackets, code/links, 0..6 counts and 100 KB < 100 ms ReDoS inputs', async () => {
  const { countSentences } = await loadSentences();

  // Zero-sentence edge cases.
  assert.equal(countSentences(''), 0);
  assert.equal(countSentences('   \n\t  '), 0);
  assert.equal(countSentences('...'), 0);
  assert.equal(countSentences('!!! ???'), 0);

  // REQ-PRC-082 parity cases (must match tools/repo-check/src/progress.ts expectations).
  const parityCases: Array<[string, number]> = [
    ['Added a synthetic option. It also logs one line.', 2],
    ['Moved `a. b. c.` and `x? y! z.` into the tool. It also logs one line.', 2],
    ['Added [the note](https://example.test/a.b.c/d.md) and [a file](research/x.y.md). It also logs one line.', 2],
    ['Added checks, e.g. for pushes, i.e. the slow ones, etc. and fast vs. slow runs. It also logs one line.', 2],
    ['Raised the synthetic RFC to v1.52 and the guide to 2.1.3. It also logs one line.', 2],
    ['First synthetic sentence. Second synthetic\nsentence! Third synthetic sentence?', 3],
    ['Covers hooks, incl. adapters, cf. RFC-0041. Second sentence here.', 2],
    ['He wrote "done." (Also [verified].) Final sentence.', 3],
    ['Update issues-sync.ts and config.yml now. Check output.', 2],
    ['Expanded 9.05x across 112 tasks in v0.1. Needs tightening.', 2],
    ['First line wraps\nonto second line. Second sentence\nhere.', 2],
    ['Unpunctuated single sentence without trailing period', 1],
    ['Shipped v0.1. Next step follows.', 2],
  ];
  for (const [sample, expected] of parityCases) {
    assert.equal(countSentences(sample), expected, `countSentences(${JSON.stringify(sample)})`);
  }

  // Deterministic property generation across 0..6 sentences with embedded noise.
  const nextRand = lcg(0x425005);
  const pick = <T>(arr: readonly T[]): T => arr[Math.floor(nextRand() * arr.length)]!;
  const phrases = [
    'Fixes drift in issues-sync.ts for v0.1',
    'Covers adapters, e.g. Claude and Codex, incl. Windows',
    'Validates 9.05x growth, i.e. 112 tasks vs. baseline',
    'Checks [spec](https://example.test/a.b.c/ref.md) cf. RFC-0041',
    'Strips `a. b! c?` and keeps 2.1.3 intact, etc. safely',
    'Soft wraps\nacross a second line cleanly',
  ];
  const endings = ['.', '!', '?', '."', '.)', '.]', '!"', '?)'];

  for (let count = 0; count <= 6; count += 1) {
    for (let trial = 0; trial < 25; trial += 1) {
      if (count === 0) {
        assert.equal(countSentences(pick(['', '   ', '...', '  . . .  '])), 0);
        continue;
      }
      const parts: string[] = [];
      for (let k = 0; k < count; k += 1) {
        const ending = k === count - 1 && nextRand() < 0.2 ? '' : pick(endings);
        parts.push(`${pick(phrases)}${ending}`);
      }
      const text = parts.join(nextRand() < 0.3 ? '\n' : ' ');
      assert.equal(countSentences(text), count, `expected ${count} sentences for: ${JSON.stringify(text)}`);
    }
  }

  // Linear O(n) ReDoS bounds: 100 KB adversarial inputs must complete in < 100 ms each.
  const descendingTicks: string[] = [];
  for (let len = 450; len >= 10; len -= 1) descendingTicks.push(`${'`'.repeat(len)}a`);
  const adversarial: Array<[string, string]> = [
    ['100 KB dots + trailing char', `${'.'.repeat(100_000)}a`],
    ['100 KB unmatched backticks', '`'.repeat(100_000)],
    ['100 KB unmatched link openers', ']('.repeat(50_000)],
    ['100 KB dot + quotes + trailing char', `.${'"'.repeat(100_000)}a`],
    ['100 KB dots + quotes + trailing char', `${'.'.repeat(50_000)}${'"'.repeat(50_000)}a`],
    ['100 KB descending distinct backtick runs', descendingTicks.join(' ')],
  ];
  for (const [label, payload] of adversarial) {
    const start = performance.now();
    const result = countSentences(payload);
    const elapsed = performance.now() - start;
    assert.equal(typeof result, 'number', `${label} returns a number`);
    assert.ok(elapsed < 100, `expected ${label} (${payload.length} B) to finish in < 100 ms, took ${elapsed.toFixed(1)} ms`);
  }
});

test('REQ-ISS-015: sentences.ts stays a zero-dependency leaf helper with zero yaml or agent-hooks imports', async () => {
  await loadSentences();
  const src = fs.readFileSync(MOD_PATH, 'utf8');
  assert.doesNotMatch(src, /from\s+['"]yaml['"]/, 'sentences.ts must not import yaml');
  assert.doesNotMatch(src, /agent-hooks/, 'sentences.ts must not import from tools/agent-hooks');
});
