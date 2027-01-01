// Tests for duplicate-sentence detection (RFC-0005 REQ-HRN-014, D7141-033,
// D7141-079, D7141-081).

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { checkDupes } from '../src/dupes.ts';
import { isDupesExempt } from '../src/generated.ts';

const DUPES_CLI = path.resolve(import.meta.dirname, '..', 'src', 'dupes.ts');

function makeTempTree(t: test.TestContext, files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-dupes-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf8');
  }
  return dir;
}

const TWELVE_WORD_SENTENCE = 'Every ingested transcript line keeps its exact original bytes and source provenance.';

test('REQ-HRN-014 clean repository with unique 12+ word sentences passes', (t) => {
  const dir = makeTempTree(t, {
    'docs/a.md': '# Alpha\n\nEvery ingested transcript line keeps its exact original bytes and source provenance.\n',
    'docs/b.md': '# Beta\n\nAnother completely distinct twelve word sentence describing a totally different subsystem behavior.\n',
  });
  const result = checkDupes(dir);
  assert.equal(result.ok, true);
  assert.deepEqual(result.findings, []);
  assert.deepEqual(result.checked.sort(), ['docs/a.md', 'docs/b.md']);
});

test('REQ-HRN-014 reports both file and line locations when a 12-word sentence repeats across two .md files', (t) => {
  const dir = makeTempTree(t, {
    'docs/a.md': `# Alpha\n\nIntro paragraph.\n\n${TWELVE_WORD_SENTENCE}\n`,
    'docs/b.md': `# Beta\n\n${TWELVE_WORD_SENTENCE}\n`,
  });
  const result = checkDupes(dir);
  assert.equal(result.ok, false);
  assert.equal(result.findings.length, 1);
  const finding = result.findings[0]!;
  assert.ok(finding.wordCount >= 12);
  assert.deepEqual(finding.locations, [
    { file: 'docs/a.md', line: 5 },
    { file: 'docs/b.md', line: 3 },
  ]);
});

test('REQ-HRN-014 detects duplicate sentences wrapped at different line widths', (t) => {
  const dir = makeTempTree(t, {
    'docs/a.md': '# Alpha\n\nEvery ingested transcript line keeps its exact\noriginal bytes and source provenance.\n',
    'docs/b.md': '# Beta\n\nEvery ingested\ntranscript line keeps\nits exact original bytes\nand source provenance.\n',
  });
  const result = checkDupes(dir);
  assert.equal(result.ok, false);
  assert.equal(result.findings.length, 1);
  assert.deepEqual(result.findings[0]!.locations, [
    { file: 'docs/a.md', line: 3 },
    { file: 'docs/b.md', line: 3 },
  ]);
});

test('REQ-HRN-014 ignores sentences shorter than 12 words and same-file repetition', (t) => {
  const elevenWords = 'One two three four five six seven eight nine ten eleven.';
  const dir = makeTempTree(t, {
    'docs/a.md': `# Alpha\n\n${elevenWords}\n\n${TWELVE_WORD_SENTENCE}\n\n${TWELVE_WORD_SENTENCE}\n`,
    'docs/b.md': `# Beta\n\n${elevenWords}\n`,
  });
  const result = checkDupes(dir);
  assert.equal(result.ok, true);
  assert.deepEqual(result.findings, []);
});

test('REQ-HRN-014 exempts docs/research/ files (D7141-033)', (t) => {
  const dir = makeTempTree(t, {
    'docs/guide.md': `# Guide\n\n${TWELVE_WORD_SENTENCE}\n`,
    'docs/research/7141-1-note.md': `# Research\n\n${TWELVE_WORD_SENTENCE}\n`,
    'docs/research/7141-2-other.md': `# Other Research\n\n${TWELVE_WORD_SENTENCE}\n`,
  });
  const result = checkDupes(dir);
  assert.equal(result.ok, true);
  assert.deepEqual(result.findings, []);
  assert.deepEqual(result.checked, ['docs/guide.md']);
});

