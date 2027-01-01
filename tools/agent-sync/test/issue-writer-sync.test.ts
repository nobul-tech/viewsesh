// Tests for RFC-0041 REQ-ISS-019 (supersedes REQ-ISS-016): canonical issue-writer
// skill, prompt, and profile in agents/, ISS-1..ISS-5 area-rule registration in
// build.md, issue-preflight guidance in harness.md, four-harness agent-sync
// generation, OpenCode opencode.jsonc instructions baseline, the soft issue-writer
// profile budget (REQ-HRN-294), and the hard context/instruction caps.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';
import { lintSkills } from '../../harness-eval/src/eval.ts';
import { checkInstructionText, loadAllowList } from '../../md-lint/src/instructions.ts';
import { runSync } from '../src/sync.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const SYNC_SCRIPT = path.resolve(import.meta.dirname, '..', 'src', 'sync.ts');
const INSTRUCTIONS_SCRIPT = path.resolve(REPO_ROOT, 'tools', 'md-lint', 'src', 'instructions.ts');

type Tree = Record<string, string>;

const DOC_REVIEWER_PROMPT = `---
name: doc-reviewer
description: Independent review of one Markdown file.
---

# Doc reviewer

Review one Markdown file and return a verdict.

Edit only the file under review (\`REQ-HRN-183\`); leave \`git add\`, \`commit\` and \`push\` to the calling session or mission.
`;

const CODE_REVIEWER_PROMPT = `---
name: code-reviewer
description: Independent, read-only review of one change.
---

# Code reviewer

Review the diff and tests without editing files.

Write only review records (\`REQ-HRN-183\`); leave \`git add\`, \`commit\` and \`push\` to the calling session or mission.
`;

const COMPLIANCE_VERIFIER_PROMPT = `---
name: compliance-verifier
description: Independent, read-only compliance check against RFCs and decisions.
---

# Compliance verifier

Verify compliance with RFCs, settled decisions and design principles.

Write only review records (\`REQ-HRN-183\`); leave \`git add\`, \`commit\` and \`push\` to the calling session or mission.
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
description: Independent, read-only RFC review orchestrator.
---

# RFC reviewer

Orchestrate isolated Pass 0 and Passes 1 to 4 without editing files.

Write only review records (\`REQ-HRN-183\`); leave \`git add\`, \`commit\` and \`push\` to the calling session or mission.
`;

const ISSUE_WRITER_PROMPT_FIXTURE = `---
name: issue-writer
description: Author, validate and file compliant viewsesh GitHub issues under RFC-0041 and RFC-0042.
---

# Issue writer

Draft and validate issues from docs/engineering/rfcs/0041-github-issue-governance-reference.md via npm run check:issue and gh issue create --body-file.

Write issue bodies in scratch (\`REQ-HRN-183\`); leave \`git add\`, \`commit\` and \`push\` to the calling session or mission.
`;

const ISSUE_WRITER_PROFILE_FIXTURE = `---
profile: issue-writer
description: Context profile for authoring viewsesh GitHub issues.
read-full:
  - "{brief}"
search: []
budget: 360000
---

# Context profile: issue-writer

Read the canonical issue schema supplement and run npm run check:issue before filing.
`;

const ISSUE_WRITER_SKILL_FIXTURE = `---
name: issue-writer
target-version: v0.0
description: "Draft, validate and file viewsesh GitHub issues with native metadata and check:issue."
---

# Issue writer skill

Follow the six-step workflow from docs/engineering/rfcs/0041-github-issue-governance-reference.md.
`;

const DEFAULT_PRINCIPLES = `# viewsesh design principles

v1.1 (2026-12-10): initial fixture version.

Earlier entries: [design-principles-history.md](design-principles-history.md).

- **P1 Example.** See [decisions.md](decisions.md).
`;

const DEFAULT_AGENTS = `# viewsesh agent guide

@docs/design-principles.md

## Hard rules

- Commit only synthetic fixtures; real transcripts stay local (D7141-010).
`;

const DEFAULT_CLAUDE = `@AGENTS.md
@docs/design-principles.md

## Claude Code

Start sessions at the repository root.
`;

