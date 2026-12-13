// Tests for plain positive instructions check (RFC-0005 REQ-HRN-067,
// D7141-125, D7141-138).

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { checkInstructionText, checkInstructions } from '../src/instructions.ts';

const INSTRUCTIONS_CLI = path.resolve(import.meta.dirname, '..', 'src', 'instructions.ts');

function makeTempTree(t: test.TestContext, files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-instructions-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf8');
  }
  return dir;
}

test('REQ-HRN-067 reports every uppercase booster word with file and line, including mid-sentence Do NOT', () => {
  const text = [
    '# Guide',
    '',
    'You MUST run checks.',
    'Keep logs ALWAYS clean.',
    'Write NEVER in prose.',
    'Please Do NOT skip tests.',
    'This is CRITICAL guidance.',
    'Mark IMPORTANT steps clearly.',
    'Signing is REQUIRED here.',
  ].join('\n');

  const findings = checkInstructionText('AGENTS.md', text);
  const boosters = findings.filter((f) => f.kind === 'booster');
  assert.deepEqual(
    boosters.map((f) => [f.file, f.line, f.match]),
    [
      ['AGENTS.md', 3, 'MUST'],
      ['AGENTS.md', 4, 'ALWAYS'],
      ['AGENTS.md', 5, 'NEVER'],
      ['AGENTS.md', 6, 'NOT'],
      ['AGENTS.md', 7, 'CRITICAL'],
      ['AGENTS.md', 8, 'IMPORTANT'],
      ['AGENTS.md', 9, 'REQUIRED'],
    ],
  );
});

test('REQ-HRN-067 passes lowercase prose containing booster words', () => {
  const text = [
    '# Guide',
    '',
    'Every commit must stay clean, always verified, and never rushed.',
    'This rule is not optional when critical or important steps are required.',
  ].join('\n');

  const findings = checkInstructionText('AGENTS.md', text);
  assert.deepEqual(findings, []);
});

test("REQ-HRN-067 reports headings, list items, and sentences opening with Not, Do not, Don't, or Never in any case", () => {
  const text = [
    '# Guide',
    '',
    '## Do not',
    '',
    '- Never commit real transcripts.',
    "- Don't skip the unit tests.",
    '- Not for production builds.',
    '',
    'Run the checks first. do not push red branches.',
    '"Done." Never skip verification after quoting.',
    'Note that nothing here triggers falsely. Nevertheless keep wording plain.',
  ].join('\n');

  const findings = checkInstructionText('AGENTS.md', text);
  assert.deepEqual(
    findings.map((f) => [f.line, f.kind, f.match.toLowerCase()]),
    [
      [3, 'negated-opening', 'do not'],
      [5, 'negated-opening', 'never'],
      [6, 'negated-opening', "don't"],
      [7, 'negated-opening', 'not'],
      [9, 'negated-opening', 'do not'],
      [10, 'negated-opening', 'never'],
    ],
  );
});

test('REQ-HRN-067 gives the same findings when a sentence is wrapped at two different line widths', () => {
  const wide = '# Guide\n\nFollow the specification closely. Do not edit generated files directly and keep them synced.\n';
  const narrow = '# Guide\n\nFollow the specification closely. Do\nnot edit generated files directly\nand keep them synced.\n';

  const wideFindings = checkInstructionText('AGENTS.md', wide);
  const narrowFindings = checkInstructionText('AGENTS.md', narrow);

  assert.equal(wideFindings.length, 1);
  assert.equal(narrowFindings.length, 1);
  assert.equal(wideFindings[0]!.kind, 'negated-opening');
  assert.equal(narrowFindings[0]!.kind, 'negated-opening');
  assert.equal(wideFindings[0]!.line, 3);
  assert.equal(narrowFindings[0]!.line, 3);
});

test('REQ-HRN-067 skips boosters and negated openings inside double quotes, block quotes, code spans, and fenced code blocks', () => {
  const text = [
    '# Guide',
    '',
    'The commander said "MUST NOT skip this. Never drop it."',
    '',
    '> CRITICAL: Do not edit this quoted block.',
    '> Never touch quoted text.',
    '',
    'Use `NOT` and `Do not` inside inline code spans, or ``ALWAYS`` in double backticks.',
    '',
    '```text',
    'MUST ALWAYS NEVER NOT CRITICAL IMPORTANT REQUIRED',
    'Do not flag code blocks.',
    '```',
    '',
    '~~~md',
    '## Never',
    '~~~',
  ].join('\n');

  const findings = checkInstructionText('AGENTS.md', text);
  assert.deepEqual(findings, []);
});

test('REQ-HRN-067 honors reasoned entries in agents/instructions-allow.json and rejects entries without a reason', (t) => {
  const allowedDir = makeTempTree(t, {
    'AGENTS.md': '# Guide\n\nKeep the literal token CRITICAL for external protocol compatibility.\n',
    'agents/instructions-allow.json': JSON.stringify([
      {
        path: 'AGENTS.md',
        text: 'literal token CRITICAL',
        reason: 'External protocol severity token quoted verbatim.',
      },
    ]),
  });
  const allowedResult = checkInstructions(allowedDir);
  assert.equal(allowedResult.ok, true);
  assert.deepEqual(allowedResult.findings, []);

  const badAllowDir = makeTempTree(t, {
    'AGENTS.md': '# Guide\n\nKeep instructions plain and positive.\n',
    'agents/instructions-allow.json': JSON.stringify([
      {
        path: 'AGENTS.md',
        text: 'CRITICAL',
        reason: '',
      },
    ]),
  });
  const badAllowResult = checkInstructions(badAllowDir);
  assert.equal(badAllowResult.ok, false);
  assert.equal(badAllowResult.findings[0]!.kind, 'allow-list-error');
});

