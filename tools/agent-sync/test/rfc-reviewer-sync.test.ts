// Unit tests for rfc-reviewer harness sync artifacts (RFC-0005 REQ-HRN-179,
// D8326-016, D40ff-008).

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { runSync } from '../src/sync.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');

function readRepoFile(relPosix: string): string {
  const abs = path.join(REPO_ROOT, ...relPosix.split('/'));
  assert.equal(fs.existsSync(abs), true, `expected ${relPosix} to exist`);
  return fs.readFileSync(abs, 'utf8');
}

test('REQ-HRN-179 agents/ holds canonical rfc-reviewer sources and agents:sync --check passes', () => {
  readRepoFile('agents/skills/rfc-reviewer/SKILL.md');
  readRepoFile('agents/profiles/rfc-reviewer.md');
  readRepoFile('agents/prompts/rfc-reviewer.md');

  const result = runSync(REPO_ROOT, { check: true });
  assert.equal(result.ok, true, `agents:sync --check failed:\n${result.errors.join('\n')}`);
});

test('REQ-HRN-179 agents:sync generates read-only rfc-reviewer subagents across all four harnesses with profile body', () => {
  const profileMarker = 'Context profile: rfc-reviewer';

  const claudeAgent = readRepoFile('.claude/agents/rfc-reviewer.md');
  assert.match(claudeAgent, /^disallowedTools:\s*\[Edit,\s*Write,\s*NotebookEdit\]$/m, '.claude/agents/rfc-reviewer.md must set read-only disallowedTools');
  assert.ok(claudeAgent.includes('agents/prompts/rfc-reviewer.md'), '.claude/agents/rfc-reviewer.md must note its source prompt');
  assert.ok(claudeAgent.includes(profileMarker), '.claude/agents/rfc-reviewer.md must append agents/profiles/rfc-reviewer.md body');

  const cursorAgent = readRepoFile('.cursor/agents/rfc-reviewer.md');
  assert.match(cursorAgent, /^readonly:\s*true$/m, '.cursor/agents/rfc-reviewer.md must set readonly: true');
  assert.ok(cursorAgent.includes('agents/prompts/rfc-reviewer.md'), '.cursor/agents/rfc-reviewer.md must note its source prompt');
  assert.ok(cursorAgent.includes(profileMarker), '.cursor/agents/rfc-reviewer.md must append agents/profiles/rfc-reviewer.md body');

  const agyAgent = readRepoFile('.agents/agents/rfc-reviewer.md');
  assert.match(
    agyAgent,
    /^tools:\s*\[read_file,\s*run_command,\s*invoke_subagent,\s*send_message\]$/m,
    '.agents/agents/rfc-reviewer.md must declare read-only + subagent tools',
  );
  assert.ok(agyAgent.includes('agents/prompts/rfc-reviewer.md'), '.agents/agents/rfc-reviewer.md must note its source prompt');
  assert.ok(agyAgent.includes(profileMarker), '.agents/agents/rfc-reviewer.md must append agents/profiles/rfc-reviewer.md body');

  const codexAgent = readRepoFile('.codex/agents/rfc-reviewer.toml');
  assert.ok(codexAgent.includes('agents/prompts/rfc-reviewer.md'), '.codex/agents/rfc-reviewer.toml must note its source prompt');
  assert.ok(codexAgent.includes(profileMarker), '.codex/agents/rfc-reviewer.toml must append agents/profiles/rfc-reviewer.md body');
});

test('REQ-HRN-179 agents:sync generates synced rfc-reviewer skill directories', () => {
  const sourceSkill = readRepoFile('agents/skills/rfc-reviewer/SKILL.md');
  const claudeSkill = readRepoFile('.claude/skills/rfc-reviewer/SKILL.md');
  const agySkill = readRepoFile('.agents/skills/rfc-reviewer/SKILL.md');

  assert.equal(claudeSkill, sourceSkill, '.claude/skills/rfc-reviewer/SKILL.md must match agents/skills/rfc-reviewer/SKILL.md');
  assert.equal(agySkill, sourceSkill, '.agents/skills/rfc-reviewer/SKILL.md must match agents/skills/rfc-reviewer/SKILL.md');
});