const ALL_AREAS: readonly (readonly [string, readonly string[], string])[] = [
  ['ingest', ['packages/core/src/adapters/**'], 'REQ-ISS-016'],
  ['store', ['packages/core/src/store/**'], 'unenforced'],
  ['rfcs', ['rfcs/**', 'docs/engineering/rfcs/**'], 'review'],
  ...[
    ['provenance', 'packages/core/src/provenance/**'],
    ['search', 'packages/core/src/search/**'],
    ['files-logging', 'packages/core/src/files/**'],
    ['exports', 'packages/core/src/exports/**'],
    ['ui', 'apps/desktop/src/renderer/**'],
    ['cli', 'packages/cli/**'],
    ['updates', 'apps/desktop/src/updates/**'],
    ['app-security', 'apps/desktop/src/main/**'],
    ['build', 'tools/repo-check/**'],
    ['harness', 'tools/agent-sync/**'],
    ['tests', 'fixtures/**'],
  ].map(([n, g]): readonly [string, readonly string[], string] => [n, [g], 'REQ-ISS-016']),
];

function stripJsonc(raw: string): string {
  let out = '';
  let inStr = false;
  for (let i = 0; i < raw.length; ) {
    const ch = raw[i];
    if (inStr) {
      out += ch;
      if (ch === '\\' && i + 1 < raw.length) {
        out += raw[i + 1];
        i += 2;
        continue;
      }
      if (ch === '"') inStr = false;
      i += 1;
      continue;
    }
    if (ch === '"') {
      inStr = true;
      out += ch;
      i += 1;
      continue;
    }
    if (ch === '/' && raw[i + 1] === '/') {
      i += 2;
      while (i < raw.length && raw[i] !== '\n') i += 1;
      continue;
    }
    if (ch === '/' && raw[i + 1] === '*') {
      i += 2;
      while (i + 1 < raw.length && !(raw[i] === '*' && raw[i + 1] === '/')) i += 1;
      i += 2;
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}

function splitFrontmatter(raw: string): { fm: string; body: string } {
  const norm = raw.replace(/\r\n/g, '\n');
  assert.ok(norm.startsWith('---\n'), 'expected opening YAML frontmatter delimiter');
  const end = norm.indexOf('\n---\n', 4);
  assert.ok(end !== -1, 'expected closing YAML frontmatter delimiter');
  const fm = norm.slice(4, end);
  const body = norm.slice(end + 5).replace(/^\n+/, '');
  return { fm, body };
}

function createFixtureRepo(t: TestContext, files: Tree): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-issue-writer-sync-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf8');
  }
  return dir;
}

function baseTree(overrides: Tree = {}): Tree {
  return {
    'AGENTS.md': DEFAULT_AGENTS,
    'CLAUDE.md': DEFAULT_CLAUDE,
    'docs/design-principles.md': DEFAULT_PRINCIPLES,
    'docs/design-principles-history.md': '# History\n',
    'agents/prompts/doc-reviewer.md': DOC_REVIEWER_PROMPT,
    'agents/prompts/code-reviewer.md': CODE_REVIEWER_PROMPT,
    'agents/prompts/compliance-verifier.md': COMPLIANCE_VERIFIER_PROMPT,
    'agents/prompts/rfc-writer.md': RFC_WRITER_PROMPT,
    'agents/prompts/rfc-reviewer.md': RFC_REVIEWER_PROMPT,
    ...overrides,
  };
}

