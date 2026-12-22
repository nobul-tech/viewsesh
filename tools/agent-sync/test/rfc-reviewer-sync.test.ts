// Tests for canonical rfc-reviewer sources and native cross-harness subagent
// generation (RFC-0005 REQ-HRN-179, REQ-HRN-252; D8326-016). Each fixture
// repository is created under os.tmpdir() and removed after its test.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';
import { runSync } from '../src/sync.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const CODEX_JSON_PATH = path.join(REPO_ROOT, 'agents', 'codex.json');

type Tree = Record<string, string>;

const DOC_REVIEWER_PROMPT = `---
name: doc-reviewer
description: Independent review of one Markdown file.
---

# Doc reviewer

Review one Markdown file and return a verdict.
`;

const CODE_REVIEWER_PROMPT = `---
name: code-reviewer
description: Independent, read-only review of one change.
---

# Code reviewer

Review the diff and tests without editing files.
`;

const COMPLIANCE_VERIFIER_PROMPT = `---
name: compliance-verifier
description: Independent, read-only compliance check against RFCs and decisions.
---

# Compliance verifier

Verify compliance with RFCs, settled decisions and design principles.
`;

const RFC_WRITER_PROMPT = `---
name: rfc-writer
description: Saved prompt for writing compliant RFCs.
---

# RFC writer

Write compliant RFCs following RFC-0000.
`;

const RFC_REVIEWER_PROMPT = `---
name: rfc-reviewer
description: Independent, read-only multi-pass review of viewsesh RFCs.
---

# RFC reviewer

Run Pass 0 through Pass 5 without editing repository files.
`;

const RFC_REVIEWER_PROFILE_BODY = 'Read the target RFC, RFC-0000 and decisions in full before issuing findings.\n';

function makeRfcReviewerProfile(body = RFC_REVIEWER_PROFILE_BODY): string {
  return `---
profile: rfc-reviewer
description: Context profile for independent RFC engineering review.
read-full:
  - "{rfc}"
  - "{brief}"
search:
  - "{named}"
budget: 600000
---

${body}`;
}

const RFC_REVIEWER_SKILL = `---
name: rfc-reviewer
target-version: v0.0
description: Multi-pass RFC engineering review skill with five-category taxonomy.
---

# Independent RFC engineering review

Execute Pass 0 followed by Passes 1 through 5 across Users, Developers and AI Agents.
`;

const DEFAULT_PRINCIPLES = `# viewsesh design principles

v1.1 (2026-12-22): synthetic fixture principles.

Earlier entries: [design-principles-history.md](design-principles-history.md).

- **P12 RFC-lite and test-driven.** Follow RFC-0000.
`;

const DEFAULT_AGENTS = `# viewsesh agent guide

@docs/design-principles.md

## Process for every task

Follow TDD.
`;

const DEFAULT_CLAUDE = `@AGENTS.md
@docs/design-principles.md

## Claude Code

Start sessions at the repository root.
`;

function enrolledTree(overrides: Tree = {}): Tree {
  const tree: Tree = {
    'AGENTS.md': DEFAULT_AGENTS,
    'CLAUDE.md': DEFAULT_CLAUDE,
    'docs/design-principles.md': DEFAULT_PRINCIPLES,
    'docs/design-principles-history.md': '# History\n',
    'agents/prompts/doc-reviewer.md': DOC_REVIEWER_PROMPT,
    'agents/prompts/code-reviewer.md': CODE_REVIEWER_PROMPT,
    'agents/prompts/compliance-verifier.md': COMPLIANCE_VERIFIER_PROMPT,
    'agents/prompts/rfc-writer.md': RFC_WRITER_PROMPT,
    'agents/prompts/rfc-reviewer.md': RFC_REVIEWER_PROMPT,
    'agents/profiles/rfc-reviewer.md': makeRfcReviewerProfile(),
    'agents/skills/rfc-reviewer/SKILL.md': RFC_REVIEWER_SKILL,
  };
  assert.equal(fs.existsSync(CODEX_JSON_PATH), true, 'expected agents/codex.json in repository root');
  tree['agents/codex.json'] = fs.readFileSync(CODEX_JSON_PATH, 'utf8');
  return { ...tree, ...overrides };
}