test('REQ-HRN-067 checks all agent-facing files including compliance-verifier.md and rfc-writer.md and skips non-agent-facing files', (t) => {
  const dir = makeTempTree(t, {
    'AGENTS.md': '# Root\n\nRun checks.\n',
    'CLAUDE.md': '@AGENTS.md\n',
    'docs/AGENTS.md': '# Docs\n\nKeep concise.\n',
    'docs/design-principles.md': '# Principles\n\nKeep instructions plain.\n',
    'docs/engineering/agentic-development.md': '# Dev\n\nRun tests first.\n',
    'agents/rules/harness.md': '# Harness\n\nSync after edits.\n',
    'agents/prompts/doc-reviewer.md': '# Doc\n\nReview in place.\n',
    'agents/prompts/compliance-verifier.md': '# Compliance\n\nThis MUST be caught.\n',
    'agents/prompts/rfc-writer.md': '# RFC Writer\n\nNever skip EARS tags.\n',
    'agents/skills/verify/SKILL.md': '# Verify\n\nRun verify.\n',
    'tools/agent-hooks/test/snapshots/hook.snap.txt': 'CRITICAL failure message.\n',
    // Outside agent-facing list: must be skipped.
    'rfcs/0005-agent-harness.md': '# RFC\n\nMUST NOT fail because RFCs are outside lint:instructions.\n',
    'docs/decisions.md': '# Decisions\n\nNever fail on decision records.\n',
    'README.md': '# README\n\nIMPORTANT notice outside agent-facing list.\n',
  });

  const result = checkInstructions(dir);
  assert.equal(result.ok, false);
  const flaggedFiles = new Set(result.findings.map((f) => f.file));
  assert.deepEqual([...flaggedFiles].sort(), [
    'agents/prompts/compliance-verifier.md',
    'agents/prompts/rfc-writer.md',
    'tools/agent-hooks/test/snapshots/hook.snap.txt',
  ]);
  assert.ok(!result.checked.includes('rfcs/0005-agent-harness.md'));
  assert.ok(!result.checked.includes('docs/decisions.md'));
  assert.ok(!result.checked.includes('README.md'));
});

test('REQ-HRN-067 CLI exits 0 when clean, 1 on findings with file/line and remediation, 0 on --help', (t) => {
  const helpRun = spawnSync(process.execPath, [INSTRUCTIONS_CLI, '--help'], { encoding: 'utf8' });
  assert.equal(helpRun.status, 0, helpRun.stderr);
  assert.match(helpRun.stdout, /Usage:/i);

  const failDir = makeTempTree(t, {
    'AGENTS.md': '# Guide\n\nYou MUST pass.\n',
  });
  const failRun = spawnSync(process.execPath, [INSTRUCTIONS_CLI, '--root', failDir], { encoding: 'utf8' });
  assert.equal(failRun.status, 1, `expected exit 1, got ${failRun.status}\n${failRun.stdout}\n${failRun.stderr}`);
  assert.match(`${failRun.stdout}${failRun.stderr}`, /AGENTS\.md:3/);
  assert.match(`${failRun.stdout}${failRun.stderr}`, /MUST/);

  const okDir = makeTempTree(t, {
    'AGENTS.md': '# Guide\n\nKeep instructions plain and positive.\n',
  });
  const okRun = spawnSync(process.execPath, [INSTRUCTIONS_CLI, '--root', okDir], { encoding: 'utf8' });
  assert.equal(okRun.status, 0, okRun.stderr);
});

test('REQ-HRN-067 checks agents/profiles/*.md files for boosters and negated openings and includes clean profiles in checked', (t) => {
  const dir = makeTempTree(t, {
    'agents/profiles/doc-reviewer.md': [
      '---',
      'profile: doc-reviewer',
      '---',
      '',
      '# Context profile: doc-reviewer',
      '',
      'You MUST read the file in full.',
      'Never skip canonical homes.',
      '',
    ].join('\n'),
    'agents/profiles/code-agent.md': [
      '---',
      'profile: code-agent',
      '---',
      '',
      '# Context profile: code-agent',
      '',
      'Read the governing RFCs and area rules in full.',
      '',
    ].join('\n'),
  });

  const result = checkInstructions(dir);
  assert.equal(result.ok, false);
  assert.ok(result.checked.includes('agents/profiles/doc-reviewer.md'));
  assert.ok(result.checked.includes('agents/profiles/code-agent.md'));
  assert.deepEqual(
    result.findings.map((f) => [f.file, f.line, f.kind, f.match]),
    [
      ['agents/profiles/doc-reviewer.md', 7, 'booster', 'MUST'],
      ['agents/profiles/doc-reviewer.md', 8, 'negated-opening', 'Never'],
    ],
  );
});