function makeFullModeWithRfc0041Tree(overrides: Tree = {}): Tree {
  const makeSkill = (name: string): string => `---\nname: ${name}\ntarget-version: v0.0\ndescription: Skill ${name}.\n---\n\n# ${name}\n`;
  const makeProfile = (name: string): string =>
    `---\nprofile: ${name}\ndescription: Profile ${name}.\nread-full:\n  - "{brief}"\nsearch: []\nbudget: 360000\n---\n\n## Profile ${name}\n\nRead brief.\n`;
  const makeArea = (name: string, paths: readonly string[], check: string): string => {
    const y = paths.map((p) => `  - ${JSON.stringify(p)}`).join('\n');
    return `---\ndescription: Rule ${name}.\npaths:\n${y}\nrfcs:\n  - "rfcs/0041-github-issue-governance.md"\ndecisions:\n  - "D7141-010"\nprinciples:\n  - "P1"\nread-first: []\ninvariants:\n  - id: ${JSON.stringify(`INV-${name.toUpperCase()}`)}\n    rule: "Hold ${name}."\n    check: ${JSON.stringify(check)}\n---\n\n# ${name}\n\nFollow the RFC.\n`;
  };
  const files: Tree = {
    'agents/hard-rules.json': `${JSON.stringify([{ id: 'HR-1', sentence: 'Commit only synthetic fixtures; real transcripts stay local (D7141-010).', check: 'REQ-ISS-016' }], null, 2)}\n`,
    'docs/decisions.md':
      '# Decisions\n\n| ID | Decision | Date | By | Source |\n| --- | --- | --- | --- | --- |\n| D7141-010 | Synthetic only. | 2026-12-08 | commander | s1 |\n',
    'docs/engineering/rfc-index.json': `${JSON.stringify(
      {
        schemaVersion: 1,
        rfcs: [
          {
            rfc: '0000',
            file: 'rfcs/0000-rfc-process.md',
            status: 'Accepted',
            title: 'Process',
            version: '1.0',
            requirements_by_domain: {},
          },
          {
            rfc: '0041',
            file: 'rfcs/0041-github-issue-governance.md',
            status: 'Accepted',
            title: 'GitHub issue governance',
            version: '1.0',
            requirements_by_domain: {
              ISS: { active: 1, active_ranges: ['016'], superseded: 0, superseded_ids: [] },
            },
          },
        ],
      },
      null,
      2,
    )}\n`,
    'rfcs/0000-rfc-process.md': '# RFC-0000: Process\n\n- Status: Accepted\n\n## Summary\n\nProcess.\n',
    'rfcs/0041-github-issue-governance.md':
      '# RFC-0041: GitHub issue governance\n\n- Status: Accepted\n\n## Summary\n\nIssue governance.\n\n## Requirements\n\n| ID | Requirement (EARS) |\n| --- | --- |\n| REQ-ISS-016 | Sync issue-writer. |\n',
    'rfcs/README.md':
      '# RFCs\n\n| RFC | Title | Status |\n| --- | --- | --- |\n| [0000](0000-rfc-process.md) | Process | Accepted |\n| [0041](0041-github-issue-governance.md) | Issue governance | Accepted |\n',
    'agents/skills/verify/SKILL.md': makeSkill('verify'),
    'agents/skills/tdd/SKILL.md': makeSkill('tdd'),
    'agents/skills/rfc-reviewer/SKILL.md': makeSkill('rfc-reviewer'),
    'agents/skills/issue-writer/SKILL.md': ISSUE_WRITER_SKILL_FIXTURE,
    'agents/prompts/issue-writer.md': ISSUE_WRITER_PROMPT_FIXTURE,
    'agents/profiles/issue-writer.md': ISSUE_WRITER_PROFILE_FIXTURE,
    'agents/profiles/session-commander.md': makeProfile('session-commander'),
    'agents/profiles/mission-commander.md': makeProfile('mission-commander'),
    'agents/profiles/rfc-writer.md': makeProfile('rfc-writer'),
    'agents/profiles/rfc-reviewer.md': makeProfile('rfc-reviewer'),
    'agents/profiles/code-agent.md': makeProfile('code-agent'),
    'agents/profiles/code-reviewer.md': makeProfile('code-reviewer'),
    'agents/profiles/compliance-verifier.md': makeProfile('compliance-verifier'),
    'agents/profiles/doc-reviewer.md': makeProfile('doc-reviewer'),
    'agents/profiles/researcher.md': makeProfile('researcher'),
  };
  for (const [name, paths, check] of ALL_AREAS) {
    files[`agents/rules/${name}.md`] = makeArea(name, paths, check);
  }
  return baseTree({ ...files, ...overrides });
}

function readRel(dir: string, rel: string): string {
  const full = path.join(dir, ...rel.split('/'));
  assert.equal(fs.existsSync(full), true, `expected ${rel} to exist`);
  return fs.readFileSync(full, 'utf8');
}