test('REQ-HRN-014 exempts docs/engineering/tool-evaluations/ files (D7141-079)', (t) => {
  const dir = makeTempTree(t, {
    'docs/guide.md': `# Guide\n\n${TWELVE_WORD_SENTENCE}\n`,
    'docs/engineering/tool-evaluations/biome.md': `# Biome\n\n${TWELVE_WORD_SENTENCE}\n`,
    'docs/engineering/tool-evaluations/gitleaks.md': `# Gitleaks\n\n${TWELVE_WORD_SENTENCE}\n`,
  });
  const result = checkDupes(dir);
  assert.equal(result.ok, true);
  assert.deepEqual(result.findings, []);
  assert.deepEqual(result.checked, ['docs/guide.md']);
});

test('REQ-HRN-014 exempts generated files from agents:sync and trace including subagents, rules, REVIEW.md, and docs/traceability.md (D7141-081)', (t) => {
  const dir = makeTempTree(t, {
    'agents/prompts/doc-reviewer.md': `# Doc reviewer\n\n${TWELVE_WORD_SENTENCE}\n`,
    '.claude/agents/doc-reviewer.md': `# Doc reviewer\n\n${TWELVE_WORD_SENTENCE}\n`,
    '.cursor/agents/doc-reviewer.md': `# Doc reviewer\n\n${TWELVE_WORD_SENTENCE}\n`,
    '.agents/agents/doc-reviewer.md': `# Doc reviewer\n\n${TWELVE_WORD_SENTENCE}\n`,
    '.claude/rules/harness.md': `# Harness\n\n${TWELVE_WORD_SENTENCE}\n`,
    '.agents/rules/design-principles.md': `# Principles\n\n${TWELVE_WORD_SENTENCE}\n`,
    '.agents/skills/verify/SKILL.md': `# Verify\n\n${TWELVE_WORD_SENTENCE}\n`,
    'REVIEW.md': `# Review\n\n${TWELVE_WORD_SENTENCE}\n`,
    'docs/engineering/rule-checks.md': `# Rule checks\n\n${TWELVE_WORD_SENTENCE}\n`,
    'docs/engineering/context-profiles.md': `# Context profiles\n\n${TWELVE_WORD_SENTENCE}\n`,
    'docs/engineering/rfc-summary.md': `# RFC summary\n\n${TWELVE_WORD_SENTENCE}\n`,
    'docs/traceability.md': `# Traceability\n\n${TWELVE_WORD_SENTENCE}\n`,
  });
  const result = checkDupes(dir);
  assert.equal(result.ok, true);
  assert.deepEqual(result.findings, []);
  assert.deepEqual(result.checked, ['agents/prompts/doc-reviewer.md']);
});

test('REQ-HRN-014 ignores fenced code blocks, YAML frontmatter, and HTML comments', (t) => {
  const dir = makeTempTree(t, {
    'docs/a.md': [
      '---',
      `description: ${TWELVE_WORD_SENTENCE}`,
      '---',
      '# Alpha',
      '',
      `<!-- ${TWELVE_WORD_SENTENCE} -->`,
      '',
      '```text',
      TWELVE_WORD_SENTENCE,
      '```',
      '',
    ].join('\n'),
    'docs/b.md': `# Beta\n\n${TWELVE_WORD_SENTENCE}\n`,
  });
  const result = checkDupes(dir);
  assert.equal(result.ok, true);
  assert.deepEqual(result.findings, []);
});

test('REQ-HRN-014 CLI exits 1 naming both locations and remediation on duplicates, 0 when clean, 0 on --help', (t) => {
  const helpRun = spawnSync(process.execPath, [DUPES_CLI, '--help'], { encoding: 'utf8' });
  assert.equal(helpRun.status, 0, helpRun.stderr);
  assert.match(helpRun.stdout, /Usage:/i);

  const dupDir = makeTempTree(t, {
    'docs/one.md': `# One\n\n${TWELVE_WORD_SENTENCE}\n`,
    'docs/two.md': `# Two\n\n${TWELVE_WORD_SENTENCE}\n`,
  });
  const failRun = spawnSync(process.execPath, [DUPES_CLI, '--root', dupDir], { encoding: 'utf8' });
  assert.equal(failRun.status, 1, `expected exit 1, got ${failRun.status}\n${failRun.stdout}\n${failRun.stderr}`);
  const combined = `${failRun.stdout}${failRun.stderr}`;
  assert.match(combined, /docs\/one\.md:3/);
  assert.match(combined, /docs\/two\.md:3/);

  const cleanDir = makeTempTree(t, {
    'docs/one.md': `# One\n\n${TWELVE_WORD_SENTENCE}\n`,
  });
  const okRun = spawnSync(process.execPath, [DUPES_CLI, '--root', cleanDir], { encoding: 'utf8' });
  assert.equal(okRun.status, 0, okRun.stderr);
});

