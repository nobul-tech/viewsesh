// Unit tests for rfc-reviewer harness sync artifacts (RFC-0005 REQ-HRN-179,
// D8326-016, D40ff-008).

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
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

test('REQ-HRN-179 agents:sync --check fails on drifted generated rfc-reviewer file and missing canonical source', (t) => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-rfc-reviewer-sync-'));
  t.after(() => fs.rmSync(tmpRoot, { recursive: true, force: true, maxRetries: 5 }));

  const writeFixture = (relPosix: string, content: string): void => {
    const abs = path.join(tmpRoot, ...relPosix.split('/'));
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf8');
  };

  const minimalFiles: Record<string, string> = {
    'AGENTS.md': '# viewsesh agent guide\n\n@docs/design-principles.md\n',
    'CLAUDE.md': '@AGENTS.md\n@docs/design-principles.md\n',
    'docs/design-principles.md':
      '# viewsesh design principles\n\nv1.0 (2026-12-22): fixture.\n\nEarlier entries: [design-principles-history.md](design-principles-history.md).\n',
    'docs/design-principles-history.md': '# History\n',
    'agents/prompts/doc-reviewer.md': '---\nname: doc-reviewer\ndescription: Independent review of one Markdown file.\n---\n\n# Doc reviewer\n',
    'agents/prompts/code-reviewer.md': '---\nname: code-reviewer\ndescription: Independent read-only review.\n---\n\n# Code reviewer\n',
    'agents/prompts/compliance-verifier.md': '---\nname: compliance-verifier\ndescription: Independent compliance check.\n---\n\n# Compliance verifier\n',
    'agents/prompts/rfc-writer.md': '---\nname: rfc-writer\ndescription: Saved prompt for writing RFCs.\n---\n\n# RFC writer\n',
    'agents/prompts/rfc-reviewer.md': '---\nname: rfc-reviewer\ndescription: Independent read-only RFC review.\n---\n\n# RFC reviewer\n',
    'agents/profiles/rfc-reviewer.md':
      '---\nprofile: rfc-reviewer\ndescription: Context profile for rfc-reviewer.\nread-full: [AGENTS.md]\nsearch: [docs/design-principles.md]\nbudget: 200000\n---\n\n# Context profile: rfc-reviewer\n\nLoad AGENTS.md.\n',
    'agents/skills/rfc-reviewer/SKILL.md': '---\nname: rfc-reviewer\ndescription: Independent RFC review skill.\n---\n\n# RFC reviewer skill\n',
  };

  for (const [rel, content] of Object.entries(minimalFiles)) {
    writeFixture(rel, content);
  }

  const synced = runSync(tmpRoot, { check: false });
  assert.equal(synced.ok, true, `initial temp-repo sync failed:\n${synced.errors.join('\n')}`);

  const cleanCheck = runSync(tmpRoot, { check: true });
  assert.equal(cleanCheck.ok, true, `clean temp-repo check failed:\n${cleanCheck.errors.join('\n')}`);

  // Case 1: drift a generated rfc-reviewer file
  const driftedPath = path.join(tmpRoot, '.claude', 'agents', 'rfc-reviewer.md');
  fs.appendFileSync(driftedPath, '\n<!-- drifted -->\n', 'utf8');
  const driftedResult = runSync(tmpRoot, { check: true });
  assert.equal(driftedResult.ok, false, 'expected agents:sync --check to fail on drifted .claude/agents/rfc-reviewer.md');
  assert.ok(
    driftedResult.errors.some((e) => e.includes('.claude/agents/rfc-reviewer.md') && e.includes('npm run agents:sync')),
    `expected drift error naming .claude/agents/rfc-reviewer.md and npm run agents:sync; got:\n${driftedResult.errors.join('\n')}`,
  );

  // Restore clean state, then Case 2: delete canonical source agents/prompts/rfc-reviewer.md
  runSync(tmpRoot, { check: false });
  fs.rmSync(path.join(tmpRoot, 'agents', 'prompts', 'rfc-reviewer.md'));
  const missingResult = runSync(tmpRoot, { check: true });
  assert.equal(missingResult.ok, false, 'expected agents:sync --check to fail when agents/prompts/rfc-reviewer.md is missing');
  assert.ok(
    missingResult.errors.some(
      (e) => e.includes('REQ-HRN-179') && e.includes('agents/prompts/rfc-reviewer.md') && /restore/i.test(e) && e.includes('npm run agents:sync'),
    ),
    `expected missing-source error naming agents/prompts/rfc-reviewer.md, restoration, and npm run agents:sync; got:\n${missingResult.errors.join('\n')}`,
  );
});