test('REQ-ISS-019 canonical issue-writer skill, prompt, and profile exist with six-step workflow, tool allow-list, single-source reference, and budget/instruction compliance', () => {
  const skillRel = 'agents/skills/issue-writer/SKILL.md';
  const promptRel = 'agents/prompts/issue-writer.md';
  const profileRel = 'agents/profiles/issue-writer.md';

  assert.equal(fs.existsSync(path.join(REPO_ROOT, ...skillRel.split('/'))), true, `expected ${skillRel} to exist`);
  assert.equal(fs.existsSync(path.join(REPO_ROOT, ...promptRel.split('/'))), true, `expected ${promptRel} to exist`);
  assert.equal(fs.existsSync(path.join(REPO_ROOT, ...profileRel.split('/'))), true, `expected ${profileRel} to exist`);

  const skillText = readRel(REPO_ROOT, skillRel);
  const promptText = readRel(REPO_ROOT, promptRel);
  const profileText = readRel(REPO_ROOT, profileRel);
  const buildRuleText = readRel(REPO_ROOT, 'agents/rules/build.md');
  const harnessRuleText = readRel(REPO_ROOT, 'agents/rules/harness.md');

  const skillParts = splitFrontmatter(skillText);
  assert.match(skillParts.fm, /^name:\s*issue-writer$/m, 'skill frontmatter name must be issue-writer');
  assert.match(skillParts.fm, /^target-version:\s*v0\.0$/m, 'skill frontmatter target-version must be v0.0');
  assert.match(skillParts.fm, /^description:\s*\S/m, 'skill frontmatter must define a non-empty description');

  const skillsCheck = lintSkills(REPO_ROOT);
  const iwSkillCheck = skillsCheck.checks.find((c) => c.id === 'skill:issue-writer');
  assert.equal(iwSkillCheck?.ok, true, `lintSkills must pass for issue-writer; got ${JSON.stringify(iwSkillCheck)}`);

  // Single-source supplement reference without duplicating schema tables (P17).
  assert.ok(skillText.includes('0041-github-issue-governance-reference.md'), 'issue-writer skill must reference 0041-github-issue-governance-reference.md');
  assert.equal(skillText.includes('| Rule ID |'), false, 'issue-writer skill must not duplicate REF-0041-05 rule table');
  assert.equal(skillText.includes('| Generated path |'), false, 'issue-writer skill must not duplicate REF-0041-01 web-form table');
  assert.equal(skillText.includes('"issueSchemaCutover"'), false, 'issue-writer skill must not duplicate REF-0041-05 JSON schema');

  // Six-step workflow coverage (REQ-ISS-019).
  assert.match(skillText, /permanent ID/i, 'skill step 1 must cover establishing permanent IDs');
  assert.match(skillText, /\[property\]|\[environment\]|proof bar/i, 'skill step 2 must cover non-default proof bars');
  assert.match(skillText, /anti-pattern|ISS-1|ISS-5/i, 'skill step 3 must cover anti-pattern check');
  assert.ok(skillText.includes('npm run check:issue'), 'skill step 4 must require npm run check:issue');
  assert.match(skillText, /gh issue create[\s\S]*--body-file/, 'skill step 5 must cover gh issue create --body-file');
  assert.ok(skillText.includes('--blocked-by'), 'skill step 5 must cover native dependency metadata');
  assert.ok(skillText.includes('npm run issue:view'), 'skill step 6 must cover npm run issue:view');
  assert.match(skillText, /scratch|read_file|write_file|run_command/i, 'skill must document read, scratch-write, and shell duties');

  // Prompt checks.
  const promptParts = splitFrontmatter(promptText);
  assert.match(promptParts.fm, /^name:\s*issue-writer$/m, 'prompt frontmatter name must be issue-writer');
  assert.match(promptParts.fm, /^description:\s*\S/m, 'prompt frontmatter must define description');
  assert.ok(promptText.includes('0041-github-issue-governance-reference.md'), 'prompt must reference canonical supplement');
  assert.ok(promptText.includes('REQ-ISS-016'), 'prompt must cite REQ-ISS-016');
  assert.ok(promptText.includes('npm run check:issue'), 'prompt must direct running npm run check:issue');
  assert.ok(promptText.includes('npm run issue:view'), 'prompt must direct verifying via npm run issue:view');
  assert.match(promptText, /scratch/i, 'prompt must state scratch-write discipline');

  // Profile checks (REQ-HRN-252; the budget is soft under REQ-HRN-294).
  const profileParts = splitFrontmatter(profileText);
  assert.match(profileParts.fm, /^profile:\s*issue-writer$/m, 'profile frontmatter must set profile: issue-writer');
  assert.match(profileParts.fm, /^budget:\s*360000$/m, 'profile frontmatter must set budget: 360000');
  assert.ok(profileParts.fm.includes('0041-github-issue-governance-reference.md'), 'profile read-full must include reference supplement');
  assert.ok(profileParts.body.length <= 2_000, `agents/profiles/issue-writer.md body must be <= 2,000 chars (REQ-HRN-252); got ${profileParts.body.length}`);

  // Area rule checks: ISS-1..ISS-5 in build.md, issue-preflight in harness.md, <= 4,000 char bodies (REQ-HRN-049).
  const buildParts = splitFrontmatter(buildRuleText);
  assert.ok(buildParts.body.length <= 4_000, `agents/rules/build.md body must be <= 4,000 chars; got ${buildParts.body.length}`);
  for (const id of ['ISS-1', 'ISS-2', 'ISS-3', 'ISS-4', 'ISS-5']) {
    assert.match(buildParts.fm, new RegExp(`id:\\s*${id}\\b`), `agents/rules/build.md frontmatter invariants must register ${id}`);
    assert.ok(buildParts.body.includes(id), `agents/rules/build.md body must explain ${id}`);
  }

  const harnessParts = splitFrontmatter(harnessRuleText);
  assert.ok(harnessParts.body.length <= 4_000, `agents/rules/harness.md body must be <= 4,000 chars; got ${harnessParts.body.length}`);
  assert.ok(harnessParts.body.includes('issue-preflight'), 'agents/rules/harness.md body must document issue-preflight');
  assert.ok(
    harnessParts.body.includes('REQ-HOK-606') || harnessParts.body.includes('create_issue'),
    'agents/rules/harness.md body must document GitHub MCP issue-mutation denies',
  );

  // Plain positive instructions across all five agent-facing files (REQ-HRN-067).
  const { entries: allowEntries, errors: allowErrors } = loadAllowList(REPO_ROOT);
  assert.deepEqual(allowErrors, [], 'instructions-allow.json must be valid');
  for (const [rel, text] of [
    [skillRel, skillText],
    [promptRel, promptText],
    [profileRel, profileText],
    ['agents/rules/build.md', buildRuleText],
    ['agents/rules/harness.md', harnessRuleText],
  ] as const) {
    const findings = checkInstructionText(rel, text, allowEntries);
    assert.deepEqual(findings, [], `expected zero lint:instructions findings in ${rel}; got ${JSON.stringify(findings)}`);
  }

  // OpenCode opencode.jsonc instructions baseline + preserved MCP denies (REQ-ISS-019).
  const openCodeRaw = readRel(REPO_ROOT, 'opencode.jsonc');
  const openCode = JSON.parse(stripJsonc(openCodeRaw)) as { instructions?: unknown; permission?: Record<string, unknown> };
  assert.ok(Array.isArray(openCode.instructions), 'opencode.jsonc must have an instructions array');
  assert.ok(
    (openCode.instructions as unknown[]).includes('agents/skills/issue-writer/SKILL.md'),
    'opencode.jsonc instructions must include agents/skills/issue-writer/SKILL.md',
  );
  assert.ok((openCode.instructions as unknown[]).includes('docs/design-principles.md'), 'opencode.jsonc instructions must preserve docs/design-principles.md');
  assert.ok((openCode.instructions as unknown[]).includes('rfcs/0000-rfc-process.md'), 'opencode.jsonc instructions must preserve rfcs/0000-rfc-process.md');
  assert.equal(openCode.permission?.mcp__github__create_issue, 'deny', 'opencode.jsonc must preserve create_issue deny');
  assert.equal(openCode.permission?.mcp__github__update_issue, 'deny', 'opencode.jsonc must preserve update_issue deny');
});