function createFixtureRepo(t: TestContext, files: Tree): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-rfc-reviewer-sync-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf8');
  }
  return dir;
}

function readExisting(dir: string, rel: string): string {
  const abs = path.join(dir, ...rel.split('/'));
  assert.equal(fs.existsSync(abs), true, `expected ${rel} to exist after agents:sync`);
  return fs.readFileSync(abs, 'utf8');
}

function withoutKey(tree: Tree, dropKey: string): Tree {
  const copy: Tree = {};
  for (const [key, value] of Object.entries(tree)) {
    if (key !== dropKey) copy[key] = value;
  }
  return copy;
}

test('REQ-HRN-179 generates read-only native rfc-reviewer subagents with embedded profile body across CC, CU, AG and CD plus synced skills', (t) => {
  const dir = createFixtureRepo(t, enrolledTree());
  const synced = runSync(dir, { check: false });
  assert.equal(synced.ok, true, `expected sync to succeed; errors:\n${synced.errors.join('\n')}`);

  const claude = readExisting(dir, '.claude/agents/rfc-reviewer.md');
  assert.match(claude, /^---\nname: rfc-reviewer\ndescription: .+\nmodel: inherit\ndisallowedTools: \[Edit, Write, NotebookEdit\]\n---\n/);
  assert.ok(claude.includes('Run Pass 0 through Pass 5 without editing repository files.'), 'Claude rfc-reviewer embeds prompt body');
  assert.ok(claude.includes(RFC_REVIEWER_PROFILE_BODY.trim()), 'Claude rfc-reviewer embeds profile body');
  assert.equal(claude.includes('budget: 600000'), false, 'Claude rfc-reviewer strips profile frontmatter');

  const cursor = readExisting(dir, '.cursor/agents/rfc-reviewer.md');
  assert.match(cursor, /^---\nname: rfc-reviewer\ndescription: .+\nmodel: inherit\nreadonly: true\n---\n/);
  assert.ok(cursor.includes('Run Pass 0 through Pass 5 without editing repository files.'), 'Cursor rfc-reviewer embeds prompt body');
  assert.ok(cursor.includes(RFC_REVIEWER_PROFILE_BODY.trim()), 'Cursor rfc-reviewer embeds profile body');
  assert.equal(cursor.includes('budget: 600000'), false, 'Cursor rfc-reviewer strips profile frontmatter');

  const agy = readExisting(dir, '.agents/agents/rfc-reviewer.md');
  assert.match(agy, /^---\nname: rfc-reviewer\ndescription: .+\nmodel: inherit\ntools: \[read_file, run_command, send_message\]\n---\n/);
  assert.ok(agy.includes('Run Pass 0 through Pass 5 without editing repository files.'), 'Antigravity rfc-reviewer embeds prompt body');
  assert.ok(agy.includes(RFC_REVIEWER_PROFILE_BODY.trim()), 'Antigravity rfc-reviewer embeds profile body');
  assert.equal(agy.includes('budget: 600000'), false, 'Antigravity rfc-reviewer strips profile frontmatter');

  const codex = readExisting(dir, '.codex/agents/rfc-reviewer.toml');
  assert.match(codex, /^name\s*=\s*["']rfc-reviewer["']/m);
  assert.match(codex, /^description\s*=\s*["']\S/m);
  assert.match(codex, /^developer_instructions\s*=\s*["']/m);
  const promptIdx = codex.indexOf('Run Pass 0 through Pass 5 without editing repository files.');
  const profileIdx = codex.indexOf(RFC_REVIEWER_PROFILE_BODY.trim());
  assert.ok(promptIdx > codex.indexOf('developer_instructions'), 'Codex developer_instructions embeds prompt body');
  assert.ok(profileIdx > promptIdx, 'Codex developer_instructions embeds profile body after prompt');

  assert.equal(readExisting(dir, '.claude/skills/rfc-reviewer/SKILL.md'), RFC_REVIEWER_SKILL);
  assert.equal(readExisting(dir, '.agents/skills/rfc-reviewer/SKILL.md'), RFC_REVIEWER_SKILL);

  const check = runSync(dir, { check: true });
  assert.equal(check.ok, true, `expected --check to pass after sync; errors:\n${check.errors.join('\n')}`);
});

test('REQ-HRN-179 detects drift and deletion of generated rfc-reviewer files in --check mode naming the file and npm run agents:sync', (t) => {
  const dir = createFixtureRepo(t, enrolledTree());
  const synced = runSync(dir, { check: false });
  assert.equal(synced.ok, true, `expected initial sync to succeed; errors:\n${synced.errors.join('\n')}`);

  const targets = [
    '.claude/agents/rfc-reviewer.md',
    '.cursor/agents/rfc-reviewer.md',
    '.agents/agents/rfc-reviewer.md',
    '.codex/agents/rfc-reviewer.toml',
    '.claude/skills/rfc-reviewer/SKILL.md',
    '.agents/skills/rfc-reviewer/SKILL.md',
  ];

  for (const rel of targets) {
    const original = readExisting(dir, rel);
    const abs = path.join(dir, ...rel.split('/'));

    // Drifted file
    fs.writeFileSync(abs, `${original}\n# drifted\n`, 'utf8');
    const drifted = runSync(dir, { check: true });
    assert.equal(drifted.ok, false, `--check must fail when ${rel} drifts`);
    assert.ok(
      drifted.errors.some((err) => err.includes(rel) && err.includes('npm run agents:sync')),
      `expected drift error naming ${rel} and npm run agents:sync; got:\n${drifted.errors.join('\n')}`,
    );

    // Deleted file
    fs.rmSync(abs);
    const missing = runSync(dir, { check: true });
    assert.equal(missing.ok, false, `--check must fail when ${rel} is deleted`);
    assert.ok(
      missing.errors.some((err) => err.includes(rel) && err.includes('npm run agents:sync')),
      `expected missing error naming ${rel} and npm run agents:sync; got:\n${missing.errors.join('\n')}`,
    );

    // Re-sync restores clean state
    const restored = runSync(dir, { check: false });
    assert.equal(restored.ok, true, `re-sync failed for ${rel}:\n${restored.errors.join('\n')}`);
    assert.equal(readExisting(dir, rel), original, `re-sync restores exact contents of ${rel}`);
    assert.equal(runSync(dir, { check: true }).ok, true, `--check passes after restoring ${rel}`);
  }
});

test('REQ-HRN-179 fails when any canonical rfc-reviewer source is missing in an enrolled repository', (t) => {
  const canonicalSources = ['agents/prompts/rfc-reviewer.md', 'agents/profiles/rfc-reviewer.md', 'agents/skills/rfc-reviewer/SKILL.md'] as const;

  // Enrollment via presence of sibling rfc-reviewer canonical sources
  for (const missingSource of canonicalSources) {
    const dir = createFixtureRepo(t, withoutKey(enrolledTree(), missingSource));
    for (const check of [false, true]) {
      const res = runSync(dir, { check });
      assert.equal(res.ok, false, `expected failure (check=${String(check)}) when ${missingSource} is missing`);
      const joined = res.errors.join('\n');
      assert.ok(joined.includes('REQ-HRN-179'), `expected REQ-HRN-179 citation for ${missingSource}; got:\n${joined}`);
      assert.ok(joined.includes(missingSource), `expected missing path ${missingSource}; got:\n${joined}`);
      assert.match(joined, /restore|add|create|agents:sync/i, `expected remediation action for ${missingSource}; got:\n${joined}`);
    }
  }

  // Enrollment via rfcs/0005-agent-harness.md defining REQ-HRN-179 even when all three sources are absent
  const rfc0005Stub = [
    '# RFC-0005: Agent harness',
    '',
    '| ID | Requirement (EARS) |',
    '| --- | --- |',
    '| REQ-HRN-179 | Canonical rfc-reviewer sources. [example] |',
    '',
  ].join('\n');
  let rfcEnrolled = enrolledTree({ 'rfcs/0005-agent-harness.md': rfc0005Stub });
  for (const source of canonicalSources) rfcEnrolled = withoutKey(rfcEnrolled, source);
  const rfcDir = createFixtureRepo(t, rfcEnrolled);
  const rfcRes = runSync(rfcDir, { check: true });
  assert.equal(rfcRes.ok, false, 'expected failure when rfcs/0005-agent-harness.md defines REQ-HRN-179 and canonical sources are absent');
  const rfcJoined = rfcRes.errors.join('\n');
  assert.ok(rfcJoined.includes('REQ-HRN-179'), `expected REQ-HRN-179 citation; got:\n${rfcJoined}`);
  for (const source of canonicalSources) {
    assert.ok(rfcJoined.includes(source), `expected error naming ${source}; got:\n${rfcJoined}`);
  }
  assert.match(rfcJoined, /restore|add|create|agents:sync/i, `expected remediation action; got:\n${rfcJoined}`);

  // Non-enrolled minimal fixture without any rfc-reviewer source or REQ-HRN-179 stays unaffected
  let minimal = enrolledTree();
  for (const source of canonicalSources) minimal = withoutKey(minimal, source);
  const minimalDir = createFixtureRepo(t, minimal);
  const minimalSync = runSync(minimalDir, { check: false });
  assert.equal(minimalSync.ok, true, `non-enrolled fixture should sync cleanly; errors:\n${minimalSync.errors.join('\n')}`);
  assert.equal(runSync(minimalDir, { check: true }).ok, true, 'non-enrolled fixture passes --check');
});

test('REQ-HRN-179 REQ-HRN-252 embeds a 2,000-char rfc-reviewer profile body and fails on 2,001 chars', (t) => {
  const lead = 'Read target RFC and RFC-0000 in full.\n';
  const body2000 = `${lead}${'a'.repeat(2000 - lead.length - 1)}\n`;
  assert.equal(body2000.length, 2000);

  const okDir = createFixtureRepo(t, enrolledTree({ 'agents/profiles/rfc-reviewer.md': makeRfcReviewerProfile(body2000) }));
  const okSync = runSync(okDir, { check: false });
  assert.equal(okSync.ok, true, `expected 2,000-char profile body to pass; errors:\n${okSync.errors.join('\n')}`);
  const claudeAgent = readExisting(okDir, '.claude/agents/rfc-reviewer.md');
  assert.ok(claudeAgent.includes(lead.trim()), 'generated rfc-reviewer subagent embeds the 2,000-char profile body');

  const body2001 = `${lead}${'a'.repeat(2001 - lead.length - 1)}\n`;
  assert.equal(body2001.length, 2001);
  const failDir = createFixtureRepo(t, enrolledTree({ 'agents/profiles/rfc-reviewer.md': makeRfcReviewerProfile(body2001) }));
  const failSync = runSync(failDir, { check: false });
  assert.equal(failSync.ok, false, 'expected 2,001-char rfc-reviewer profile body to fail');
  const joined = failSync.errors.join('\n');
  assert.ok(joined.includes('REQ-HRN-252'), `expected REQ-HRN-252 error; got:\n${joined}`);
  assert.ok(joined.includes('agents/profiles/rfc-reviewer.md'), `expected error naming agents/profiles/rfc-reviewer.md; got:\n${joined}`);
});

test('REQ-HRN-179 live repository holds canonical rfc-reviewer sources and synced native subagents across all four harnesses', () => {
  const requiredPaths = [
    'agents/prompts/rfc-reviewer.md',
    'agents/profiles/rfc-reviewer.md',
    'agents/skills/rfc-reviewer/SKILL.md',
    '.claude/agents/rfc-reviewer.md',
    '.cursor/agents/rfc-reviewer.md',
    '.agents/agents/rfc-reviewer.md',
    '.codex/agents/rfc-reviewer.toml',
    '.claude/skills/rfc-reviewer/SKILL.md',
    '.agents/skills/rfc-reviewer/SKILL.md',
  ];

  for (const rel of requiredPaths) {
    assert.equal(fs.existsSync(path.join(REPO_ROOT, ...rel.split('/'))), true, `expected ${rel} in repository root`);
  }

  const check = runSync(REPO_ROOT, { check: true });
  assert.equal(check.ok, true, `expected runSync(REPO_ROOT, { check: true }) to pass; errors:\n${check.errors.join('\n')}`);
});