test('REQ-HRN-014 exempts docs/progress-history/*.md archive shards from duplicate-sentence checks (D8326-006)', (t) => {
  assert.equal(isDupesExempt('docs/progress-history/2026-12.md'), true);
  assert.equal(isDupesExempt('docs/progress.md'), false);

  const dir = makeTempTree(t, {
    'docs/progress.md': `# Progress log\n\n${TWELVE_WORD_SENTENCE}\n`,
    'docs/progress-history/2026-12.md': `# Archive 2026-12\n\n${TWELVE_WORD_SENTENCE}\n`,
    'docs/progress-history/2026-11.md': `# Archive 2026-11\n\n${TWELVE_WORD_SENTENCE}\n`,
  });
  const result = checkDupes(dir);
  assert.equal(result.ok, true);
  assert.deepEqual(result.findings, []);
  assert.deepEqual(result.checked, ['docs/progress.md']);
});

test('REQ-HRN-014 exempts generated docs/engineering/research-summary.md (D2f16-048)', (t) => {
  const dir = makeTempTree(t, {
    'docs/guide.md': `# Guide\n\n${TWELVE_WORD_SENTENCE}\n`,
    'docs/engineering/research-summary.md': `# Research summary\n\n${TWELVE_WORD_SENTENCE}\n`,
  });
  const result = checkDupes(dir);
  assert.equal(result.ok, true);
  assert.deepEqual(result.findings, []);
  assert.deepEqual(result.checked, ['docs/guide.md']);
});

test('REQ-GOV-074 exempts generated docs/engineering/active-decisions.md from duplicate-sentence checks', (t) => {
  assert.equal(isDupesExempt('docs/engineering/active-decisions.md'), true);
  const dir = makeTempTree(t, {
    'docs/decisions.md': `# Decisions\n\n${TWELVE_WORD_SENTENCE}\n`,
    'docs/engineering/active-decisions.md': `# Active decisions\n\n${TWELVE_WORD_SENTENCE}\n`,
  });
  const result = checkDupes(dir);
  assert.equal(result.ok, true);
  assert.deepEqual(result.findings, []);
  assert.deepEqual(result.checked, ['docs/decisions.md']);
});