test('REQ-ISS-019 runSync generates four-harness issue-writer agents and skills, preserves minimal fixture compatibility, and enforces drift and missing-source checks', (t) => {
  // 1. Minimal non-fullMode fixture tree without issue-writer sources stays green.
  const minimalDir = createFixtureRepo(t, baseTree());
  const minimalRes = runSync(minimalDir, { check: false });
  assert.equal(minimalRes.ok, true, `minimal fixture without issue-writer must succeed; errors: ${minimalRes.errors.join('\n')}`);
  assert.equal(runSync(minimalDir, { check: true }).ok, true, 'minimal fixture --check must pass');

  // 2. Tree with issue-writer sources and codex.json generates all 6 four-harness artifacts.
  const codexConfig = fs.readFileSync(path.join(REPO_ROOT, 'agents/codex.json'), 'utf8');
  const syncDir = createFixtureRepo(
    t,
    baseTree({
      'agents/prompts/issue-writer.md': ISSUE_WRITER_PROMPT_FIXTURE,
      'agents/profiles/issue-writer.md': ISSUE_WRITER_PROFILE_FIXTURE,
      'agents/skills/issue-writer/SKILL.md': ISSUE_WRITER_SKILL_FIXTURE,
      'agents/codex.json': codexConfig,
    }),
  );
  const gen = runSync(syncDir, { check: false });
  assert.equal(gen.ok, true, `sync with issue-writer sources must succeed; errors: ${gen.errors.join('\n')}`);

  const generatedPaths = [
    '.claude/skills/issue-writer/SKILL.md',
    '.agents/skills/issue-writer/SKILL.md',
    '.claude/agents/issue-writer.md',
    '.agents/agents/issue-writer.md',
    '.cursor/agents/issue-writer.md',
    '.codex/agents/issue-writer.toml',
  ] as const;
  for (const rel of generatedPaths) {
    assert.equal(fs.existsSync(path.join(syncDir, ...rel.split('/'))), true, `expected ${rel} to be generated`);
  }

  assert.equal(readRel(syncDir, '.claude/skills/issue-writer/SKILL.md'), ISSUE_WRITER_SKILL_FIXTURE);
  assert.equal(readRel(syncDir, '.agents/skills/issue-writer/SKILL.md'), ISSUE_WRITER_SKILL_FIXTURE);

  const claudeAgent = readRel(syncDir, '.claude/agents/issue-writer.md');
  assert.match(claudeAgent, /^---\nname: issue-writer\ndescription: .+\nmodel: inherit\n---\n/);
  assert.equal(claudeAgent.includes('disallowedTools:'), false, 'Claude issue-writer needs scratch-write access (no disallowedTools)');
  assert.ok(claudeAgent.includes('## Context profile: issue-writer'), 'Claude issue-writer embeds demoted profile body');
  assert.equal(claudeAgent.includes('budget: 360000'), false, 'Claude issue-writer strips profile frontmatter');

  const cursorAgent = readRel(syncDir, '.cursor/agents/issue-writer.md');
  assert.match(cursorAgent, /^---\nname: issue-writer\ndescription: .+\nmodel: inherit\nreadonly: false\n---\n/);
  assert.ok(cursorAgent.includes('## Context profile: issue-writer'), 'Cursor issue-writer embeds demoted profile body');

  const agyAgent = readRel(syncDir, '.agents/agents/issue-writer.md');
  assert.match(
    agyAgent,
    /^---\nname: issue-writer\ndescription: .+\nmodel: inherit\ntools: \[read_file, write_file, edit_file, run_command, send_message\]\n---\n/,
  );
  assert.ok(agyAgent.includes('## Context profile: issue-writer'), 'Antigravity issue-writer embeds demoted profile body');

  const codexAgent = readRel(syncDir, '.codex/agents/issue-writer.toml');
  assert.ok(codexAgent.includes('name = "issue-writer"'), 'Codex issue-writer sets name');
  assert.ok(codexAgent.includes('developer_instructions = '), 'Codex issue-writer sets developer_instructions');
  assert.ok(codexAgent.includes('## Context profile: issue-writer'), 'Codex issue-writer embeds demoted profile body');

  assert.equal(runSync(syncDir, { check: true }).ok, true, '--check passes right after sync');

  // Drift in every generated artifact fails --check naming the file and npm run agents:sync.
  for (const rel of generatedPaths) {
    const abs = path.join(syncDir, ...rel.split('/'));
    const original = fs.readFileSync(abs, 'utf8');
    fs.writeFileSync(abs, '# drifted\n', 'utf8');
    const drifted = runSync(syncDir, { check: true });
    assert.equal(drifted.ok, false, `--check must fail on drifted ${rel}`);
    const msg = drifted.errors.join('\n');
    assert.ok(msg.includes(rel), `drift error must name ${rel}; got:\n${msg}`);
    assert.ok(msg.includes('npm run agents:sync'), `drift error must direct npm run agents:sync; got:\n${msg}`);
    fs.writeFileSync(abs, original, 'utf8');
  }

  // 3. Full-mode tree with RFC-0041 rejects removing any of the three canonical issue-writer sources.
  const canonicalSources: readonly { rel: string; remove: string }[] = [
    { rel: 'agents/prompts/issue-writer.md', remove: 'agents/prompts/issue-writer.md' },
    { rel: 'agents/profiles/issue-writer.md', remove: 'agents/profiles/issue-writer.md' },
    { rel: 'agents/skills/issue-writer/SKILL.md', remove: 'agents/skills/issue-writer' },
  ];
  for (const src of canonicalSources) {
    const fullDir = createFixtureRepo(t, makeFullModeWithRfc0041Tree());
    const initSync = runSync(fullDir, { check: false });
    assert.equal(initSync.ok, true, `full-mode RFC-0041 sync must succeed; errors: ${initSync.errors.join('\n')}`);
    fs.rmSync(path.join(fullDir, ...src.remove.split('/')), { recursive: true, force: true });
    const missing = runSync(fullDir, { check: true });
    assert.equal(missing.ok, false, `--check must fail when ${src.rel} is removed`);
    const msg = missing.errors.join('\n');
    assert.ok(msg.includes('REQ-ISS-016'), `missing-source error must cite REQ-ISS-016; got:\n${msg}`);
    assert.ok(msg.includes(src.rel), `missing-source error must name ${src.rel}; got:\n${msg}`);
    assert.match(msg, /author/i, `missing-source error must name owner author; got:\n${msg}`);
    assert.ok(msg.includes('npm run agents:sync'), `missing-source error must direct npm run agents:sync; got:\n${msg}`);
  }
});

test('REQ-ISS-019 environment: real CLI agents:sync --check and lint:instructions verify live four-harness issue-writer artifacts, opencode.jsonc baseline, and all context caps', () => {
  const expectedGenerated = [
    '.claude/skills/issue-writer/SKILL.md',
    '.agents/skills/issue-writer/SKILL.md',
    '.claude/agents/issue-writer.md',
    '.agents/agents/issue-writer.md',
    '.cursor/agents/issue-writer.md',
    '.codex/agents/issue-writer.toml',
  ] as const;

  for (const rel of expectedGenerated) {
    assert.equal(fs.existsSync(path.join(REPO_ROOT, ...rel.split('/'))), true, `expected generated ${rel} on disk`);
  }

  const syncCli = spawnSync(process.execPath, [SYNC_SCRIPT, '--check', '--root', REPO_ROOT], {
    encoding: 'utf8',
    maxBuffer: 1 << 24,
  });
  assert.equal(syncCli.status, 0, `agents:sync --check must exit 0;\nstdout:\n${syncCli.stdout}\nstderr:\n${syncCli.stderr}`);

  const instrCli = spawnSync(process.execPath, [INSTRUCTIONS_SCRIPT, '--root', REPO_ROOT], {
    encoding: 'utf8',
    maxBuffer: 1 << 24,
  });
  assert.equal(instrCli.status, 0, `lint:instructions must exit 0;\nstdout:\n${instrCli.stdout}\nstderr:\n${instrCli.stderr}`);

  // Verify every .agents/rules/*.md stays <= 24,000 bytes (REQ-HRN-276).
  const agyRulesDir = path.join(REPO_ROOT, '.agents', 'rules');
  for (const file of fs.readdirSync(agyRulesDir).filter((f) => f.endsWith('.md'))) {
    const bytes = fs.statSync(path.join(agyRulesDir, file)).size;
    assert.ok(bytes <= 24_000, `.agents/rules/${file} is ${bytes} bytes (limit 24,000)`);
  }

  // Verify docs/engineering/context-profiles.md lists issue-writer and code-agent with their 360,000 budgets; a budget is
  // soft (REQ-HRN-294), so Room may be negative while agents:sync --check above still exits 0.
  const profilesDoc = readRel(REPO_ROOT, 'docs/engineering/context-profiles.md');
  assert.match(
    profilesDoc,
    /\|\s*`issue-writer`\s*\|\s*(\d+)\s*\|\s*360000\s*\|\s*(-?\d+)\s*\|/,
    'context-profiles.md must list issue-writer with its 360000 budget',
  );
  assert.match(profilesDoc, /\|\s*`code-agent`\s*\|\s*(\d+)\s*\(max area\)\s*\|\s*360000\s*\|\s*(-?\d+)\s*\|/, 'code-agent must list its 360000 budget');

  // Verify docs/engineering/rule-checks.md lists ISS-1 through ISS-5 under build.
  const ruleChecksDoc = readRel(REPO_ROOT, 'docs/engineering/rule-checks.md');
  for (const id of ['ISS-1', 'ISS-2', 'ISS-3', 'ISS-4', 'ISS-5']) {
    assert.match(ruleChecksDoc, new RegExp(`\\|\\s*\`build\`\\s*\\|\\s*\`${id}\`\\s*\\|`), `rule-checks.md must list build invariant ${id}`);
  }

  // Verify opencode.jsonc baseline carries agents/skills/issue-writer/SKILL.md.
  const openCode = JSON.parse(stripJsonc(readRel(REPO_ROOT, 'opencode.jsonc'))) as { instructions?: unknown };
  assert.ok(
    Array.isArray(openCode.instructions) && openCode.instructions.includes('agents/skills/issue-writer/SKILL.md'),
    'opencode.jsonc must carry agents/skills/issue-writer/SKILL.md in instructions',
  );
});