test('REQ-HRN-184 exempts docs/engineering/reviews/** (rfcs, compliance, code, docs, RRR-TEMPLATE.md) in isDupesExempt and checkDupes', (t) => {
  const exemptPaths = [
    'docs/engineering/reviews/RRR-TEMPLATE.md',
    'docs/engineering/reviews/README.md',
    'docs/engineering/reviews/rfcs/0001-sample-review-v1.0-2026-12-30-16-00.md',
    'docs/engineering/reviews/compliance/pr-426-2026-12-30-16-00.md',
    'docs/engineering/reviews/code/pr-426-2026-12-30-16-00.md',
    'docs/engineering/reviews/docs/pr-426-2026-12-30-16-00.md',
    'docs\\engineering\\reviews\\rfcs\\0001-sample-review-v1.0-2026-12-30-16-00.md',
  ];
  for (const p of exemptPaths) {
    assert.equal(isDupesExempt(p), true, `expected ${p} to be exempt from lint:dupes`);
  }

  // Non-exempt sibling paths sharing the prefix without a directory boundary stay checked.
  const boundary = 'restore the docs/engineering/reviews/ prefix boundary in isDupesExempt';
  assert.equal(
    isDupesExempt('docs/engineering/reviews-notes.md'),
    false,
    `expected docs/engineering/reviews-notes.md to stay checked by lint:dupes; ${boundary}`,
  );
  assert.equal(isDupesExempt('docs/engineering/guide.md'), false, `expected docs/engineering/guide.md to stay checked by lint:dupes; ${boundary}`);

  const dir = makeTempTree(t, {
    'docs/guide.md': `# Guide\n\n${TWELVE_WORD_SENTENCE}\n`,
    'docs/engineering/reviews/RRR-TEMPLATE.md': `# Template\n\n${TWELVE_WORD_SENTENCE}\n`,
    'docs/engineering/reviews/rfcs/0001-sample-review-v1.0-2026-12-30-16-00.md': `# RFC review\n\n${TWELVE_WORD_SENTENCE}\n`,
    'docs/engineering/reviews/compliance/pr-426-2026-12-30-16-00.md': `# Compliance review\n\n${TWELVE_WORD_SENTENCE}\n`,
    'docs/engineering/reviews/code/pr-426-2026-12-30-16-00.md': `# Code review\n\n${TWELVE_WORD_SENTENCE}\n`,
    'docs/engineering/reviews/docs/pr-426-2026-12-30-16-00.md': `# Doc review\n\n${TWELVE_WORD_SENTENCE}\n`,
  });
  const result = checkDupes(dir);
  const listed = `checked: ${JSON.stringify(result.checked)}; findings: ${JSON.stringify(result.findings)}`;
  assert.equal(result.ok, true, `expected every docs/engineering/reviews/ path to be exempt from lint:dupes; ${listed}`);
  assert.deepEqual(result.findings, [], `expected no findings for docs/engineering/reviews/ paths; ${listed}`);
  assert.deepEqual(result.checked, ['docs/guide.md'], `expected only docs/guide.md to be checked; ${listed}`);
});

test('REQ-HRN-184 CLI passes when duplicates appear only in docs/engineering/reviews/** and still flags non-exempt duplicates', (t) => {
  const cleanDir = makeTempTree(t, {
    'docs/guide.md': `# Guide\n\n${TWELVE_WORD_SENTENCE}\n`,
    'docs/engineering/reviews/RRR-TEMPLATE.md': `# Template\n\n${TWELVE_WORD_SENTENCE}\n`,
    'docs/engineering/reviews/rfcs/0001-sample-review-v1.0-2026-12-30-16-00.md': `# Review\n\n${TWELVE_WORD_SENTENCE}\n`,
  });
  const cleanRun = spawnSync(process.execPath, [DUPES_CLI, '--root', cleanDir], { encoding: 'utf8' });
  assert.equal(cleanRun.status, 0, `expected exit 0 for exempt reviews/**; stderr:\n${cleanRun.stderr}`);

  const dupDir = makeTempTree(t, {
    'docs/guide.md': `# Guide\n\n${TWELVE_WORD_SENTENCE}\n`,
    'docs/engineering/reviews-notes.md': `# Notes\n\n${TWELVE_WORD_SENTENCE}\n`,
    'docs/engineering/reviews/rfcs/0001-sample-review-v1.0-2026-12-30-16-00.md': `# Review\n\n${TWELVE_WORD_SENTENCE}\n`,
  });
  const failRun = spawnSync(process.execPath, [DUPES_CLI, '--root', dupDir], { encoding: 'utf8' });
  const combined = `${failRun.stdout}${failRun.stderr}`;
  assert.equal(failRun.status, 1, `expected exit 1 for non-exempt duplicate; got:\n${combined}`);
  assert.match(combined, /docs\/engineering\/reviews-notes\.md:3/);
  assert.match(combined, /docs\/guide\.md:3/);
  assert.match(combined, /canonical|link/i, `expected canonical-link remediation; got:\n${combined}`);
  assert.equal(
    combined.includes('docs/engineering/reviews/rfcs/0001-sample-review-v1.0-2026-12-30-16-00.md'),
    false,
    `exempt review file must not be reported in findings; got:\n${combined}`,
  );
});