test('REQ-ISS-019 an issue-writer profile over its budget and under the bound exits 0 with an overflow row, while a REQ-HRN-289 overflow still fails', (t) => {
  const overBudgetProfile = ISSUE_WRITER_PROFILE_FIXTURE.replace('  - "{brief}"', '  - "{brief}"\n  - "rfcs/0000-rfc-process.md"').replace(
    'budget: 360000',
    'budget: 10',
  );
  assert.notEqual(overBudgetProfile, ISSUE_WRITER_PROFILE_FIXTURE, 'fixture rewrite must apply');
  const dir = createFixtureRepo(t, makeFullModeWithRfc0041Tree({ 'agents/profiles/issue-writer.md': overBudgetProfile }));

  // Soft budget: the sync and its --check form succeed, warn once and hold the overflow as a row.
  const gen = runSync(dir, { check: false });
  assert.equal(gen.ok, true, `over-budget issue-writer must not fail agents:sync; errors: ${gen.errors.join('\n')}`);
  const warning = gen.warnings.find((w) => w.startsWith('REQ-HRN-294 issue-writer:'));
  assert.ok(warning !== undefined, `expected one REQ-HRN-294 issue-writer warning; got:\n${gen.warnings.join('\n')}`);
  const profilesDoc = readRel(dir, 'docs/engineering/context-profiles.md');
  assert.ok(profilesDoc.includes('## Overflows'), 'context-profiles.md must carry the ## Overflows table');
  assert.match(
    profilesDoc,
    /\|\s*`issue-writer`\s*\|\s*\d+\s*\|\s*10\s*\|\s*\d+\s*\|\s*(none|[0-9a-f]{12})\s*\|/,
    'Overflows must hold an issue-writer row with limit 10',
  );
  const checked = runSync(dir, { check: true });
  assert.equal(checked.ok, true, `over-budget issue-writer must not fail agents:sync --check; errors: ${checked.errors.join('\n')}`);

  // Negative control: a hard REQ-HRN-289 overflow in the same tree still fails --check.
  fs.writeFileSync(path.join(dir, 'AGENTS.md'), `${DEFAULT_AGENTS}\n${'Synthetic filler sentence for the budget. '.repeat(1_000)}\n`, 'utf8');
  runSync(dir, { check: false });
  const hard = runSync(dir, { check: true });
  assert.equal(hard.ok, false, 'a REQ-HRN-289 always-loaded overflow must fail agents:sync --check');
  assert.ok(
    hard.errors.some((e) => e.startsWith('REQ-HRN-289')),
    `expected a REQ-HRN-289 error; got:\n${hard.errors.join('\n')}`,
  );
});
