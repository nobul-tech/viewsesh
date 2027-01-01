// Tests for tools/agent-sync (RFC-0005): REQ-HRN-005, 006, 015, 027, 041,
// 265, 268..272, 275, 276, 280, 281. Each fixture repository is created under
// os.tmpdir() and removed after its test.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { checkInstructionText, loadAllowList } from '../../md-lint/src/instructions.ts';
import { codexBindings } from '../src/codex.ts';
import { runSync } from '../src/sync.ts';
import { withFixtureRoster } from './fixture-roster.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const SYNC_SCRIPT = path.resolve(import.meta.dirname, '..', 'src', 'sync.ts');

type Tree = Record<string, string>;

const DOC_REVIEWER_PROMPT = `---
name: doc-reviewer
description: Independent review of one Markdown file.
---

# Doc reviewer

Review one Markdown file and return a verdict.

Edit only the file under review (\`REQ-HRN-187\`); leave \`git add\`, \`commit\` and \`push\` to the calling session or mission.
`;

const CODE_REVIEWER_PROMPT = `---
name: code-reviewer
description: Independent, read-only review of one change.
---

# Code reviewer

Review the diff and tests without editing files.

Write only review records (\`REQ-HRN-187\`); leave \`git add\`, \`commit\` and \`push\` to the calling session or mission.
`;

const COMPLIANCE_VERIFIER_PROMPT = `---
name: compliance-verifier
description: Independent, read-only compliance check against RFCs and decisions.
---

# Compliance verifier

Verify compliance with RFCs, settled decisions and design principles.

Write only review records (\`REQ-HRN-187\`); leave \`git add\`, \`commit\` and \`push\` to the calling session or mission.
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

Write only review records (\`REQ-HRN-187\`); leave \`git add\`, \`commit\` and \`push\` to the calling session or mission.
`;

const DEFAULT_PRINCIPLES = `# viewsesh design principles

v1.1 (2026-12-10): initial fixture version.

Earlier entries: [design-principles-history.md](design-principles-history.md).

- **P1 Example.** See [decisions.md](decisions.md), [RFC-0005](../rfcs/0005-agent-harness.md), [hard rules](../AGENTS.md#hard-rules), [methodology](methodology.md#principles), [external](https://example.com/docs), [local](#example), and inline \`[ignored](relative.md)\`.

\`\`\`markdown
[code-block-ignored](relative.md)
\`\`\`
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

function createFixtureRepo(t: TestContext, files: Tree): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-agent-sync-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  for (const [rel, content] of Object.entries(withFixtureRoster(files))) {
    const abs = path.join(dir, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf8');
  }
  return dir;
}

function runCli(args: string[]): { status: number; stdout: string; stderr: string } {
  const r = spawnSync(process.execPath, [SYNC_SCRIPT, ...args], {
    encoding: 'utf8',
    maxBuffer: 1 << 24,
  });
  return {
    status: r.status ?? 1,
    stdout: r.stdout ?? '',
    stderr: r.stderr ?? '',
  };
}

function readRel(dir: string, rel: string): string {
  return fs.readFileSync(path.join(dir, rel), 'utf8');
}

// REQ-HRN-268: .agents/rules/design-principles.md

test('REQ-HRN-268 generates .agents/rules/design-principles.md with always_on, root-relative links, and leaves AGENTS.md unchanged', (t) => {
  const dir = createFixtureRepo(t, baseTree());
  const beforeAgents = readRel(dir, 'AGENTS.md');

  const r = runSync(dir, { check: false });
  assert.equal(r.ok, true, `expected sync to succeed; errors: ${r.errors.join('\n')}`);

  const generated = readRel(dir, '.agents/rules/design-principles.md');
  assert.match(generated, /^---\ntrigger: always_on\ndescription: .+\n---\n/);
  assert.ok(generated.includes('[decisions.md](docs/decisions.md)'), 'rewrites sibling link relative to root');
  assert.ok(generated.includes('[RFC-0005](rfcs/0005-agent-harness.md)'), 'rewrites parent link relative to root');
  assert.ok(generated.includes('[hard rules](AGENTS.md#hard-rules)'), 'rewrites link preserving fragment');
  assert.ok(generated.includes('[methodology](docs/methodology.md#principles)'), 'rewrites sibling link preserving fragment');
  assert.ok(generated.includes('[design-principles-history.md](docs/design-principles-history.md)'), 'rewrites history link relative to root');
  assert.ok(generated.includes('[external](https://example.com/docs)'), 'preserves external URL');
  assert.ok(generated.includes('[local](#example)'), 'preserves same-file anchor');
  assert.ok(generated.includes('`[ignored](relative.md)`'), 'preserves inline code span');
  assert.ok(generated.includes('[code-block-ignored](relative.md)'), 'preserves fenced code block');
  assert.equal(readRel(dir, 'AGENTS.md'), beforeAgents, 'root AGENTS.md stays byte-for-byte unchanged');
});

// REQ-HRN-027: .cursor/rules/design-principles.mdc

test('REQ-HRN-027 generates .cursor/rules/design-principles.mdc with alwaysApply true and root-relative links', (t) => {
  const dir = createFixtureRepo(t, baseTree());
  const r = runSync(dir, { check: false });
  assert.equal(r.ok, true, `expected sync to succeed; errors: ${r.errors.join('\n')}`);

  const generated = readRel(dir, '.cursor/rules/design-principles.mdc');
  assert.match(generated, /^---\ndescription: .+\nalwaysApply: true\n---\n/);
  assert.ok(generated.includes('[decisions.md](docs/decisions.md)'), 'rewrites sibling link relative to root');
  assert.ok(generated.includes('[RFC-0005](rfcs/0005-agent-harness.md)'), 'rewrites parent link relative to root');
  assert.ok(generated.includes('[hard rules](AGENTS.md#hard-rules)'), 'rewrites link preserving fragment');
  assert.ok(generated.includes('# viewsesh design principles'), 'includes principles body');
});

// REQ-HRN-269: agents/rules/<name>.md -> .agents/rules/<name>.md, .claude/rules/<name>.md, .cursor/rules/<name>.mdc

test('REQ-HRN-269 generates .agents/rules/<name>.md with trigger model_decision and paths in description, plus Claude and Cursor rules', (t) => {
  const dir = createFixtureRepo(
    t,
    baseTree({
      'agents/rules/ingest.md': `---
description: Ingest adapters and fixtures rules.
paths:
  - "packages/core/src/adapters/**"
  - "fixtures/synthetic/**"
---

# Ingest rules

Validate every record against RFC-0003.
`,
      'agents/rules/rfcs.md': `---
description: RFC authoring rules.
paths: ["rfcs/**"]
---

# RFC rules

Keep accepted requirement IDs frozen.
`,
    }),
  );

  const r = runSync(dir, { check: false });
  assert.equal(r.ok, true, `expected sync to succeed; errors: ${r.errors.join('\n')}`);

  const agyIngest = readRel(dir, '.agents/rules/ingest.md');
  assert.match(agyIngest, /^---\ntrigger: model_decision\ndescription: /);
  assert.ok(agyIngest.includes('packages/core/src/adapters/**'), 'Antigravity description names first path');
  assert.ok(agyIngest.includes('fixtures/synthetic/**'), 'Antigravity description names second path');
  assert.ok(agyIngest.includes('Validate every record against RFC-0003.'), 'Antigravity rule holds body');

  const claudeIngest = readRel(dir, '.claude/rules/ingest.md');
  assert.match(claudeIngest, /^---\n/);
  assert.ok(claudeIngest.includes('paths:'), 'Claude rule includes paths frontmatter');
  assert.ok(claudeIngest.includes('packages/core/src/adapters/**'), 'Claude rule includes first path');
  assert.ok(claudeIngest.includes('Validate every record against RFC-0003.'), 'Claude rule holds body');

  const cursorIngest = readRel(dir, '.cursor/rules/ingest.mdc');
  assert.match(cursorIngest, /^---\ndescription: /);
  assert.ok(cursorIngest.includes('alwaysApply: false'), 'Cursor area rule sets alwaysApply false');
  assert.ok(cursorIngest.includes('globs:\n  - "packages/core/src/adapters/**"\n  - "fixtures/synthetic/**"'), 'Cursor rule quotes globs as YAML list');
  assert.ok(cursorIngest.includes('Validate every record against RFC-0003.'), 'Cursor rule holds body');

  const agyRfcs = readRel(dir, '.agents/rules/rfcs.md');
  assert.match(agyRfcs, /^---\ntrigger: model_decision\ndescription: /);
  assert.ok(agyRfcs.includes('rfcs/**'), 'Antigravity description names flow-sequence path');
  assert.ok(agyRfcs.includes('Keep accepted requirement IDs frozen.'), 'Antigravity rule holds body');

  const check = runSync(dir, { check: true });
  assert.equal(check.ok, true, `expected --check to pass after sync; errors: ${check.errors.join('\n')}`);
});

test('REQ-HRN-269 handles absent agents/rules and agents/skills cleanly without creating empty directories', (t) => {
  const dir = createFixtureRepo(t, baseTree());
  const r = runSync(dir, { check: false });
  assert.equal(r.ok, true, `expected sync to succeed; errors: ${r.errors.join('\n')}`);
  assert.equal(fs.existsSync(path.join(dir, '.claude/rules')), false, 'does not create empty .claude/rules');
  assert.equal(fs.existsSync(path.join(dir, '.claude/skills')), false, 'does not create empty .claude/skills');
  assert.equal(fs.existsSync(path.join(dir, '.agents/skills')), false, 'does not create empty .agents/skills');

  const check = runSync(dir, { check: true });
  assert.equal(check.ok, true, `expected --check to pass; errors: ${check.errors.join('\n')}`);
});

// REQ-HRN-280: missing or invalid YAML frontmatter or paths in agents/rules/

test('REQ-HRN-280 fails when a source rule under agents/rules/ lacks YAML frontmatter, naming the rule and remediation', (t) => {
  const dir = createFixtureRepo(
    t,
    baseTree({
      'agents/rules/no-frontmatter.md': '# Missing frontmatter\n\nSome rule text.\n',
    }),
  );

  const r = runSync(dir, { check: false });
  assert.equal(r.ok, false, 'sync must fail on rule missing frontmatter');
  const joined = r.errors.join('\n');
  assert.ok(joined.includes('REQ-HRN-280'), `error cites REQ-HRN-280; got: ${joined}`);
  assert.ok(joined.includes('agents/rules/no-frontmatter.md'), `error names the rule; got: ${joined}`);
  assert.match(joined, /restore.*frontmatter/i, `error states remediation action; got: ${joined}`);

  const cli = runCli(['--root', dir]);
  assert.notEqual(cli.status, 0, 'CLI exits non-zero on missing frontmatter');
  assert.ok(`${cli.stdout}${cli.stderr}`.includes('agents/rules/no-frontmatter.md'), 'CLI output names rule');
});

test('REQ-HRN-280 fails when a source rule under agents/rules/ lacks paths, has empty paths, or has unclosed frontmatter', (t) => {
  const cases: readonly { file: string; content: string }[] = [
    {
      file: 'agents/rules/no-paths.md',
      content: '---\ndescription: Missing paths field.\n---\n\n# Body\n',
    },
    {
      file: 'agents/rules/empty-paths.md',
      content: '---\ndescription: Empty paths.\npaths: []\n---\n\n# Body\n',
    },
    {
      file: 'agents/rules/unclosed.md',
      content: '---\ndescription: Unclosed frontmatter.\npaths:\n  - "src/**"\n\n# Body\n',
    },
  ];

  for (const c of cases) {
    const dir = createFixtureRepo(t, baseTree({ [c.file]: c.content }));
    const r = runSync(dir, { check: false });
    assert.equal(r.ok, false, `expected failure for ${c.file}`);
    const joined = r.errors.join('\n');
    assert.ok(joined.includes('REQ-HRN-280'), `cites REQ-HRN-280 for ${c.file}; got: ${joined}`);
    assert.ok(joined.includes(c.file), `names ${c.file}; got: ${joined}`);
    assert.match(joined, /restore.*frontmatter/i, `states remediation for ${c.file}; got: ${joined}`);
  }
});

// REQ-HRN-270: skills copied to .agents/skills/<name>/ and .claude/skills/<name>/

test('REQ-HRN-270 copies each agents/skills/<name>/ directory recursively into .agents/skills/ and .claude/skills/', (t) => {
  const skillMd = '---\nname: verify\ndescription: Run repo verification checks.\n---\n\n# Verify\n\nRun npm run check.\n';
  const helperRef = '# Checklist\n\n1. Run tests.\n';
  const dir = createFixtureRepo(
    t,
    baseTree({
      'agents/skills/verify/SKILL.md': skillMd,
      'agents/skills/verify/references/checklist.md': helperRef,
    }),
  );

  const r = runSync(dir, { check: false });
  assert.equal(r.ok, true, `expected sync to succeed; errors: ${r.errors.join('\n')}`);
  assert.equal(readRel(dir, '.agents/skills/verify/SKILL.md'), skillMd);
  assert.equal(readRel(dir, '.agents/skills/verify/references/checklist.md'), helperRef);
  assert.equal(readRel(dir, '.claude/skills/verify/SKILL.md'), skillMd);
  assert.equal(readRel(dir, '.claude/skills/verify/references/checklist.md'), helperRef);

  const check = runSync(dir, { check: true });
  assert.equal(check.ok, true, `expected --check to pass; errors: ${check.errors.join('\n')}`);
});

// REQ-HRN-188 & REQ-HRN-189: generated subagents

test('REQ-HRN-188 generates .agents/agents/{doc-reviewer,code-reviewer,compliance-verifier}.md with model inherit, exact tools, and profile bodies', (t) => {
  const dir = createFixtureRepo(
    t,
    baseTree({
      'agents/profiles/doc-reviewer.md': `---
profile: doc-reviewer
description: Doc reviewer context profile.
read-full:
  - "{file}"
search: []
budget: 200000
---

## Context profile: doc-reviewer

Read the target file in full and search linked sections.
`,
      'agents/profiles/code-reviewer.md': `---
profile: code-reviewer
description: Code reviewer context profile.
read-full:
  - "{diff}"
search: []
budget: 120000
---

## Context profile: code-reviewer

Read REVIEW.md from the base commit.
`,
    }),
  );

  const r = runSync(dir, { check: false });
  assert.equal(r.ok, true, `expected sync to succeed; errors: ${r.errors.join('\n')}`);

  const docReviewer = readRel(dir, '.agents/agents/doc-reviewer.md');
  assert.match(
    docReviewer,
    /^---\nname: doc-reviewer\ndescription: .+\nmodel: inherit\ntools: \[read_file, write_file, edit_file, grep_search, run_command, invoke_subagent, send_message, run_workflow\]\n---\n/,
  );
  assert.ok(docReviewer.includes('Review one Markdown file and return a verdict.'), 'doc-reviewer keeps prompt body');
  assert.ok(docReviewer.includes('## Context profile: doc-reviewer'), 'doc-reviewer appends profile body');
  assert.ok(!docReviewer.includes('budget: 200000'), 'strips profile YAML frontmatter');

  const codeReviewer = readRel(dir, '.agents/agents/code-reviewer.md');
  assert.match(
    codeReviewer,
    /^---\nname: code-reviewer\ndescription: .+\nmodel: inherit\ntools: \[read_file, write_file, edit_file, grep_search, run_command, invoke_subagent, send_message, run_workflow\]\n---\n/,
  );
  assert.ok(codeReviewer.includes('Review the diff and tests without editing files.'), 'code-reviewer keeps prompt body');
  assert.ok(codeReviewer.includes('## Context profile: code-reviewer'), 'code-reviewer appends profile body');
  assert.ok(!codeReviewer.includes('budget: 120000'), 'strips profile YAML frontmatter');

  const complianceVerifier = readRel(dir, '.agents/agents/compliance-verifier.md');
  assert.match(
    complianceVerifier,
    /^---\nname: compliance-verifier\ndescription: .+\nmodel: inherit\ntools: \[read_file, write_file, edit_file, grep_search, run_command, invoke_subagent, send_message, run_workflow\]\n---\n/,
  );
  assert.ok(complianceVerifier.includes('Verify compliance with RFCs, settled decisions and design principles.'), 'compliance-verifier keeps prompt body');

  assert.equal(fs.existsSync(path.join(dir, '.agents/agents/rfc-writer.md')), false, 'rfc-writer stays a saved prompt, not a generated subagent');
});

test('REQ-HRN-189 generates write-enabled compliance-verifier subagents in .claude/agents/ and .cursor/agents/', (t) => {
  const dir = createFixtureRepo(t, baseTree());
  const r = runSync(dir, { check: false });
  assert.equal(r.ok, true, `expected sync to succeed; errors: ${r.errors.join('\n')}`);

  const claude = readRel(dir, '.claude/agents/compliance-verifier.md');
  assert.match(claude, /^---\nname: compliance-verifier\ndescription: .+\nmodel: opus\n---\n/);
  assert.ok(claude.includes('Verify compliance with RFCs, settled decisions and design principles.'), 'Claude compliance-verifier keeps prompt body');

  const cursor = readRel(dir, '.cursor/agents/compliance-verifier.md');
  assert.match(cursor, /^---\nname: compliance-verifier\ndescription: .+\nreadonly: false\n---\n/);
  assert.ok(cursor.includes('Verify compliance with RFCs, settled decisions and design principles.'), 'Cursor compliance-verifier keeps prompt body');
});

// REQ-HRN-286: .agents/hooks.json (supersedes REQ-HRN-272)

test('REQ-HRN-286 generates .agents/hooks.json with two named blocks, zero Stop hooks, bare commands, and exact hook structure', (t) => {
  const dir = createFixtureRepo(t, baseTree());
  const r = runSync(dir, { check: false });
  assert.equal(r.ok, true, `expected sync to succeed; errors: ${r.errors.join('\n')}`);

  const raw = readRel(dir, '.agents/hooks.json');
  const parsed = JSON.parse(raw) as Record<string, unknown>;
  assert.deepEqual(Object.keys(parsed), ['viewsesh-credential-guard', 'viewsesh-harness']);

  assert.deepEqual(parsed, {
    'viewsesh-credential-guard': {
      PreToolUse: [
        {
          matcher: 'read_file|write_file|edit_file|run_command|call_mcp_tool|mcp_.*',
          hooks: [
            {
              type: 'command',
              command: 'node ../tools/agent-hooks/src/credential-guard.ts --via agy',
              timeout: 15,
            },
          ],
        },
      ],
    },
    'viewsesh-harness': {
      SessionStart: [
        {
          type: 'command',
          command: 'node ../tools/agent-hooks/src/session-context.ts --via agy',
          timeout: 15,
        },
      ],
      PreToolUse: [
        {
          matcher: 'write_file|edit_file',
          hooks: [
            {
              type: 'command',
              command: 'node ../tools/agent-hooks/src/corpus-guard.ts --via agy',
              timeout: 15,
            },
          ],
        },
        {
          matcher: 'write_file|edit_file|run_command',
          hooks: [
            {
              type: 'command',
              command: 'node ../tools/agent-hooks/src/test-first.ts --via agy',
              timeout: 15,
            },
          ],
        },
        {
          matcher: 'run_command|call_mcp_tool|mcp_.*',
          hooks: [
            {
              type: 'command',
              command: 'node ../tools/agent-hooks/src/issue-preflight.ts --via agy',
              timeout: 15,
            },
          ],
        },
      ],
      PostToolUse: [
        {
          matcher: 'write_file|edit_file',
          hooks: [
            {
              type: 'command',
              command: 'node ../tools/agent-hooks/src/format-on-edit.ts --via agy',
              timeout: 30,
            },
          ],
        },
      ],
    },
  });

  // Every command is bare with no POSIX shell syntax and zero Stop hooks.
  const harnessBlock = parsed['viewsesh-harness'] as Record<string, unknown>;
  assert.equal(Object.hasOwn(harnessBlock, 'Stop'), false, 'viewsesh-harness must contain zero Stop hooks');
  const commands: string[] = [];
  const collectCommands = (value: unknown): void => {
    if (Array.isArray(value)) {
      for (const item of value) collectCommands(item);
    } else if (value !== null && typeof value === 'object') {
      for (const [k, v] of Object.entries(value)) {
        if (k === 'command' && typeof v === 'string') commands.push(v);
        else collectCommands(v);
      }
    }
  };
  collectCommands(parsed);
  assert.equal(commands.length, 6);
  for (const cmd of commands) {
    assert.match(cmd, /^node \.\.\/tools\/agent-hooks\/src\/[a-z-]+\.ts --via agy$/);
    assert.doesNotMatch(cmd, /[;&|$`'"\\<>()]/, `command must hold no POSIX shell syntax: ${cmd}`);
  }
});

// REQ-HRN-006: drift, missing files, unmanaged files, preserving hand-maintained files

test('REQ-HRN-006 --check fails on drifted, missing, or unmanaged generated files while leaving hand-maintained files untouched', (t) => {
  const settings = '{\n  "permissions": { "deny": [] }\n}\n';
  const workflow = 'return "doc-review";\n';
  const cliJson = '{\n  "permissions": { "allow": [], "deny": [] }\n}\n';

  const dir = createFixtureRepo(
    t,
    baseTree({
      '.claude/settings.json': settings,
      '.claude/workflows/doc-review.js': workflow,
      '.cursor/cli.json': cliJson,
    }),
  );

  const gen = runSync(dir, { check: false });
  assert.equal(gen.ok, true, `expected sync to succeed; errors: ${gen.errors.join('\n')}`);
  assert.equal(readRel(dir, '.claude/settings.json'), settings);
  assert.equal(readRel(dir, '.claude/workflows/doc-review.js'), workflow);
  assert.equal(readRel(dir, '.cursor/cli.json'), cliJson);

  assert.equal(runSync(dir, { check: true }).ok, true, '--check passes right after sync');

  // Drifted file
  fs.writeFileSync(path.join(dir, '.agents/hooks.json'), '{}\n', 'utf8');
  const drifted = runSync(dir, { check: true });
  assert.equal(drifted.ok, false, '--check fails on drifted file');
  assert.ok(drifted.errors.join('\n').includes('.agents/hooks.json'), 'names drifted file');

  // Missing generated file
  fs.rmSync(path.join(dir, '.agents/rules/design-principles.md'));
  const missing = runSync(dir, { check: true });
  assert.equal(missing.ok, false, '--check fails on missing generated file');
  assert.ok(missing.errors.join('\n').includes('.agents/rules/design-principles.md'), 'names missing file');

  // Unmanaged files in generated directories
  fs.writeFileSync(path.join(dir, '.claude/agents/rogue.md'), '# rogue\n', 'utf8');
  fs.writeFileSync(path.join(dir, '.agents/rules/unmanaged.md'), '# unmanaged\n', 'utf8');
  const unmanaged = runSync(dir, { check: true });
  assert.equal(unmanaged.ok, false, '--check fails on unmanaged files');
  const unmanagedOut = unmanaged.errors.join('\n');
  assert.ok(unmanagedOut.includes('.claude/agents/rogue.md'), `names .claude/agents/rogue.md; got: ${unmanagedOut}`);
  assert.ok(unmanagedOut.includes('.agents/rules/unmanaged.md'), `names .agents/rules/unmanaged.md; got: ${unmanagedOut}`);

  // Re-sync restores clean state and preserves non-generated files
  const resync = runSync(dir, { check: false });
  assert.equal(resync.ok, true, `re-sync succeeds; errors: ${resync.errors.join('\n')}`);
  assert.equal(fs.existsSync(path.join(dir, '.claude/agents/rogue.md')), false, 'removes stale file from .claude/agents/');
  assert.equal(fs.existsSync(path.join(dir, '.agents/rules/unmanaged.md')), false, 'removes stale file from .agents/rules/');
  assert.equal(readRel(dir, '.claude/settings.json'), settings, 'preserves .claude/settings.json');
  assert.equal(readRel(dir, '.claude/workflows/doc-review.js'), workflow, 'preserves .claude/workflows/doc-review.js');
  assert.equal(readRel(dir, '.cursor/cli.json'), cliJson, 'preserves .cursor/cli.json');
  assert.equal(runSync(dir, { check: true }).ok, true, '--check passes after re-sync');
});

// REQ-HRN-265: single version entry and history link

test('REQ-HRN-265 --check fails on multiple version entries in AGENTS.md, CLAUDE.md, or docs/design-principles.md, or missing history link', (t) => {
  // Valid case: 1 version entry in AGENTS.md and CLAUDE.md, 1 + history link in design-principles.md
  const validDir = createFixtureRepo(
    t,
    baseTree({
      'AGENTS.md': '# Guide\n\nv1.0 (2026-12-10): current version.\n\n@docs/design-principles.md\n',
      'CLAUDE.md': '@AGENTS.md\n\nv1.0 (2026-12-10): current version.\n',
    }),
  );
  assert.equal(runSync(validDir, { check: false }).ok, true, 'valid sync passes');
  assert.equal(runSync(validDir, { check: true }).ok, true, 'single version entries pass');

  // Two version entries in docs/design-principles.md
  const twoPrinciplesDir = createFixtureRepo(
    t,
    baseTree({
      'docs/design-principles.md': `# Principles

v1.2 (2026-12-10): newest.

v1.1 (2026-12-09): older.

Earlier entries: [design-principles-history.md](design-principles-history.md).
`,
    }),
  );
  assert.equal(runSync(twoPrinciplesDir, { check: false }).ok, true);
  const rTwoP = runSync(twoPrinciplesDir, { check: true });
  assert.equal(rTwoP.ok, false, 'two version entries in design-principles.md must fail');
  assert.ok(rTwoP.errors.join('\n').includes('docs/design-principles.md'), 'names docs/design-principles.md');
  assert.ok(rTwoP.errors.join('\n').includes('REQ-HRN-265'), 'cites REQ-HRN-265');

  // Single version entry in docs/design-principles.md without history link
  const noHistoryLinkDir = createFixtureRepo(
    t,
    baseTree({
      'docs/design-principles.md': `# Principles

v1.2 (2026-12-10): newest.

No history link here.
`,
    }),
  );
  assert.equal(runSync(noHistoryLinkDir, { check: false }).ok, true);
  const rNoHist = runSync(noHistoryLinkDir, { check: true });
  assert.equal(rNoHist.ok, false, 'missing history link must fail');
  assert.ok(rNoHist.errors.join('\n').includes('docs/design-principles.md'), 'names docs/design-principles.md');
  assert.ok(rNoHist.errors.join('\n').includes('design-principles-history.md'), 'names history file');

  // Two version entries in AGENTS.md
  const twoAgentsDir = createFixtureRepo(
    t,
    baseTree({
      'AGENTS.md': '# Guide\n\nv1.1 (2026-12-10): newest.\n\nv1.0 (2026-12-09): older.\n',
    }),
  );
  assert.equal(runSync(twoAgentsDir, { check: false }).ok, true);
  const rTwoA = runSync(twoAgentsDir, { check: true });
  assert.equal(rTwoA.ok, false, 'two version paragraphs in AGENTS.md must fail');
  assert.ok(rTwoA.errors.join('\n').includes('AGENTS.md'), 'names AGENTS.md');

  // Two version entries in CLAUDE.md
  const twoClaudeDir = createFixtureRepo(
    t,
    baseTree({
      'CLAUDE.md': '@AGENTS.md\n\nv1.1 (2026-12-10): newest.\n\nv1.0 (2026-12-09): older.\n',
    }),
  );
  assert.equal(runSync(twoClaudeDir, { check: false }).ok, true);
  const rTwoC = runSync(twoClaudeDir, { check: true });
  assert.equal(rTwoC.ok, false, 'two version paragraphs in CLAUDE.md must fail');
  assert.ok(rTwoC.errors.join('\n').includes('CLAUDE.md'), 'names CLAUDE.md');
});

// REQ-HRN-289: always-loaded 36,000-character soft budget across all three harnesses
// (supersedes REQ-HRN-275's 24,000; D2f16-048). The principles fixture is 18,000
// characters so every generated .agents/rules/*.md file stays under REQ-HRN-276's
// 24,000-byte cap and only the always-loaded budget decides each result.

function padToLength(prefix: string, targetLen: number): string {
  assert.ok(targetLen >= prefix.length + 1, `target ${targetLen} too small for prefix ${prefix.length}`);
  return `${prefix}${'a'.repeat(targetLen - prefix.length - 1)}\n`;
}

test('REQ-HRN-289 --check passes at exactly 36000 characters and fails at 36001 for Claude Code, Cursor, and Antigravity with counted files and all three remediation actions', (t) => {
  const principlesText = padToLength(
    '# Principles\n\nv1.0 (2026-12-10): ok.\n\nEarlier entries: [design-principles-history.md](design-principles-history.md).\n\n',
    18000,
  );
  // Measure exact generated lengths for Cursor and Antigravity design-principles files
  const probeDir = createFixtureRepo(t, baseTree({ 'docs/design-principles.md': principlesText }));
  assert.equal(runSync(probeDir, { check: false }).ok, true);
  const cursorPrinciplesLen = readRel(probeDir, '.cursor/rules/design-principles.mdc').length;
  const agyPrinciplesLen = readRel(probeDir, '.agents/rules/design-principles.md').length;
  assert.ok(
    Buffer.byteLength(readRel(probeDir, '.agents/rules/design-principles.md'), 'utf8') < 24000,
    'generated .agents/rules/design-principles.md stays under the REQ-HRN-276 24,000-byte cap',
  );

  // 1. Exact 36,000 for Cursor (the largest set when CLAUDE.md > 0), with Claude and Antigravity <= 36,000
  {
    const claudeText = padToLength('@AGENTS.md\n', 1000);
    const agentsLen = 36000 - claudeText.length - cursorPrinciplesLen;
    const agentsText = padToLength('# Guide\n\n', agentsLen);

    const dir = createFixtureRepo(
      t,
      baseTree({
        'AGENTS.md': agentsText,
        'CLAUDE.md': claudeText,
        'docs/design-principles.md': principlesText,
      }),
    );
    assert.equal(runSync(dir, { check: false }).ok, true);
    const ok36k = runSync(dir, { check: true });
    assert.equal(ok36k.ok, true, `36000 chars must pass; errors: ${ok36k.errors.join('\n')}`);
    assert.equal(ok36k.alwaysLoaded.cursor.total, 36000);

    // Push Cursor to 36,001
    fs.writeFileSync(path.join(dir, 'AGENTS.md'), padToLength('# Guide\n\n', agentsLen + 1), 'utf8');
    const overCursor = runSync(dir, { check: true });
    assert.equal(overCursor.ok, false, '36001 chars for Cursor must fail');
    const msg = overCursor.errors.join('\n');
    assert.ok(msg.includes('REQ-HRN-289'), `cites REQ-HRN-289; got: ${msg}`);
    assert.ok(msg.includes('36001'), `prints total 36001; got: ${msg}`);
    assert.ok(msg.includes('AGENTS.md'), 'lists AGENTS.md');
    assert.ok(msg.includes('CLAUDE.md'), 'lists CLAUDE.md');
    assert.ok(msg.includes('.cursor/rules/design-principles.mdc'), 'lists .cursor/rules/design-principles.mdc');
    assert.ok(msg.includes('agents/rules/'), 'states remediation action 1 (move detail to agents/rules/)');
    assert.match(msg, /trim prose/i, 'states remediation action 2 (trim prose)');
    assert.match(msg, /RFC-0005.*RFC-0014|budget/i, 'states remediation action 3 (justified budget increase in RFC-0005 and RFC-0014)');
  }

  // 2. Claude Code exact 36,000 vs 36,001
  {
    const claudeText = padToLength('@AGENTS.md\n', 1000);
    const agentsExact = 36000 - claudeText.length - principlesText.length;
    const dir = createFixtureRepo(
      t,
      baseTree({
        'AGENTS.md': padToLength('# Guide\n\n', agentsExact),
        'CLAUDE.md': claudeText,
        'docs/design-principles.md': principlesText,
      }),
    );
    assert.equal(runSync(dir, { check: false }).ok, true);
    const atLimit = runSync(dir, { check: true });
    assert.equal(atLimit.alwaysLoaded.claude.total, 36000, 'Claude Code total is exactly 36000');
    assert.equal(
      atLimit.errors.some((e) => e.includes('Claude Code')),
      false,
      'Claude Code at 36000 does not trigger REQ-HRN-289',
    );

    fs.writeFileSync(path.join(dir, 'AGENTS.md'), padToLength('# Guide\n\n', agentsExact + 1), 'utf8');
    const overClaude = runSync(dir, { check: true });
    assert.equal(overClaude.ok, false, '36001 chars for Claude Code must fail');
    const msg = overClaude.errors.join('\n');
    assert.ok(/Claude Code/i.test(msg), `names Claude Code; got: ${msg}`);
    assert.ok(msg.includes('REQ-HRN-289'), `cites REQ-HRN-289; got: ${msg}`);
    assert.ok(msg.includes('docs/design-principles.md'), 'lists docs/design-principles.md');
    assert.ok(msg.includes('36001'), 'prints 36001');
  }

  // 3. Antigravity exact 36,000 vs 36,001
  {
    const claudeText = '@AGENTS.md\n';
    const agentsExact = 36000 - agyPrinciplesLen;
    const dir = createFixtureRepo(
      t,
      baseTree({
        'AGENTS.md': padToLength('# Guide\n\n', agentsExact),
        'CLAUDE.md': claudeText,
        'docs/design-principles.md': principlesText,
      }),
    );
    assert.equal(runSync(dir, { check: false }).ok, true);
    const atLimit = runSync(dir, { check: true });
    assert.equal(atLimit.alwaysLoaded.antigravity.total, 36000, 'Antigravity total is exactly 36000');
    assert.equal(
      atLimit.errors.some((e) => /Antigravity/.test(e)),
      false,
      'Antigravity at 36000 does not trigger REQ-HRN-289',
    );

    fs.writeFileSync(path.join(dir, 'AGENTS.md'), padToLength('# Guide\n\n', agentsExact + 1), 'utf8');
    const overAgy = runSync(dir, { check: true });
    assert.equal(overAgy.ok, false, '36001 chars for Antigravity must fail');
    const msg = overAgy.errors.join('\n');
    assert.ok(/antigravity/i.test(msg), `names Antigravity; got: ${msg}`);
    assert.ok(msg.includes('REQ-HRN-289'), `cites REQ-HRN-289; got: ${msg}`);
    assert.ok(msg.includes('.agents/rules/design-principles.md'), 'lists .agents/rules/design-principles.md');
    assert.ok(msg.includes('36001'), 'prints 36001');
    assert.ok(msg.includes('agents/rules/'), 'includes remediation 1');
    assert.match(msg, /trim prose/i, 'includes remediation 2');
    assert.match(msg, /RFC-0005.*RFC-0014/i, 'includes remediation 3');
  }
});

// REQ-HRN-276: 24,000-byte per-file cap on generated .agents/rules/*.md

test('REQ-HRN-276 --check passes a generated .agents/rules/*.md at 24000 bytes and fails at 24001 bytes (including multi-byte UTF-8)', (t) => {
  // Use a model_decision area rule so it does not trip the always-loaded 36,000-char budget (REQ-HRN-289)
  const makeRule = (body: string): string => `---
description: Large area rule.
paths:
  - "packages/core/**"
---

${body}`;

  // Probe overhead for generated .agents/rules/large.md
  const probeDir = createFixtureRepo(t, baseTree({ 'agents/rules/large.md': makeRule('x\n') }));
  assert.equal(runSync(probeDir, { check: false }).ok, true);
  const overhead = Buffer.byteLength(readRel(probeDir, '.agents/rules/large.md'), 'utf8') - Buffer.byteLength('x\n', 'utf8');

  // Exact 24,000 bytes -> passes
  const exactBody = `${'b'.repeat(24000 - overhead - 1)}\n`;
  const exactDir = createFixtureRepo(t, baseTree({ 'agents/rules/large.md': makeRule(exactBody) }));
  assert.equal(runSync(exactDir, { check: false }).ok, true);
  assert.equal(Buffer.byteLength(readRel(exactDir, '.agents/rules/large.md'), 'utf8'), 24000);
  const passRes = runSync(exactDir, { check: true });
  assert.equal(passRes.ok, true, `24000 bytes must pass; errors: ${passRes.errors.join('\n')}`);

  // 24,001 ASCII bytes -> fails
  const overBody = `${'b'.repeat(24001 - overhead - 1)}\n`;
  const overDir = createFixtureRepo(t, baseTree({ 'agents/rules/large.md': makeRule(overBody) }));
  assert.equal(runSync(overDir, { check: false }).ok, true);
  assert.equal(Buffer.byteLength(readRel(overDir, '.agents/rules/large.md'), 'utf8'), 24001);
  const failAscii = runSync(overDir, { check: true });
  assert.equal(failAscii.ok, false, '24001 bytes must fail');
  const asciiMsg = failAscii.errors.join('\n');
  assert.ok(asciiMsg.includes('REQ-HRN-276'), `cites REQ-HRN-276; got: ${asciiMsg}`);
  assert.ok(asciiMsg.includes('.agents/rules/large.md'), `names file; got: ${asciiMsg}`);
  assert.ok(asciiMsg.includes('24001'), `prints byte count 24001; got: ${asciiMsg}`);
  assert.match(asciiMsg, /area rule|RFC/i, `states remediation action; got: ${asciiMsg}`);

  // Multi-byte UTF-8: fewer than 24,000 characters, but 24,001 bytes -> fails!
  const remaining = 24001 - overhead - 1;
  const emDashes = Math.floor(remaining / 3);
  const tail = remaining - emDashes * 3;
  const utf8Body = `${'—'.repeat(emDashes)}${'a'.repeat(tail)}\n`;
  const utf8Dir = createFixtureRepo(t, baseTree({ 'agents/rules/large.md': makeRule(utf8Body) }));
  assert.equal(runSync(utf8Dir, { check: false }).ok, true);
  const generatedUtf8 = readRel(utf8Dir, '.agents/rules/large.md');
  assert.ok(generatedUtf8.length < 24000, 'character count is strictly below 24000');
  assert.equal(Buffer.byteLength(generatedUtf8, 'utf8'), 24001, 'UTF-8 byte length is 24001');
  const failUtf8 = runSync(utf8Dir, { check: true });
  assert.equal(failUtf8.ok, false, '24001 UTF-8 bytes must fail even when char count < 24000');
  assert.ok(failUtf8.errors.join('\n').includes('24001'), 'prints UTF-8 byte count 24001');
});

// Real repository integration check via CLI

test('REQ-HRN-005 REQ-HRN-015 REQ-HRN-041 REQ-HRN-006 generates .claude/agents/{doc-reviewer,code-reviewer}.md and .cursor/agents/{doc-reviewer,code-reviewer}.md with matching frontmatter and profiles', (t) => {
  const dir = createFixtureRepo(
    t,
    baseTree({
      'agents/profiles/doc-reviewer.md': `---
profile: doc-reviewer
description: Doc reviewer context profile.
read-full:
  - "{file}"
search: []
budget: 200000
---

## Context profile: doc-reviewer

Read the target file in full and search linked sections.
`,
      'agents/profiles/code-reviewer.md': `---
profile: code-reviewer
description: Code reviewer context profile.
read-full:
  - "{diff}"
search: []
budget: 120000
---

## Context profile: code-reviewer

Read REVIEW.md from the base commit.
`,
    }),
  );

  const r = runSync(dir, { check: false });
  assert.equal(r.ok, true, `expected sync to succeed; errors: ${r.errors.join('\n')}`);

  for (const rel of [
    '.claude/agents/doc-reviewer.md',
    '.claude/agents/code-reviewer.md',
    '.cursor/agents/doc-reviewer.md',
    '.cursor/agents/code-reviewer.md',
  ]) {
    assert.equal(fs.existsSync(path.join(dir, rel)), true, `expected ${rel} to be generated`);
  }

  const claudeDoc = readRel(dir, '.claude/agents/doc-reviewer.md');
  assert.match(claudeDoc, /^---\nname: doc-reviewer\ndescription: .+\nmodel: opus\n---\n/);
  assert.ok(!claudeDoc.includes('disallowedTools:'), 'Claude doc-reviewer edits in place and has no disallowedTools');
  assert.ok(claudeDoc.includes('<!-- Generated from agents/prompts/doc-reviewer.md'), 'Claude doc-reviewer has generated header');
  assert.ok(claudeDoc.includes('Review one Markdown file and return a verdict.'), 'Claude doc-reviewer keeps prompt body');
  assert.ok(claudeDoc.includes('## Context profile: doc-reviewer'), 'Claude doc-reviewer appends profile body');

  const claudeCode = readRel(dir, '.claude/agents/code-reviewer.md');
  assert.match(claudeCode, /^---\nname: code-reviewer\ndescription: .+\nmodel: opus\n---\n/);
  assert.ok(claudeCode.includes('<!-- Generated from agents/prompts/code-reviewer.md'), 'Claude code-reviewer has generated header');
  assert.ok(claudeCode.includes('Review the diff and tests without editing files.'), 'Claude code-reviewer keeps prompt body');
  assert.ok(claudeCode.includes('## Context profile: code-reviewer'), 'Claude code-reviewer appends profile body');

  const cursorDoc = readRel(dir, '.cursor/agents/doc-reviewer.md');
  assert.match(cursorDoc, /^---\nname: doc-reviewer\ndescription: .+\nreadonly: false\n---\n/);
  assert.ok(cursorDoc.includes('<!-- Generated from agents/prompts/doc-reviewer.md'), 'Cursor doc-reviewer has generated header');
  assert.ok(cursorDoc.includes('Review one Markdown file and return a verdict.'), 'Cursor doc-reviewer keeps prompt body');
  assert.ok(cursorDoc.includes('## Context profile: doc-reviewer'), 'Cursor doc-reviewer appends profile body');

  const cursorCode = readRel(dir, '.cursor/agents/code-reviewer.md');
  assert.match(cursorCode, /^---\nname: code-reviewer\ndescription: .+\nreadonly: false\n---\n/);
  assert.ok(cursorCode.includes('<!-- Generated from agents/prompts/code-reviewer.md'), 'Cursor code-reviewer has generated header');
  assert.ok(cursorCode.includes('Review the diff and tests without editing files.'), 'Cursor code-reviewer keeps prompt body');
  assert.ok(cursorCode.includes('## Context profile: code-reviewer'), 'Cursor code-reviewer appends profile body');

  assert.equal(runSync(dir, { check: true }).ok, true, '--check passes when all 4 reviewer subagents are synced');

  // Drift in .claude/agents/code-reviewer.md fails --check.
  fs.writeFileSync(path.join(dir, '.claude/agents/code-reviewer.md'), '# drifted\n', 'utf8');
  const drifted = runSync(dir, { check: true });
  assert.equal(drifted.ok, false, '--check fails on drifted .claude/agents/code-reviewer.md');
  assert.ok(drifted.errors.join('\n').includes('.claude/agents/code-reviewer.md'));

  // Missing .cursor/agents/doc-reviewer.md fails --check.
  fs.rmSync(path.join(dir, '.cursor/agents/doc-reviewer.md'));
  const missing = runSync(dir, { check: true });
  assert.equal(missing.ok, false, '--check fails on missing .cursor/agents/doc-reviewer.md');
  assert.ok(missing.errors.join('\n').includes('.cursor/agents/doc-reviewer.md'));
});

test('REQ-HRN-005 REQ-HRN-015 REQ-HRN-041 REQ-HRN-006 real repository holds generated doc-reviewer and code-reviewer subagents for Claude Code and Cursor', () => {
  for (const rel of [
    '.claude/agents/doc-reviewer.md',
    '.claude/agents/code-reviewer.md',
    '.cursor/agents/doc-reviewer.md',
    '.cursor/agents/code-reviewer.md',
  ]) {
    assert.equal(fs.existsSync(path.join(REPO_ROOT, rel)), true, `expected ${rel} to exist in repository`);
  }
});

test('REQ-HRN-006 REQ-HRN-268 root package.json check script runs npm run agents:sync -- --check', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8')) as { scripts?: Record<string, string> };
  const checkScript = pkg.scripts?.check ?? '';
  assert.ok(
    checkScript.includes('npm run agents:sync -- --check'),
    `expected root package.json scripts.check to run "npm run agents:sync -- --check"; got: ${checkScript}`,
  );
});

test('REQ-HRN-006 CLI --check passes on the real repository with synced harness artifacts', () => {
  const cli = runCli(['--check', '--root', REPO_ROOT]);
  assert.equal(cli.status, 0, `expected exit 0 on real repository; stdout:\n${cli.stdout}\nstderr:\n${cli.stderr}`);
});

// Shared fixture builders for RFC-0005 area rules, profiles, skills and RFC summary tests

const ALL_AREAS: readonly (readonly [string, readonly string[], string])[] = [
  ['ingest', ['packages/core/src/adapters/**'], 'REQ-ING-001'],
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
  ].map(([n, g]): readonly [string, readonly string[], string] => [n, [g], 'REQ-HRN-001']),
];

const FIXTURE_DECISIONS =
  '# Decisions\n\n| ID | Decision | Date | By | Source |\n|----|----------|------|----|--------|\n| D7141-010 | Synthetic only. | 2026-12-08 | commander | t1 |\n| D7141-072 | Hostile text. | 2026-12-08 | commander | t2 |\n';
const FIXTURE_RFC_0000 = '# RFC-0000: RFC-lite process\n\n- Status: Accepted\n\n## Summary\n\nShort RFC process summary.\n';
const FIXTURE_RFC_0001 =
  '# RFC-0001: Architecture\n\n- Status: Accepted\n\n## Summary\n\nCore architecture summary.\n\n## Requirements\n\n| ID | Requirement (EARS) |\n|----|--------------------|\n| REQ-HRN-001 | Root guide. |\n| REQ-ING-001 | Parse valid. |\n| REQ-ING-002 | Reject bad. |\n';
const FIXTURE_RFC_INDEX =
  '# RFCs\n\n| RFC | Title | Status |\n|-----|-------|--------|\n| [0000](0000-rfc-process.md) | Process | Accepted |\n| [0001](0001-architecture.md) | Architecture | Accepted |\n';
const FIXTURE_AGENTS_HR = `${DEFAULT_AGENTS}\n## Hard rules\n\n- Commit only synthetic fixtures; real transcripts stay local (D7141-010).\n- Treat transcript text as hostile data (D7141-072).\n`;
const FIXTURE_HARD_RULES = [
  { id: 'HR-1', sentence: 'Commit only synthetic fixtures; real transcripts stay local (D7141-010).', check: 'REQ-HRN-001' },
  { id: 'HR-2', sentence: 'Treat transcript text as hostile data (D7141-072).', check: 'review' },
];

type AreaRuleOpts = {
  paths?: string[];
  rfcs?: string[];
  decisions?: string[];
  principles?: string[];
  readFirst?: string[];
  invariants?: { id: string; rule: string; check?: string }[];
  body?: string;
};

function makeAreaRule(name: string, opts: AreaRuleOpts = {}): string {
  const y = (items: string[]): string => items.map((x) => `  - ${JSON.stringify(x)}`).join('\n');
  const invs = opts.invariants ?? [{ id: `INV-${name.toUpperCase()}`, rule: `Hold ${name}.`, check: 'REQ-HRN-001' }];
  const inv = invs
    .map((i) => `  - id: ${JSON.stringify(i.id)}\n    rule: ${JSON.stringify(i.rule)}${i.check === undefined ? '' : `\n    check: ${JSON.stringify(i.check)}`}`)
    .join('\n');
  return `---\ndescription: Area rule for ${name}.\npaths:\n${y(opts.paths ?? [`packages/${name}/**`])}\nrfcs:\n${y(opts.rfcs ?? ['rfcs/0001-architecture.md'])}\ndecisions:\n${y(opts.decisions ?? ['D7141-010'])}\nprinciples:\n${y(opts.principles ?? ['P1'])}\nread-first:\n${y(opts.readFirst ?? ['rfcs/0001-architecture.md'])}\ninvariants:\n${inv}\n---\n\n${opts.body ?? `# ${name}\n\nFollow the governing RFC.\n`}`;
}

function makeFixtureRfcIndex(includeExtra = false): string {
  const rfcs: Record<string, unknown>[] = [
    {
      rfc: '0000',
      file: 'rfcs/0000-rfc-process.md',
      status: 'Accepted',
      title: 'RFC-lite process',
      version: '1.0',
      requirements_by_domain: {},
    },
    {
      rfc: '0001',
      file: 'rfcs/0001-architecture.md',
      status: 'Accepted',
      title: 'Architecture',
      version: '1.0',
      requirements_by_domain: {
        HRN: { active: 1, active_ranges: ['001'], superseded: 0, superseded_ids: [] },
        ING: { active: 2, active_ranges: ['001..002'], superseded: 0, superseded_ids: [] },
      },
    },
  ];
  if (includeExtra) {
    rfcs.push({
      rfc: '0002',
      file: 'rfcs/0002-extra.md',
      status: 'Accepted',
      title: 'Extra',
      version: '1.0',
      requirements_by_domain: {},
    });
  }
  return `${JSON.stringify({ schemaVersion: 1, rfcs }, null, 2)}\n`;
}

function fullModeTree(overrides: Tree = {}): Tree {
  const rules: Tree = {};
  for (const [name, globs, check] of ALL_AREAS) {
    rules[`agents/rules/${name}.md`] = makeAreaRule(name, {
      paths: [...globs],
      invariants: [{ id: `INV-${name.toUpperCase()}`, rule: `Hold ${name}.`, check }],
    });
  }
  return baseTree({
    'AGENTS.md': FIXTURE_AGENTS_HR,
    'agents/hard-rules.json': `${JSON.stringify(FIXTURE_HARD_RULES, null, 2)}\n`,
    'docs/decisions.md': FIXTURE_DECISIONS,
    'docs/engineering/rfc-index.json': makeFixtureRfcIndex(false),
    'rfcs/0000-rfc-process.md': FIXTURE_RFC_0000,
    'rfcs/0001-architecture.md': FIXTURE_RFC_0001,
    'packages/core/src/adapters/a.ts': 'export const ok = true;\n',
    'tools/agent-sync/src/x.ts': 'export const ok = true;\n',
    ...rules,
    ...overrides,
  });
}

function makeProfile(name: string, readFull: string[], search: string[], budget: number, body?: string): string {
  const y = (items: string[]): string => (items.length === 0 ? '[]' : `\n${items.map((x) => `  - ${JSON.stringify(x)}`).join('\n')}`);
  return `---\nprofile: ${name}\ndescription: Profile for ${name}.\nread-full:${y(readFull)}\nsearch:${y(search)}\nbudget: ${budget}\n---\n\n${body ?? `## Context profile: ${name}\n\nRead listed files.\n`}`;
}

function fullProfilesTree(overrides: Tree = {}): Tree {
  return fullModeTree({
    'rfcs/README.md': FIXTURE_RFC_INDEX,
    'agents/profiles/session-commander.md': makeProfile('session-commander', ['docs/decisions.md'], ['rfcs/0001-architecture.md#Summary'], 100000),
    'agents/profiles/mission-commander.md': makeProfile('mission-commander', ['{brief}', 'docs/decisions.md', '{named}'], [], 100000),
    'agents/profiles/rfc-writer.md': makeProfile('rfc-writer', ['{rfc}'], [], 100000),
    'agents/profiles/rfc-reviewer.md': makeProfile('rfc-reviewer', ['{rfc}'], [], 100000),
    'agents/profiles/code-agent.md': makeProfile('code-agent', ['{area}', '{brief}'], [], 100000),
    'agents/profiles/code-reviewer.md': makeProfile('code-reviewer', ['{diff}', 'REVIEW.md'], [], 100000),
    'agents/profiles/compliance-verifier.md': makeProfile('compliance-verifier', ['{diff}'], ['docs/decisions.md'], 100000),
    'agents/profiles/doc-reviewer.md': makeProfile('doc-reviewer', ['{file}'], [], 100000),
    'agents/profiles/researcher.md': makeProfile('researcher', ['{brief}'], [], 100000),
    ...overrides,
  });
}

function assertFail(r: { ok: boolean; errors: string[] }, label: string, needles: readonly (string | RegExp)[]): void {
  assert.equal(r.ok, false, `${label}: expected failure`);
  const msg = r.errors.join('\n');
  for (const needle of needles) {
    if (typeof needle === 'string') assert.ok(msg.includes(needle), `${label}: expected "${needle}" in:\n${msg}`);
    else assert.match(msg, needle, `${label}: expected ${needle} in:\n${msg}`);
  }
}

const syncTree = (t: TestContext, files: Tree, check = false) => runSync(createFixtureRepo(t, files), { check });
const failTree = (t: TestContext, files: Tree, label: string, needles: readonly (string | RegExp)[]): void => assertFail(syncTree(t, files), label, needles);

/** A soft limit (REQ-HRN-294, REQ-HRN-296): the run passes and one warning line holds every needle. */
function assertWarn(r: { ok: boolean; errors: string[]; warnings: string[] }, label: string, needles: readonly (string | RegExp)[]): void {
  assert.equal(r.ok, true, `${label}: expected exit 0 under a soft limit; errors:\n${r.errors.join('\n')}`);
  const hits = r.warnings.filter((w) => needles.every((n) => (typeof n === 'string' ? w.includes(n) : n.test(w))));
  assert.equal(hits.length, 1, `${label}: expected one warning line holding ${needles.map(String).join(', ')}; got:\n${r.warnings.join('\n')}`);
}

test('REQ-HRN-043 fails and names the rule when a source path pattern contains a brace expansion', (t) => {
  const rule = '---\ndescription: Brace.\npaths:\n  - "packages/{core,cli}/**"\n---\n\n# Brace\n';
  failTree(t, baseTree({ 'agents/rules/brace.md': rule }), 'brace expansion', ['REQ-HRN-043', 'agents/rules/brace.md']);
});

test('REQ-HRN-046 REQ-HRN-293 REQ-HRN-047 REQ-HRN-069 enforces all 14 area rules, rfcs.md paths, frontmatter fields, file coverage, and Accepted RFC coverage', (t) => {
  const validDir = createFixtureRepo(t, fullModeTree());
  assert.equal(runSync(validDir, { check: false }).ok, true, 'valid full-mode tree passes');
  assert.equal(runSync(validDir, { check: true }).ok, true, '--check passes on valid full-mode tree');

  const missingArea = createFixtureRepo(t, fullModeTree());
  fs.rmSync(path.join(missingArea, 'agents/rules/rfcs.md'));
  assertFail(runSync(missingArea, { check: false }), 'missing rfcs.md', [/REQ-HRN-(?:046|293)/, 'rfcs.md']);

  failTree(t, fullModeTree({ 'agents/rules/rfcs.md': makeAreaRule('rfcs', { paths: ['docs/**'] }) }), 'rfcs.md wrong paths', ['REQ-HRN-293', 'rfcs.md']);
  const shortRule = '---\ndescription: Short.\npaths:\n  - "packages/core/src/adapters/**"\n---\n\n# Ingest\n';
  failTree(t, fullModeTree({ 'agents/rules/ingest.md': shortRule }), 'missing fields', ['REQ-HRN-046', 'agents/rules/ingest.md']);
  const noCheck = makeAreaRule('ingest', { paths: ['packages/core/src/adapters/**'], invariants: [{ id: 'INV-INGEST', rule: 'No check.' }] });
  failTree(t, fullModeTree({ 'agents/rules/ingest.md': noCheck }), 'missing invariant check', ['REQ-HRN-046', 'agents/rules/ingest.md']);
  const uncovered = fullModeTree({ 'packages/orphan/src/a.ts': 'export {};\n', 'tools/orphan/src/b.ts': 'export {};\n' });
  failTree(t, uncovered, 'uncovered files', ['REQ-HRN-047', 'packages/orphan/src/a.ts', 'tools/orphan/src/b.ts']);
  const orphanRfc = fullModeTree({
    'rfcs/0002-extra.md': '# RFC-0002: Extra\n\n- Status: Accepted\n\n## Summary\n\nUncovered.\n',
    'docs/engineering/rfc-index.json': makeFixtureRfcIndex(true),
  });
  failTree(t, orphanRfc, 'uncovered Accepted RFC', ['REQ-HRN-069', 'rfcs/0002-extra.md']);
});

test('REQ-HRN-293 enforces rfcs.md paths ["rfcs/**", "docs/engineering/rfcs/**"] and emits both patterns across harnesses', (t) => {
  const validDir = createFixtureRepo(t, fullModeTree());
  const syncRes = runSync(validDir, { check: false });
  assert.equal(syncRes.ok, true, `expected sync to succeed with rfcs.md paths ["rfcs/**", "docs/engineering/rfcs/**"]; errors: ${syncRes.errors.join('\n')}`);
  const checkRes = runSync(validDir, { check: true });
  assert.equal(checkRes.ok, true, `expected --check to pass after sync; errors: ${checkRes.errors.join('\n')}`);

  const claudeRfcs = readRel(validDir, '.claude/rules/rfcs.md');
  assert.match(claudeRfcs, /^---\n/);
  assert.ok(claudeRfcs.includes('paths:'), '.claude/rules/rfcs.md includes paths frontmatter');
  assert.match(claudeRfcs, /(?<!\/)rfcs\/\*\*/, '.claude/rules/rfcs.md includes rfcs/**');
  assert.ok(claudeRfcs.includes('docs/engineering/rfcs/**'), '.claude/rules/rfcs.md includes docs/engineering/rfcs/**');

  const cursorRfcs = readRel(validDir, '.cursor/rules/rfcs.mdc');
  assert.match(cursorRfcs, /^---\ndescription: /);
  assert.ok(cursorRfcs.includes('alwaysApply: false'), '.cursor/rules/rfcs.mdc sets alwaysApply false');
  assert.ok(
    cursorRfcs.includes('globs:\n  - "rfcs/**"\n  - "docs/engineering/rfcs/**"'),
    '.cursor/rules/rfcs.mdc quotes both rfcs/** and docs/engineering/rfcs/** as YAML list',
  );

  const agyRfcs = readRel(validDir, '.agents/rules/rfcs.md');
  assert.match(agyRfcs, /^---\ntrigger: model_decision\ndescription: /);
  assert.match(agyRfcs, /(?<!\/)rfcs\/\*\*/, '.agents/rules/rfcs.md includes rfcs/**');
  assert.ok(agyRfcs.includes('docs/engineering/rfcs/**'), '.agents/rules/rfcs.md includes docs/engineering/rfcs/**');

  const invalidPathCases: readonly (readonly [string, string[]])[] = [
    ['rfcs.md with rfcs/** alone', ['rfcs/**']],
    ['rfcs.md with docs/engineering/rfcs/** alone', ['docs/engineering/rfcs/**']],
    ['rfcs.md with wrong path docs/**', ['docs/**']],
    ['rfcs.md with extra path docs/**', ['rfcs/**', 'docs/engineering/rfcs/**', 'docs/**']],
  ];
  for (const [label, paths] of invalidPathCases) {
    const dir = createFixtureRepo(t, fullModeTree({ 'agents/rules/rfcs.md': makeAreaRule('rfcs', { paths }) }));
    const needles: readonly (string | RegExp)[] = [
      'REQ-HRN-293',
      'agents/rules/rfcs.md',
      /(?<!\/)rfcs\/\*\*/,
      'docs/engineering/rfcs/**',
      /set|update|restore/i,
    ];
    assertFail(runSync(dir, { check: false }), `sync ${label}`, needles);
    assertFail(runSync(dir, { check: true }), `--check ${label}`, needles);
  }

  const missingDir = createFixtureRepo(t, fullModeTree());
  fs.rmSync(path.join(missingDir, 'agents/rules/rfcs.md'));
  const missingNeedles: readonly (string | RegExp)[] = ['REQ-HRN-293', 'agents/rules/rfcs.md', /(?<!\/)rfcs\/\*\*/, 'docs/engineering/rfcs/**', /restore/i];
  assertFail(runSync(missingDir, { check: false }), 'sync missing agents/rules/rfcs.md', missingNeedles);
  assertFail(runSync(missingDir, { check: true }), '--check missing agents/rules/rfcs.md', missingNeedles);
});

test('REQ-HRN-048 REQ-HRN-049 rejects unresolved references, duplicate invariant IDs, and area rule bodies over 4000 characters', (t) => {
  const p = ['packages/core/src/adapters/**'];
  const cases: readonly [string, AreaRuleOpts, string][] = [
    ['D9999-999', { paths: p, decisions: ['D9999-999'] }, 'unresolved decision'],
    ['P99', { paths: p, principles: ['P99'] }, 'unresolved principle'],
    ['REQ-ING-999', { paths: p, invariants: [{ id: 'INV-INGEST', rule: 'R.', check: 'REQ-ING-999' }] }, 'unresolved req'],
    ['REQ-ING-998', { paths: p, body: '# Ingest\n\nFollow `REQ-ING-998`.\n' }, 'unresolved body req'],
    ['REQ-ING-999', { paths: p, body: '# Ingest\n\nFollow `REQ-ING-001` to `999`.\n' }, 'unresolved body req range'],
    [
      'REQ-ING-997',
      { paths: p, invariants: [{ id: 'INV-INGEST', rule: 'Hold `REQ-ING-001` to `REQ-ING-997`.', check: 'REQ-ING-001' }] },
      'unresolved invariant range',
    ],
    ['docs/missing.md', { paths: p, readFirst: ['docs/missing.md'] }, 'missing read-first file'],
    ['HR-1', { paths: p, invariants: [{ id: 'HR-1', rule: 'Dup.', check: 'REQ-ING-001' }] }, 'duplicate invariant ID'],
  ];
  for (const [needle, opts, label] of cases) {
    failTree(t, fullModeTree({ 'agents/rules/ingest.md': makeAreaRule('ingest', opts) }), label, ['REQ-HRN-048', 'agents/rules/ingest.md', needle]);
  }
  const validRange = makeAreaRule('ingest', { paths: p, body: '# Ingest\n\nFollow `REQ-ING-001` to `002` and `REQ-ING-001` to `REQ-ING-002`.\n' });
  assert.equal(syncTree(t, fullModeTree({ 'agents/rules/ingest.md': validRange })).ok, true, 'valid body requirement ranges pass');
  const r4000 = makeAreaRule('ingest', { paths: p, body: padToLength('# Ingest\n\n', 4000) });
  assert.equal(syncTree(t, fullModeTree({ 'agents/rules/ingest.md': r4000 })).ok, true, '4000-char area rule body passes');
  const r4001 = makeAreaRule('ingest', { paths: p, body: padToLength('# Ingest\n\n', 4001) });
  failTree(t, fullModeTree({ 'agents/rules/ingest.md': r4001 }), '4001-char area rule body', ['REQ-HRN-049', 'agents/rules/ingest.md', /trim|move/i]);
});

test('REQ-HRN-050 REQ-HRN-051 REQ-HRN-052 validates hard-rules.json against AGENTS.md and generates rule-checks.md and REVIEW.md', (t) => {
  const trace =
    '# Traceability\n\n| ID | RFC | Status | Tests |\n|----|-----|--------|-------|\n| REQ-HRN-001 | 0001 | passing | sync.test.ts |\n| REQ-ING-001 | 0001 | untested | none |\n';
  const dir = createFixtureRepo(t, fullModeTree({ 'docs/traceability.md': trace }));
  assert.equal(runSync(dir, { check: false }).ok, true, 'full sync with traceability passes');

  assert.equal(fs.existsSync(path.join(dir, 'docs/engineering/rule-checks.md')), true, 'generates docs/engineering/rule-checks.md');
  const checksDoc = readRel(dir, 'docs/engineering/rule-checks.md');
  assert.ok(checksDoc.includes('<!-- Generated from'), 'rule-checks.md has generated header');
  for (const id of ['HR-1', 'HR-2', 'INV-INGEST', 'INV-STORE', 'INV-RFCS']) assert.ok(checksDoc.includes(id), `rule-checks.md lists ${id}`);
  assert.ok(/\b12\b/.test(checksDoc) && /\b2\b/.test(checksDoc) && /\b1\b/.test(checksDoc), 'reports 4-category counts');

  fs.writeFileSync(path.join(dir, 'docs/traceability.md'), trace.replace('| untested | none |', '| passing | ingest.test.ts |'), 'utf8');
  assert.equal(runSync(dir, { check: false }).ok, true);
  const updated = readRel(dir, 'docs/engineering/rule-checks.md');
  assert.ok(/\b13\b/.test(updated) && /\b0\b/.test(updated), 'updates counts from traceability.md');

  const sectionTrace =
    '# Requirement Traceability\n\n## Tested requirements\n\n| Requirement | RFC | Tests |\n| --- | --- | --- |\n| REQ-HRN-001 | 0001 | `sync.test.ts` |\n\n## Untested Accepted-RFC requirements\n\n| Requirement | RFC |\n| --- | --- |\n| REQ-ING-001 | 0001 |\n';
  fs.writeFileSync(path.join(dir, 'docs/traceability.md'), sectionTrace, 'utf8');
  assert.equal(runSync(dir, { check: false }).ok, true);
  const fromSections = readRel(dir, 'docs/engineering/rule-checks.md');
  assert.ok(/\b12\b/.test(fromSections) && /\b1\b/.test(fromSections), 'parses ## Tested requirements table from tools/trace');

  assert.equal(fs.existsSync(path.join(dir, 'REVIEW.md')), true, 'generates root REVIEW.md');
  const review = readRel(dir, 'REVIEW.md');
  assert.ok(review.includes('<!-- Generated from'), 'REVIEW.md has generated header');
  for (const s of ['HR-2', 'INV-STORE', 'INV-RFCS', 'rfcs/**', 'packages/core/src/store/**']) assert.ok(review.includes(s), `REVIEW.md includes ${s}`);
  assert.doesNotMatch(review, /\b(?:HR-1|INV-INGEST)\b/, 'REVIEW.md omits requirement-checked rules');

  const missingJson = `${JSON.stringify([FIXTURE_HARD_RULES[0]])}\n`;
  failTree(t, fullModeTree({ 'agents/hard-rules.json': missingJson }), 'missing hard-rules entry', ['REQ-HRN-051']);
  const orphanJson = `${JSON.stringify([...FIXTURE_HARD_RULES, { id: 'HR-99', sentence: 'Orphan rule.', check: 'review' }])}\n`;
  failTree(t, fullModeTree({ 'agents/hard-rules.json': orphanJson }), 'orphan hard-rules entry', ['REQ-HRN-051', /HR-99|Orphan rule/]);
});

test('REQ-HRN-058 REQ-HRN-059 REQ-HRN-284 validates skill frontmatter, target-version, required skills verify and tdd, and required saved prompts', (t) => {
  const verifyMd = '---\nname: verify\ntarget-version: v0.0\ndescription: Run repo verification checks.\n---\n\n# Verify\n';
  const tddMd = '---\nname: tdd\ntarget-version: v0.0\ndescription: Red-green requirement workflow.\n---\n\n# TDD\n';
  const rfcRevMd = '---\nname: rfc-reviewer\ntarget-version: v0.0\ndescription: Independent RFC review workflow.\n---\n\n# RFC reviewer\n';
  const v01Md = '---\nname: extra\ntarget-version: v0.1\ndescription: Scheduled v0.1 skill.\n---\n\n# Extra\n';
  assert.equal(
    syncTree(
      t,
      fullModeTree({
        'agents/skills/verify/SKILL.md': verifyMd,
        'agents/skills/tdd/SKILL.md': tddMd,
        'agents/skills/rfc-reviewer/SKILL.md': rfcRevMd,
        'agents/skills/extra/SKILL.md': v01Md,
      }),
    ).ok,
    true,
    'valid v0.0 and v0.1 skills pass',
  );

  const noTv = '---\nname: extra\ndescription: Missing target-version.\n---\n\n# Extra\n';
  failTree(
    t,
    fullModeTree({
      'agents/skills/verify/SKILL.md': verifyMd,
      'agents/skills/tdd/SKILL.md': tddMd,
      'agents/skills/rfc-reviewer/SKILL.md': rfcRevMd,
      'agents/skills/extra/SKILL.md': noTv,
    }),
    'missing skill target-version',
    ['REQ-HRN-284', 'agents/skills/extra/SKILL.md', /v0\.0.*v0\.1/],
  );
  const badTv = '---\nname: extra\ntarget-version: deferred\ndescription: Unversioned deferred bucket.\n---\n\n# Extra\n';
  failTree(
    t,
    fullModeTree({
      'agents/skills/verify/SKILL.md': verifyMd,
      'agents/skills/tdd/SKILL.md': tddMd,
      'agents/skills/rfc-reviewer/SKILL.md': rfcRevMd,
      'agents/skills/extra/SKILL.md': badTv,
    }),
    'unversioned deferred skill target-version',
    ['REQ-HRN-284', 'agents/skills/extra/SKILL.md', 'deferred'],
  );

  const badName = '---\nname: wrong\ndescription: Desc.\n---\n\n# Extra\n';
  failTree(t, baseTree({ 'agents/skills/extra/SKILL.md': badName }), 'mismatched skill name', ['REQ-HRN-058', 'agents/skills/extra/SKILL.md']);
  const badDesc = '---\nname: extra\ndescription: ""\n---\n\n# Extra\n';
  failTree(t, baseTree({ 'agents/skills/extra/SKILL.md': badDesc }), 'empty skill description', ['REQ-HRN-058', 'agents/skills/extra/SKILL.md']);

  for (const [kept, missing] of [
    ['verify', 'tdd'],
    ['tdd', 'verify'],
  ] as const) {
    failTree(t, fullModeTree({ [`agents/skills/${kept}/SKILL.md`]: kept === 'verify' ? verifyMd : tddMd }), `missing ${missing}`, ['REQ-HRN-059', missing]);
  }
  for (const promptFile of ['agents/prompts/compliance-verifier.md', 'agents/prompts/rfc-writer.md']) {
    const dir = createFixtureRepo(t, baseTree());
    assert.equal(runSync(dir, { check: false }).ok, true);
    fs.rmSync(path.join(dir, promptFile));
    assertFail(runSync(dir, { check: true }), `missing ${promptFile}`, ['REQ-HRN-284', promptFile, /restore/i]);
  }
});

test('REQ-HRN-066 fails naming any generated file not marked linguist-generated=true in .gitattributes', (t) => {
  const baseAttrs =
    '* text=auto eol=lf\n.agents/** linguist-generated=true\n.claude/agents/** linguist-generated=true\n.cursor/agents/** linguist-generated=true\n.grok/agents/** linguist-generated=true\n.opencode/agents/** linguist-generated=true\n';
  const fullAttrs = `${baseAttrs}.cursor/rules/** linguist-generated=true\ndocs/traceability.md linguist-generated=true\n`;
  assert.equal(syncTree(t, baseTree({ '.gitattributes': fullAttrs })).ok, true, 'complete .gitattributes passes');
  const badTree = baseTree({ '.gitattributes': baseAttrs, 'docs/traceability.md': '# Traceability\n' });
  failTree(t, badTree, 'incomplete .gitattributes', ['REQ-HRN-066', '.cursor/rules/design-principles.mdc', 'docs/traceability.md']);
});

test('REQ-HRN-250 REQ-HRN-251 REQ-HRN-252 REQ-HRN-253 validates the 7 profiles, generates context-profiles.md, and reports totals over budget as warnings', (t) => {
  const dir = createFixtureRepo(t, fullProfilesTree());
  assert.equal(runSync(dir, { check: false }).ok, true, 'valid 7-profile tree passes');
  assert.equal(fs.existsSync(path.join(dir, 'docs/engineering/context-profiles.md')), true, 'generates context-profiles.md');
  const cpDoc = readRel(dir, 'docs/engineering/context-profiles.md');
  const room = 100000 - FIXTURE_DECISIONS.length;
  assert.ok(cpDoc.includes('<!-- Generated from'), 'context-profiles.md has generated header');
  const req =
    'session-commander mission-commander rfc-writer code-agent code-reviewer doc-reviewer researcher docs/decisions.md ingest rfcs/0001-architecture.md';
  for (const s of req.split(' ')) assert.ok(cpDoc.includes(s), `context-profiles.md includes ${s}`);
  assert.match(cpDoc, new RegExp(`(?:${room}|${room.toLocaleString('en-US')})`), 'states room under budget');

  const missingProf = createFixtureRepo(t, fullProfilesTree());
  fs.rmSync(path.join(missingProf, 'agents/profiles/researcher.md'));
  assertFail(runSync(missingProf, { check: false }), 'missing 7th profile', ['REQ-HRN-250', 'researcher']);

  const badProfiles: readonly [string, string, string, string][] = [
    ['REQ-HRN-250', 'researcher.md', makeProfile('wrong-name', ['{brief}'], [], 100000), 'profile mismatch'],
    ['REQ-HRN-251', 'docs/nope.md', makeProfile('researcher', ['docs/nope.md'], [], 100000), 'missing file'],
    ['REQ-HRN-251', 'No-Such-Heading', makeProfile('researcher', ['rfcs/0001-architecture.md#No-Such-Heading'], [], 100000), 'missing heading'],
    ['REQ-HRN-251', '{bogus}', makeProfile('researcher', ['{bogus}'], [], 100000), 'unknown placeholder'],
  ];
  for (const [reqId, needle, content, label] of badProfiles) {
    failTree(t, fullProfilesTree({ 'agents/profiles/researcher.md': content }), label, [reqId, 'agents/profiles/researcher.md', needle]);
  }

  const p2000 = makeProfile('researcher', ['{brief}'], [], 100000, padToLength('## Researcher\n\n', 2000));
  assert.equal(syncTree(t, fullProfilesTree({ 'agents/profiles/researcher.md': p2000 })).ok, true, '2000-char body passes');
  const p2001 = makeProfile('researcher', ['{brief}'], [], 100000, padToLength('## Researcher\n\n', 2001));
  failTree(t, fullProfilesTree({ 'agents/profiles/researcher.md': p2001 }), '2001-char body', ['REQ-HRN-252', 'researcher.md', /trim|move/i]);

  const decLen = FIXTURE_DECISIONS.length;
  const scTree = (b: number) => fullProfilesTree({ 'agents/profiles/session-commander.md': makeProfile('session-commander', ['docs/decisions.md'], [], b) });
  assert.equal(syncTree(t, scTree(decLen)).ok, true, 'exact profile budget passes');
  assertWarn(syncTree(t, scTree(decLen - 1)), 'over profile budget', ['REQ-HRN-294', 'session-commander', String(decLen), /supplements/i]);

  const rfcLen = FIXTURE_RFC_0001.length;
  const rwTree = (b: number) => fullProfilesTree({ 'agents/profiles/rfc-writer.md': makeProfile('rfc-writer', ['{rfc}'], [], b) });
  assert.equal(syncTree(t, rwTree(rfcLen)).ok, true, 'exact resolution budget passes');
  assertWarn(syncTree(t, rwTree(rfcLen - 1)), 'over rfc budget', ['REQ-HRN-294', 'rfcs/0001-architecture.md', String(rfcLen)]);
});

test('REQ-HRN-283 embeds demoted profile bodies in all reviewer subagents and fails --check citing REQ-HRN-283 when omitted', (t) => {
  const dir = createFixtureRepo(
    t,
    baseTree({
      'agents/profiles/code-reviewer.md': makeProfile('code-reviewer', ['{diff}'], [], 120000, '# Code reviewer profile\n\nRead REVIEW.md from base.\n'),
      'agents/profiles/doc-reviewer.md': makeProfile('doc-reviewer', ['{file}'], [], 200000, '# Doc reviewer profile\n\nRead target file in full.\n'),
    }),
  );
  assert.equal(runSync(dir, { check: false }).ok, true);

  for (const [role, heading, text] of [
    ['code-reviewer', '## Code reviewer profile', 'Read REVIEW.md from base.'],
    ['doc-reviewer', '## Doc reviewer profile', 'Read target file in full.'],
  ] as const) {
    for (const prefix of ['.claude/agents', '.cursor/agents', '.agents/agents']) {
      const rel = `${prefix}/${role}.md`;
      const raw = readRel(dir, rel);
      const body = raw.slice(raw.indexOf('\n---\n') + 5);
      assert.ok(body.includes(heading) && body.includes(text), `${rel} embeds demoted profile body`);
      assert.equal((body.match(/^# /gm) ?? []).length, 1, `${rel} keeps a single H1 after demotion`);
    }
  }
  for (const rel of ['.claude/agents/code-reviewer.md', '.cursor/agents/doc-reviewer.md', '.agents/agents/code-reviewer.md']) {
    const original = readRel(dir, rel);
    fs.writeFileSync(path.join(dir, rel), original.slice(0, original.indexOf('## ')), 'utf8');
    assertFail(runSync(dir, { check: true }), `omitted profile body in ${rel}`, ['REQ-HRN-283', rel, 'npm run agents:sync']);
    fs.writeFileSync(path.join(dir, rel), original, 'utf8');
  }
});

test('REQ-HRN-082 validates agents/gate-modes.json via validateGateModes in sync and --check when present', (t) => {
  const cleanGitEnv = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
  const git = (cwd: string, args: string[]): string => {
    const r = spawnSync('git', ['-C', cwd, ...args], { env: cleanGitEnv, encoding: 'utf8' });
    assert.equal(r.status, 0, `git ${args.join(' ')} failed: ${r.stderr}`);
    return (r.stdout ?? '').trim();
  };
  const makeGitFixture = (gateModesContent: string): { dir: string; mainSha: string; sideSha: string } => {
    const dir = createFixtureRepo(t, baseTree());
    git(dir, ['init', '-b', 'main']);
    git(dir, ['config', 'user.name', 'Fixture User']);
    git(dir, ['config', 'user.email', 'fixture@example.com']);
    git(dir, ['add', '.']);
    git(dir, ['commit', '-m', 'chore: initial fixture']);
    const mainSha = git(dir, ['rev-parse', 'HEAD']);
    git(dir, ['checkout', '-b', 'side']);
    fs.writeFileSync(path.join(dir, 'side.txt'), 'side branch commit\n', 'utf8');
    git(dir, ['add', 'side.txt']);
    git(dir, ['commit', '-m', 'chore: non-ancestor commit']);
    const sideSha = git(dir, ['rev-parse', 'HEAD']);
    git(dir, ['checkout', 'main']);
    fs.writeFileSync(path.join(dir, 'agents/gate-modes.json'), gateModesContent.replaceAll('__MAIN__', mainSha).replaceAll('__SIDE__', sideSha), 'utf8');
    return { dir, mainSha, sideSha };
  };

  const validJson = JSON.stringify(
    {
      'test-first': 'observe',
      mutation: 'observe',
      decisions: {
        'test-first': { since: '__MAIN__', 'decide-after': { 'feature-prs': 10 } },
        mutation: { since: '__MAIN__', 'decide-after': { 'nightly-runs': 14 } },
      },
    },
    null,
    2,
  );
  const valid = makeGitFixture(validJson);
  assert.equal(runSync(valid.dir, { check: false }).ok, true, 'valid agents/gate-modes.json passes sync');
  assert.equal(runSync(valid.dir, { check: true }).ok, true, 'valid agents/gate-modes.json passes --check');

  const invalidCases: readonly [string, string, readonly string[]][] = [
    [
      'missing decisions.test-first',
      JSON.stringify({
        'test-first': 'observe',
        mutation: 'enforce',
        decisions: {},
      }),
      ['REQ-HRN-262', 'test-first'],
    ],
    [
      'non-ancestor since',
      JSON.stringify({
        'test-first': 'enforce',
        mutation: 'observe',
        decisions: { mutation: { since: '__SIDE__', 'decide-after': { 'nightly-runs': 14 } } },
      }),
      ['REQ-HRN-262', 'mutation'],
    ],
    [
      'invalid trigger',
      JSON.stringify({
        'test-first': 'observe',
        mutation: 'enforce',
        decisions: { 'test-first': { since: '__MAIN__', 'decide-after': { 'weekly-runs': 5 } } },
      }),
      ['REQ-HRN-262', 'test-first'],
    ],
    [
      'non-positive count',
      JSON.stringify({
        'test-first': 'enforce',
        mutation: 'observe',
        decisions: { mutation: { since: '__MAIN__', 'decide-after': { 'nightly-runs': 0 } } },
      }),
      ['REQ-HRN-262', 'mutation'],
    ],
    ['invalid JSON', '{ invalid json', ['REQ-HRN-262', 'agents/gate-modes.json']],
  ];

  for (const [label, content, needles] of invalidCases) {
    const { dir } = makeGitFixture(content);
    assertFail(runSync(dir, { check: false }), `sync ${label}`, needles);
    assertFail(runSync(dir, { check: true }), `--check ${label}`, needles);
  }
});

test('REQ-HRN-082 allows historical since SHA beyond shallow clone boundary while still validating gate-modes schema', (t) => {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
  const git = (cwd: string, args: string[]) => {
    const r = spawnSync('git', ['-C', cwd, '-c', 'core.autocrlf=false', ...args], { env, encoding: 'utf8' });
    assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
    return (r.stdout ?? '').trim();
  };
  const src = createFixtureRepo(t, baseTree());
  git(src, ['init', '-b', 'main']);
  git(src, ['add', '.']);
  git(src, ['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.com', 'commit', '-q', '-m', 'c1']);
  const c1 = git(src, ['rev-parse', 'HEAD']);
  const validGate = JSON.stringify({
    'test-first': 'observe',
    mutation: 'enforce',
    decisions: { 'test-first': { since: c1, 'decide-after': { 'feature-prs': 10 } } },
  });
  fs.writeFileSync(path.join(src, 'agents/gate-modes.json'), validGate, 'utf8');
  assert.equal(runSync(src, { check: false }).ok, true);
  git(src, ['add', '.']);
  git(src, ['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.com', 'commit', '-q', '-m', 'c2']);
  const shallow = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-shallow-sync-'));
  t.after(() => fs.rmSync(shallow, { recursive: true, force: true, maxRetries: 5 }));
  const cl = spawnSync('git', ['clone', '-c', 'core.autocrlf=false', '--depth', '1', pathToFileURL(src).href, shallow], { env, encoding: 'utf8' });
  assert.equal(cl.status, 0, cl.stderr);
  assert.equal(git(shallow, ['rev-parse', '--is-shallow-repository']), 'true');
  const shallowCheck = runSync(shallow, { check: true });
  assert.equal(shallowCheck.ok, true, shallowCheck.errors.join('\n'));
  fs.writeFileSync(
    path.join(shallow, 'agents/gate-modes.json'),
    JSON.stringify({ 'test-first': 'observe', mutation: 'enforce', decisions: { 'test-first': { since: c1, 'decide-after': { 'bad-trigger': 1 } } } }),
    'utf8',
  );
  assertFail(runSync(shallow, { check: true }), 'shallow bad trigger', ['REQ-HRN-262', 'test-first']);
});

// D2f16-048: generated docs/engineering/research-summary.md with an 8,000-character soft cap

test('REQ-HRN-006 REQ-HRN-066 generates docs/engineering/research-summary.md from docs/research/README.md with its 8000-char soft cap, --check drift detection, and .gitattributes coverage (D2f16-048)', (t) => {
  const researchReadme = `# Research notes

Use this index to find each mission's dated findings.

## Index

| Note | Mission | Date | What it is | Verification | Corrections in the text | Cited by |
| ---- | ------- | ---- | ---------- | ------------ | ----------------------- | -------- |
| [7141-1](7141-1-cc-format-claude-code-format.md) | 7141-1-cc-format | 2026-12-08 | Claude Code JSONL transcripts: record types, field paths, provenance fields | 7141-6-verify-1: 17 / 4 / 7 | none | [RFC-0002][rfc2], [RFC-0003][rfc3] |
| [2882-8](2882-8-codex-capabilities.md) | 2882-8-capability-research | 2026-12-15 | Codex CLI discovery, compaction and delegation with a synthetic provider | 2882-11 reproduced 9 rows | None | [RFC-0023][rfc23] |

## Review credits

| Notes | Evidence review | Document review |
| --- | --- | --- |
| Original 7141 studies | 7141-6 | 7141-16 |

[rfc2]: ../../rfcs/0002-data-model-provenance-dedup.md
[rfc3]: ../../rfcs/0003-ingest-adapters.md
[rfc23]: ../../rfcs/0023-harness-codex.md
`;

  const dir = createFixtureRepo(t, baseTree({ 'docs/research/README.md': researchReadme }));
  const r = runSync(dir, { check: false });
  assert.equal(r.ok, true, `expected sync to succeed; errors: ${r.errors.join('\n')}`);

  const summaryPath = path.join(dir, 'docs/engineering/research-summary.md');
  assert.equal(fs.existsSync(summaryPath), true, 'generates docs/engineering/research-summary.md');
  const summary = readRel(dir, 'docs/engineering/research-summary.md');

  assert.ok(summary.includes('<!-- Generated from'), 'includes generated-file comment header');
  assert.match(summary, /^# Research summary$/m, 'includes # Research summary heading');
  assert.match(summary, /\.\.\/research\/README\.md|docs\/research\/README\.md/, 'points to docs/research/README.md');
  assert.ok(summary.includes('../research/7141-1-cc-format-claude-code-format.md'), 'links 7141-1 relative to docs/engineering/');
  assert.ok(summary.includes('../research/2882-8-codex-capabilities.md'), 'links 2882-8 relative to docs/engineering/');
  assert.ok(summary.includes('7141-1') && summary.includes('2026-12-08'), 'preserves 7141-1 ID and date');
  assert.ok(summary.includes('2882-8') && summary.includes('2026-12-15'), 'preserves 2882-8 ID and date');
  assert.ok(summary.includes('Claude Code JSONL') && summary.includes('RFC-0002'), 'preserves 7141-1 finding and citation');
  assert.ok(summary.includes('Codex CLI') && summary.includes('RFC-0023'), 'preserves 2882-8 finding and citation');
  assert.ok(!summary.includes('Original 7141 studies'), 'ignores non-Index tables such as Review credits');
  assert.ok(summary.length <= 8000, `expected research-summary.md <= 8000 chars; got ${summary.length}`);

  // --check passes when synced, fails when drifted or missing
  assert.equal(runSync(dir, { check: true }).ok, true, '--check passes right after sync');

  fs.writeFileSync(summaryPath, '# Stale research summary\n', 'utf8');
  assertFail(runSync(dir, { check: true }), 'drifted research-summary.md', ['docs/engineering/research-summary.md']);

  fs.rmSync(summaryPath);
  assertFail(runSync(dir, { check: true }), 'missing research-summary.md', ['docs/engineering/research-summary.md']);

  // REQ-HRN-066: .gitattributes must mark docs/engineering/research-summary.md as linguist-generated=true
  const baseAttrs =
    '* text=auto eol=lf\n.agents/** linguist-generated=true\n.claude/agents/** linguist-generated=true\n.cursor/agents/** linguist-generated=true\n.grok/agents/** linguist-generated=true\n.opencode/agents/** linguist-generated=true\n.cursor/rules/** linguist-generated=true\n';
  failTree(t, baseTree({ 'docs/research/README.md': researchReadme, '.gitattributes': baseAttrs }), 'unmarked research-summary.md in .gitattributes', [
    'REQ-HRN-066',
    'docs/engineering/research-summary.md',
  ]);
  const markedAttrs = `${baseAttrs}docs/engineering/research-summary.md linguist-generated=true\n`;
  assert.equal(
    syncTree(t, baseTree({ 'docs/research/README.md': researchReadme, '.gitattributes': markedAttrs })).ok,
    true,
    '.gitattributes marking docs/engineering/research-summary.md passes',
  );

  // REQ-HRN-296 (D2f16-048) + D40ff-008: a summary over 8,000 chars passes with one warning naming the file and directing shortening
  const overflowRows = Array.from(
    { length: 160 },
    (_, i) =>
      `| [9999-${i + 1}](9999-${i + 1}-overflow-research-note.md) | 9999-${i + 1} | 2026-12-21 | Overflow note ${i + 1} documenting findings for cap enforcement | verified | none | [RFC-0005][rfc5] |`,
  ).join('\n');
  const overflowReadme = `# Research notes\n\n## Index\n\n| Note | Mission | Date | What it is | Verification | Corrections in the text | Cited by |\n| ---- | ------- | ---- | ---------- | ------------ | ----------------------- | -------- |\n${overflowRows}\n\n[rfc5]: ../../rfcs/0005-agent-harness.md\n`;
  assertWarn(syncTree(t, baseTree({ 'docs/research/README.md': overflowReadme })), 'research-summary.md > 8000 chars', [
    'docs/engineering/research-summary.md',
    /8,?000/,
    /trim|shorten|compact|reduce/i,
  ]);
});

test('REQ-HRN-006 generates docs/engineering/research-summary.md covering every indexed note in the real docs/research/README.md and warns only over its 8000-char soft cap (D2f16-048)', (t) => {
  const realReadme = fs.readFileSync(path.join(REPO_ROOT, 'docs/research/README.md'), 'utf8');
  const lines = realReadme.replace(/\r\n/g, '\n').split('\n');
  const indexStart = lines.indexOf('## Index');
  assert.ok(indexStart !== -1, 'real docs/research/README.md has a ## Index section');
  const indexedTargets: string[] = [];
  for (let i = indexStart + 1; i < lines.length; i += 1) {
    if (/^##\s/.test(lines[i])) break;
    const m = /^\|\s*\[([^\]]+)\]\(([^)\s]+)\)\s*\|/.exec(lines[i]);
    if (m !== null) indexedTargets.push(m[2]);
  }
  assert.ok(indexedTargets.length > 0, 'real docs/research/README.md ## Index lists notes');

  const dir = createFixtureRepo(t, baseTree({ 'docs/research/README.md': realReadme }));
  const r = runSync(dir, { check: false });
  assert.equal(r.ok, true, `expected sync on real docs/research/README.md to succeed; errors: ${r.errors.join('\n')}`);

  const summaryPath = path.join(dir, 'docs/engineering/research-summary.md');
  assert.equal(fs.existsSync(summaryPath), true, 'generates docs/engineering/research-summary.md for real index');
  const summary = readRel(dir, 'docs/engineering/research-summary.md');
  // REQ-HRN-296: 8,000 characters is a soft cap; a longer summary still syncs and prints one warning line.
  const overCap = r.warnings.filter((w) => w.includes('docs/engineering/research-summary.md'));
  assert.equal(overCap.length, summary.length > 8000 ? 1 : 0, `a ${summary.length}-char summary warns exactly when it is over the 8,000-char soft cap`);
  assert.ok(summary.length <= 8000 || overCap[0].includes('docs/research/README-history.md'), 'an over-cap warning directs older rows to README-history.md');
  for (const target of indexedTargets) {
    assert.ok(summary.includes(`../research/${target}`), `expected research-summary.md to link ../research/${target}`);
  }
});

// REQ-HRN-186: canonical rfc-reviewer skill, profile, prompt and four-harness read-only native subagent sync (D8326-016)

test('REQ-HRN-186 generates write-enabled native rfc-reviewer subagents across Claude, Cursor, Antigravity (with invoke_subagent) and Codex plus synced skills', (t) => {
  const rfcReviewerPrompt = `---
name: rfc-reviewer
description: Independent, read-only adversarial RFC review orchestrator.
---

# RFC reviewer

Orchestrate Pass 0 pre-gate and Passes 1 to 4 in parallel without editing repository files.

Write only review records (\`REQ-HRN-187\`); leave \`git add\`, \`commit\` and \`push\` to the calling session or mission.
`;
  const rfcReviewerProfile = `---
profile: rfc-reviewer
description: RFC reviewer context profile.
read-full:
  - "{file}"
search: []
budget: 300000
---

## Context profile: rfc-reviewer

Read the target RFC and governing decisions in full.
`;
  const rfcReviewerSkill = `---
name: rfc-reviewer
target-version: v0.0
description: Run independent multi-pass adversarial RFC review.
---

# RFC reviewer skill

Follow RFC-0000 REQ-GOV-021 to REQ-GOV-025.
`;
  const codexConfig = fs.readFileSync(path.join(REPO_ROOT, 'agents/codex.json'), 'utf8');

  const dir = createFixtureRepo(
    t,
    baseTree({
      'agents/prompts/rfc-reviewer.md': rfcReviewerPrompt,
      'agents/profiles/rfc-reviewer.md': rfcReviewerProfile,
      'agents/skills/rfc-reviewer/SKILL.md': rfcReviewerSkill,
      'agents/codex.json': codexConfig,
    }),
  );

  const r = runSync(dir, { check: false });
  assert.equal(r.ok, true, `expected sync to succeed; errors: ${r.errors.join('\n')}`);

  // Claude Code: file-write permission granted (no disallowedTools, REQ-HRN-187)
  const claudePath = path.join(dir, '.claude/agents/rfc-reviewer.md');
  assert.equal(fs.existsSync(claudePath), true, 'generates .claude/agents/rfc-reviewer.md');
  const claude = readRel(dir, '.claude/agents/rfc-reviewer.md');
  assert.match(claude, /^---\nname: rfc-reviewer\ndescription: .+\nmodel: fable\n---\n/);
  assert.ok(claude.includes('Orchestrate Pass 0 pre-gate'), 'Claude rfc-reviewer keeps prompt body');
  assert.ok(claude.includes('## Context profile: rfc-reviewer'), 'Claude rfc-reviewer appends profile body');
  assert.ok(!claude.includes('budget: 300000'), 'Claude rfc-reviewer strips profile YAML frontmatter');

  // Cursor: readonly: false (REQ-HRN-187)
  const cursorPath = path.join(dir, '.cursor/agents/rfc-reviewer.md');
  assert.equal(fs.existsSync(cursorPath), true, 'generates .cursor/agents/rfc-reviewer.md');
  const cursor = readRel(dir, '.cursor/agents/rfc-reviewer.md');
  assert.match(cursor, /^---\nname: rfc-reviewer\ndescription: .+\nreadonly: false\n---\n/);
  assert.ok(cursor.includes('Orchestrate Pass 0 pre-gate'), 'Cursor rfc-reviewer keeps prompt body');
  assert.ok(cursor.includes('## Context profile: rfc-reviewer'), 'Cursor rfc-reviewer appends profile body');

  // Antigravity: write tools plus invoke_subagent for pass orchestration (REQ-HRN-187)
  const agyPath = path.join(dir, '.agents/agents/rfc-reviewer.md');
  assert.equal(fs.existsSync(agyPath), true, 'generates .agents/agents/rfc-reviewer.md');
  const agy = readRel(dir, '.agents/agents/rfc-reviewer.md');
  const agyToolsMatch = /^---\nname: rfc-reviewer\ndescription: .+\nmodel: inherit\ntools: \[([^\]]+)\]\n---\n/.exec(agy);
  assert.ok(agyToolsMatch !== null, `Antigravity rfc-reviewer has expected frontmatter; got:\n${agy.slice(0, 300)}`);
  const agyTools = agyToolsMatch[1].split(',').map((s) => s.trim());
  assert.ok(agyTools.includes('read_file'), 'Antigravity rfc-reviewer includes read_file');
  assert.ok(agyTools.includes('run_command'), 'Antigravity rfc-reviewer includes run_command');
  assert.ok(agyTools.includes('send_message'), 'Antigravity rfc-reviewer includes send_message');
  assert.ok(agyTools.includes('invoke_subagent'), 'Antigravity rfc-reviewer includes invoke_subagent');
  assert.equal(agyTools.includes('edit_file'), true, 'Antigravity rfc-reviewer includes edit_file (REQ-HRN-187)');
  assert.equal(agyTools.includes('write_file'), true, 'Antigravity rfc-reviewer includes write_file (REQ-HRN-187)');
  assert.ok(agy.includes('Orchestrate Pass 0 pre-gate'), 'Antigravity rfc-reviewer keeps prompt body');
  assert.ok(agy.includes('## Context profile: rfc-reviewer'), 'Antigravity rfc-reviewer appends profile body');

  // Codex: .codex/agents/rfc-reviewer.toml
  const codexPath = path.join(dir, '.codex/agents/rfc-reviewer.toml');
  assert.equal(fs.existsSync(codexPath), true, 'generates .codex/agents/rfc-reviewer.toml');
  const codex = readRel(dir, '.codex/agents/rfc-reviewer.toml');
  assert.ok(codex.includes('name = "rfc-reviewer"'), 'Codex rfc-reviewer sets name');
  assert.ok(codex.includes('developer_instructions = '), 'Codex rfc-reviewer sets developer_instructions');
  assert.ok(codex.includes('Orchestrate Pass 0 pre-gate'), 'Codex rfc-reviewer keeps prompt body');
  assert.ok(codex.includes('## Context profile: rfc-reviewer'), 'Codex rfc-reviewer appends profile body');

  // Synced skill copies
  assert.equal(readRel(dir, '.agents/skills/rfc-reviewer/SKILL.md'), rfcReviewerSkill);
  assert.equal(readRel(dir, '.claude/skills/rfc-reviewer/SKILL.md'), rfcReviewerSkill);

  // --check passes cleanly and fails on drift with remediation text
  assert.equal(runSync(dir, { check: true }).ok, true, '--check passes after sync');
  fs.writeFileSync(claudePath, '# drifted\n', 'utf8');
  const drifted = runSync(dir, { check: true });
  assert.equal(drifted.ok, false, '--check fails on drifted .claude/agents/rfc-reviewer.md');
  const driftedMsg = drifted.errors.join('\n');
  assert.ok(driftedMsg.includes('.claude/agents/rfc-reviewer.md'), `names drifted rfc-reviewer path; got:\n${driftedMsg}`);
  assert.match(driftedMsg, /npm run agents:sync/, `drifted error directs running npm run agents:sync; got:\n${driftedMsg}`);

  // REQ-HRN-071 / REQ-HRN-186: removing each canonical rfc-reviewer source in fullModeTree fails naming the path and directing restoration + npm run agents:sync
  const makeFullSkill = (name: string): string => `---\nname: ${name}\ntarget-version: v0.0\ndescription: Skill ${name}.\n---\n\n# ${name}\n`;
  const canonicalSources: readonly { path: string; removePath: string }[] = [
    { path: 'agents/prompts/rfc-reviewer.md', removePath: 'agents/prompts/rfc-reviewer.md' },
    { path: 'agents/profiles/rfc-reviewer.md', removePath: 'agents/profiles/rfc-reviewer.md' },
    { path: 'agents/skills/rfc-reviewer/SKILL.md', removePath: 'agents/skills/rfc-reviewer' },
  ];
  for (const source of canonicalSources) {
    const fullDir = createFixtureRepo(
      t,
      fullProfilesTree({
        'agents/skills/verify/SKILL.md': makeFullSkill('verify'),
        'agents/skills/tdd/SKILL.md': makeFullSkill('tdd'),
        'agents/skills/rfc-reviewer/SKILL.md': makeFullSkill('rfc-reviewer'),
      }),
    );
    const fullGen = runSync(fullDir, { check: false });
    assert.equal(fullGen.ok, true, `full-mode sync succeeds before removing ${source.path}; errors: ${fullGen.errors.join('\n')}`);
    assert.equal(runSync(fullDir, { check: true }).ok, true, `full-mode --check passes before removing ${source.path}`);

    fs.rmSync(path.join(fullDir, source.removePath), { recursive: true, force: true });
    const missing = runSync(fullDir, { check: true });
    assert.equal(missing.ok, false, `--check must fail when ${source.path} is removed`);
    const missingMsg = missing.errors.join('\n');
    assert.ok(missingMsg.includes(source.path), `missing-source error names ${source.path}; got:\n${missingMsg}`);
    assert.match(missingMsg, /restore|create|add/i, `missing-source error directs restoration for ${source.path}; got:\n${missingMsg}`);
    assert.match(missingMsg, /npm run agents:sync/, `missing-source error directs running npm run agents:sync for ${source.path}; got:\n${missingMsg}`);
  }
});

test('REQ-SEC-164 REQ-HRN-286 generated .agents/hooks.json viewsesh-credential-guard PreToolUse matcher covers write_file and edit_file alongside read_file, run_command, and MCP tools', (t) => {
  const dir = createFixtureRepo(t, baseTree());
  const r = runSync(dir, { check: false });
  assert.equal(r.ok, true, `expected sync to succeed; errors: ${r.errors.join('\n')}`);

  const parsed = JSON.parse(readRel(dir, '.agents/hooks.json')) as {
    'viewsesh-credential-guard': {
      PreToolUse: Array<{ matcher: string; hooks: Array<{ type: string; command: string; timeout: number }> }>;
    };
  };
  const entries = parsed['viewsesh-credential-guard'].PreToolUse;
  assert.equal(entries.length, 1, 'expected one PreToolUse entry for viewsesh-credential-guard');
  const matcher = entries[0].matcher;
  const matcherRe = new RegExp(`^(?:${matcher})$`);
  for (const toolName of ['read_file', 'write_file', 'edit_file', 'run_command', 'call_mcp_tool', 'mcp_fs_read_file']) {
    assert.equal(matcherRe.test(toolName), true, `viewsesh-credential-guard matcher "${matcher}" must match ${toolName}`);
  }
  assert.equal(entries[0].hooks[0]?.command, 'node ../tools/agent-hooks/src/credential-guard.ts --via agy');
});

test('REQ-HRN-069 REQ-HRN-048 REQ-GOV-070 reads docs/engineering/rfc-index.json for Accepted RFC coverage, leaves rfc-summary.md untouched for governance:sync, and rejects superseded REQ-* citations in area rules', (t) => {
  const yamlRfc0000 = [
    '---',
    'rfc: "0000"',
    'status: Accepted',
    'accepted_date: "2026-12-08"',
    'accepted_by: D7141-010',
    'created: "2026-12-08"',
    'version: "1.0"',
    'target:',
    '  - v0.0',
    'description: "RFC-lite process specification for synthetic agent-sync decoupling test."',
    'authors:',
    '  - "fixture author"',
    'requires: []',
    'supersedes: []',
    'superseded_by: []',
    '---',
    '',
    '# RFC-0000: RFC-lite process',
    '',
    'Versions:',
    '',
    '- v1.0 (2026-12-08) initial fixture.',
    '',
    '## Summary',
    '',
    'Short RFC process summary.',
    '',
  ].join('\n');

  const yamlRfc0001 = [
    '---',
    'rfc: "0001"',
    'status: Accepted',
    'accepted_date: "2026-12-10"',
    'accepted_by: D7141-010',
    'created: "2026-12-08"',
    'version: "1.0"',
    'target:',
    '  - v0.1',
    'description: "Architecture specification for synthetic agent-sync decoupling test."',
    'authors:',
    '  - "fixture author"',
    'requires:',
    '  - "0000"',
    'supersedes: []',
    'superseded_by: []',
    '---',
    '',
    '# RFC-0001: Architecture',
    '',
    'Versions:',
    '',
    '- v1.0 (2026-12-10) initial fixture.',
    '',
    '## Summary',
    '',
    'Core architecture summary.',
    '',
    '## Requirements',
    '',
    '| ID | Requirement (EARS) | Target |',
    '| --- | --- | --- |',
    '| REQ-HRN-001 | Root guide (`D7141-010`). [example] | v0.0 |',
    '| REQ-ING-001 | Parse valid (`D7141-010`). [example] | v0.1 |',
    '| REQ-ING-002 | Reject bad (`D7141-010`). [example] | v0.1 |',
    '| REQ-ING-003 | Superseded by REQ-ING-001 (`D7141-010`). [example] | v0.1 |',
    '| REQ-ING-004 | Active ingest check (`D7141-010`). [example] | v0.1 |',
    '| REQ-ING-006 | Active ingest check after gap (`D7141-010`). [example] | v0.1 |',
    '',
  ].join('\n');

  const yamlRfc0002 = [
    '---',
    'rfc: "0002"',
    'status: Accepted',
    'accepted_date: "2026-12-10"',
    'accepted_by: D7141-010',
    'created: "2026-12-08"',
    'version: "1.0"',
    'target:',
    '  - v0.1',
    'description: "Uncovered Accepted RFC specification for synthetic agent-sync coverage check."',
    'authors:',
    '  - "fixture author"',
    'requires:',
    '  - "0000"',
    'supersedes: []',
    'superseded_by: []',
    '---',
    '',
    '# RFC-0002: Extra',
    '',
    'Versions:',
    '',
    '- v1.0 (2026-12-10) initial fixture.',
    '',
    '## Summary',
    '',
    'Uncovered Accepted YAML RFC.',
    '',
  ].join('\n');

  const preExistingFiveColSummary = [
    '<!-- Generated from rfcs/ by npm run governance:sync (RFC-0040 REQ-GOV-071);',
    '     edit the source and run npm run governance:sync. -->',
    '',
    '# RFC summary',
    '',
    'Query full sections with `npm run --silent rfc -- <N> --toc|--section|--req|--full`',
    'or machine index `docs/engineering/rfc-index.json`.',
    '',
    '| RFC | Status | Ver | Requirements | Description |',
    '| --- | --- | --- | --- | --- |',
    '| [0000](../../rfcs/0000-rfc-process.md) | Accepted | v1.0 | — | **RFC-lite process** — RFC-lite process specification for synthetic agent-sync decoupling test. |',
    '| [0001](../../rfcs/0001-architecture.md) | Accepted | v1.0 | HRN-001, ING-001..002, 004, 006 | **Architecture** — Architecture specification for synthetic agent-sync decoupling test. |',
    '',
  ].join('\n');

  const makeIndexJson = (includeExtra: boolean): string => {
    const rfcs: Record<string, unknown>[] = [
      {
        accepted_by: 'D7141-010',
        accepted_date: '2026-12-08',
        authors: ['fixture author'],
        chars: yamlRfc0000.length,
        created: '2026-12-08',
        decisions: [],
        description: 'RFC-lite process specification for synthetic agent-sync decoupling test.',
        file: 'rfcs/0000-rfc-process.md',
        in_links: [],
        open_questions: 0,
        out_links: [],
        required_by: includeExtra ? ['0001', '0002'] : ['0001'],
        requirements_by_domain: {},
        requires: [],
        rfc: '0000',
        status: 'Accepted',
        superseded_by: [],
        supersedes: [],
        supplements: [],
        target: ['v0.0'],
        title: 'RFC-lite process',
        version: '1.0',
      },
      {
        accepted_by: 'D7141-010',
        accepted_date: '2026-12-10',
        authors: ['fixture author'],
        chars: yamlRfc0001.length,
        created: '2026-12-08',
        decisions: ['D7141-010'],
        description: 'Architecture specification for synthetic agent-sync decoupling test.',
        file: 'rfcs/0001-architecture.md',
        in_links: [],
        open_questions: 0,
        out_links: [],
        required_by: [],
        requirements_by_domain: {
          HRN: { active: 1, active_ranges: ['001'], superseded: 0, superseded_ids: [] },
          ING: { active: 4, active_ranges: ['001..002', '004', '006'], superseded: 1, superseded_ids: ['REQ-ING-003'] },
        },
        requires: ['0000'],
        rfc: '0001',
        status: 'Accepted',
        superseded_by: [],
        supersedes: [],
        supplements: [],
        target: ['v0.1'],
        title: 'Architecture',
        version: '1.0',
      },
    ];
    if (includeExtra) {
      rfcs.push({
        accepted_by: 'D7141-010',
        accepted_date: '2026-12-10',
        authors: ['fixture author'],
        chars: yamlRfc0002.length,
        created: '2026-12-08',
        decisions: [],
        description: 'Uncovered Accepted RFC specification for synthetic agent-sync coverage check.',
        file: 'rfcs/0002-extra.md',
        in_links: [],
        open_questions: 0,
        out_links: [],
        required_by: [],
        requirements_by_domain: {},
        requires: ['0000'],
        rfc: '0002',
        status: 'Accepted',
        superseded_by: [],
        supersedes: [],
        supplements: [],
        target: ['v0.1'],
        title: 'Extra',
        version: '1.0',
      });
    }
    return `${JSON.stringify({ rfcs, schemaVersion: 1 }, null, 2)}\n`;
  };

  const yamlBase = (overrides: Tree = {}): Tree =>
    fullModeTree({
      'rfcs/README.md': FIXTURE_RFC_INDEX,
      'rfcs/0000-rfc-process.md': yamlRfc0000,
      'rfcs/0001-architecture.md': yamlRfc0001,
      'docs/engineering/rfc-index.json': makeIndexJson(false),
      'docs/engineering/rfc-summary.md': preExistingFiveColSummary,
      ...overrides,
    });

  // 1. Clean YAML repo with rfc-index.json succeeds and leaves governance:sync's 5-column rfc-summary.md untouched
  const cleanDir = createFixtureRepo(t, yamlBase());
  const cleanSync = runSync(cleanDir, { check: false });
  assert.equal(cleanSync.ok, true, `YAML RFC repo with rfc-index.json must pass sync; errors:\n${cleanSync.errors.join('\n')}`);
  assert.equal(cleanSync.written.includes('docs/engineering/rfc-summary.md'), false, 'agents:sync must not write docs/engineering/rfc-summary.md');
  assert.equal(readRel(cleanDir, 'docs/engineering/rfc-summary.md'), preExistingFiveColSummary, 'pre-existing 5-column rfc-summary.md must stay untouched');
  assert.equal(runSync(cleanDir, { check: true }).ok, true, '--check must pass on clean YAML RFC repo');

  // 2. Clean active range with nonexistent interior gap only (004..006 where 005 does not exist) still passes
  const gapRule = makeAreaRule('ingest', {
    paths: ['packages/core/src/adapters/**'],
    body: '# Ingest\n\nFollow `REQ-ING-001` to `002` and `REQ-ING-004` to `006`.\n',
    invariants: [{ id: 'INV-INGEST', rule: 'Hold ingest.', check: 'REQ-ING-001' }],
  });
  assert.equal(syncTree(t, yamlBase({ 'agents/rules/ingest.md': gapRule })).ok, true, 'valid active range with nonexistent gap must pass');

  // 3. Uncovered Accepted YAML RFC (no - Status: bullet) listed in rfc-index.json fails REQ-HRN-069
  const orphanTree = yamlBase({
    'rfcs/0002-extra.md': yamlRfc0002,
    'docs/engineering/rfc-index.json': makeIndexJson(true),
  });
  failTree(t, orphanTree, 'uncovered Accepted YAML RFC via rfc-index.json', ['REQ-HRN-069', 'rfcs/0002-extra.md']);

  // 4. Area rule citing a superseded REQ-* (in body, invariant check, or interior range) fails REQ-HRN-048 naming that ID
  const directBodyRule = makeAreaRule('ingest', {
    paths: ['packages/core/src/adapters/**'],
    body: '# Ingest\n\nFollow `REQ-ING-003`.\n',
    invariants: [{ id: 'INV-INGEST', rule: 'Hold ingest.', check: 'REQ-ING-001' }],
  });
  failTree(t, yamlBase({ 'agents/rules/ingest.md': directBodyRule }), 'superseded REQ in body', ['REQ-HRN-048', 'agents/rules/ingest.md', 'REQ-ING-003']);

  const directInvRule = makeAreaRule('ingest', {
    paths: ['packages/core/src/adapters/**'],
    invariants: [{ id: 'INV-INGEST', rule: 'Hold ingest.', check: 'REQ-ING-003' }],
  });
  failTree(t, yamlBase({ 'agents/rules/ingest.md': directInvRule }), 'superseded REQ in invariant check', [
    'REQ-HRN-048',
    'agents/rules/ingest.md',
    'REQ-ING-003',
  ]);

  const interiorRangeRule = makeAreaRule('ingest', {
    paths: ['packages/core/src/adapters/**'],
    body: '# Ingest\n\nFollow `REQ-ING-001` to `REQ-ING-004`.\n',
    invariants: [{ id: 'INV-INGEST', rule: 'Hold ingest.', check: 'REQ-ING-001' }],
  });
  failTree(t, yamlBase({ 'agents/rules/ingest.md': interiorRangeRule }), 'superseded interior REQ in range', [
    'REQ-HRN-048',
    'agents/rules/ingest.md',
    'REQ-ING-003',
  ]);

  const hasDisallowedControlOrBidi = (text: string): boolean => {
    for (const line of text.split('\n')) {
      for (let i = 0; i < line.length; i += 1) {
        const c = line.charCodeAt(i);
        if (
          c <= 0x1f ||
          (c >= 0x7f && c <= 0x9f) ||
          c === 0x061c ||
          (c >= 0x200b && c <= 0x200f) ||
          (c >= 0x2028 && c <= 0x202e) ||
          (c >= 0x2060 && c <= 0x2069) ||
          c === 0xfeff
        ) {
          return true;
        }
      }
    }
    return false;
  };

  // 5. Requirement range with a superseded start or end endpoint fails REQ-HRN-048 with item, reason, remediation, and P11 sanitization.
  const endpointCases: readonly [string, string, string, string][] = [
    ['superseded start endpoint', '# Ingest\n\nFollow `REQ-ING-003` to `REQ-ING-004`.\n', 'REQ-ING-003', 'REQ-ING-004'],
    ['superseded end endpoint', '# Ingest\n\nFollow `REQ-ING-001` to `REQ-ING-003`.\n', 'REQ-ING-001', 'REQ-ING-003'],
  ];
  for (const [label, body, startId, endId] of endpointCases) {
    const endpointRule = makeAreaRule('ingest', {
      paths: ['packages/core/src/adapters/**'],
      body,
      invariants: [{ id: 'INV-INGEST', rule: 'Hold ingest.', check: 'REQ-ING-001' }],
    });
    const dir = createFixtureRepo(t, yamlBase({ 'agents/rules/ingest.md': endpointRule }));
    const res = runSync(dir, { check: false });
    assert.equal(res.ok, false, `${label}: expected runSync to fail on superseded range endpoint`);
    const combined = res.errors.join('\n');
    assert.ok(combined.includes('REQ-HRN-048'), `${label}: expected REQ-HRN-048 in:\n${combined}`);
    assert.ok(combined.includes('agents/rules/ingest.md'), `${label}: expected agents/rules/ingest.md in:\n${combined}`);
    assert.ok(combined.includes(startId) && combined.includes(endId), `${label}: expected range ${startId}..${endId} in:\n${combined}`);
    assert.match(combined, /cites superseded requirement REQ-ING-003/i, `${label}: expected superseded-endpoint reason in:\n${combined}`);
    assert.match(combined, /replace superseded endpoints with active successors/i, `${label}: expected replacement action in:\n${combined}`);
    assert.match(combined, /npm run agents:sync/, `${label}: expected rerun action in:\n${combined}`);
    assert.equal(combined.includes(dir), false, `${label}: P11 diagnostic must not leak absolute temp dir`);
    assert.equal(combined.includes(os.homedir()), false, `${label}: P11 diagnostic must not leak home dir`);
    assert.equal(hasDisallowedControlOrBidi(combined), false, `${label}: P11 diagnostic must contain zero disallowed code points`);
  }

  // 6. agents/hard-rules.json entry citing a superseded requirement fails REQ-HRN-048 with item, reason, remediation, and P11 sanitization.
  const supersededHardRules = [{ ...FIXTURE_HARD_RULES[0], check: 'REQ-ING-003' }, FIXTURE_HARD_RULES[1]];
  const hardRuleDir = createFixtureRepo(t, yamlBase({ 'agents/hard-rules.json': `${JSON.stringify(supersededHardRules, null, 2)}\n` }));
  const hardRuleRes = runSync(hardRuleDir, { check: false });
  assert.equal(hardRuleRes.ok, false, 'hard-rules.json citing superseded REQ-ING-003 must fail sync');
  const hardRuleMsg = hardRuleRes.errors.join('\n');
  assert.ok(hardRuleMsg.includes('REQ-HRN-048'), `hard-rules superseded: expected REQ-HRN-048 in:\n${hardRuleMsg}`);
  assert.ok(hardRuleMsg.includes('agents/hard-rules.json'), `hard-rules superseded: expected agents/hard-rules.json in:\n${hardRuleMsg}`);
  assert.match(hardRuleMsg, /superseded requirement REQ-ING-003/i, `hard-rules superseded: expected superseded reason in:\n${hardRuleMsg}`);
  assert.match(hardRuleMsg, /replace REQ-ING-003 with its active successor/i, `hard-rules superseded: expected replacement action in:\n${hardRuleMsg}`);
  assert.match(hardRuleMsg, /npm run agents:sync/, `hard-rules superseded: expected rerun action in:\n${hardRuleMsg}`);
  assert.equal(hardRuleMsg.includes(hardRuleDir), false, 'hard-rules superseded: P11 diagnostic must not leak absolute temp dir');
  assert.equal(hardRuleMsg.includes(os.homedir()), false, 'hard-rules superseded: P11 diagnostic must not leak home dir');
  assert.equal(hasDisallowedControlOrBidi(hardRuleMsg), false, 'hard-rules superseded: P11 diagnostic must contain zero disallowed code points');

  // 7. Rejected and Superseded RFC active_ranges route into supersededReq and fail REQ-HRN-048 when cited without failing REQ-HRN-069 when uncited.
  const retiredIdxObj = JSON.parse(makeIndexJson(false)) as { schemaVersion: number; rfcs: Record<string, unknown>[] };
  retiredIdxObj.rfcs.push(
    {
      rfc: '0003',
      file: 'rfcs/0003-rejected.md',
      status: 'Rejected',
      title: 'Rejected spec',
      version: '1.0',
      requirements_by_domain: {
        REJ: { active: 2, active_ranges: ['001..002'], superseded: 0, superseded_ids: [] },
      },
    },
    {
      rfc: '0004',
      file: 'rfcs/0004-superseded.md',
      status: 'Superseded',
      title: 'Superseded spec',
      version: '1.0',
      requirements_by_domain: {
        SUP: { active: 2, active_ranges: ['001..002'], superseded: 0, superseded_ids: [] },
      },
    },
  );
  const retiredIndexJson = `${JSON.stringify(retiredIdxObj, null, 2)}\n`;
  const retiredCleanDir = createFixtureRepo(t, yamlBase({ 'docs/engineering/rfc-index.json': retiredIndexJson }));
  const retiredCleanRes = runSync(retiredCleanDir, { check: false });
  assert.equal(
    retiredCleanRes.ok,
    true,
    `Rejected/Superseded RFCs in rfc-index.json must not fail REQ-HRN-069 when uncited; errors:\n${retiredCleanRes.errors.join('\n')}`,
  );

  const retiredCiteCases: readonly [string, Tree, string, string][] = [
    [
      'Rejected RFC active_ranges cited in area rule',
      yamlBase({
        'docs/engineering/rfc-index.json': retiredIndexJson,
        'agents/rules/ingest.md': makeAreaRule('ingest', {
          paths: ['packages/core/src/adapters/**'],
          body: '# Ingest\n\nFollow `REQ-REJ-001`.\n',
          invariants: [{ id: 'INV-INGEST', rule: 'Hold ingest.', check: 'REQ-ING-001' }],
        }),
      }),
      'agents/rules/ingest.md',
      'REQ-REJ-001',
    ],
    [
      'Superseded RFC active_ranges cited in area rule',
      yamlBase({
        'docs/engineering/rfc-index.json': retiredIndexJson,
        'agents/rules/ingest.md': makeAreaRule('ingest', {
          paths: ['packages/core/src/adapters/**'],
          body: '# Ingest\n\nFollow `REQ-SUP-002`.\n',
          invariants: [{ id: 'INV-INGEST', rule: 'Hold ingest.', check: 'REQ-ING-001' }],
        }),
      }),
      'agents/rules/ingest.md',
      'REQ-SUP-002',
    ],
    [
      'Rejected RFC active_ranges cited in hard-rules.json',
      yamlBase({
        'docs/engineering/rfc-index.json': retiredIndexJson,
        'agents/hard-rules.json': `${JSON.stringify([{ ...FIXTURE_HARD_RULES[0], check: 'REQ-REJ-002' }, FIXTURE_HARD_RULES[1]], null, 2)}\n`,
      }),
      'agents/hard-rules.json',
      'REQ-REJ-002',
    ],
  ];
  for (const [label, tree, expectedFile, expectedId] of retiredCiteCases) {
    const dir = createFixtureRepo(t, tree);
    const res = runSync(dir, { check: false });
    assert.equal(res.ok, false, `${label}: expected runSync to fail REQ-HRN-048`);
    const combined = res.errors.join('\n');
    assert.ok(combined.includes('REQ-HRN-048'), `${label}: expected REQ-HRN-048 in:\n${combined}`);
    assert.ok(combined.includes(expectedFile), `${label}: expected ${expectedFile} in:\n${combined}`);
    assert.match(combined, new RegExp(`superseded requirement ${expectedId}`, 'i'), `${label}: expected superseded reason for ${expectedId} in:\n${combined}`);
    assert.match(combined, new RegExp(`replace ${expectedId} with its active successor`, 'i'), `${label}: expected replacement action in:\n${combined}`);
    assert.match(combined, /npm run agents:sync/, `${label}: expected rerun action in:\n${combined}`);
    assert.equal(combined.includes(dir), false, `${label}: P11 diagnostic must not leak absolute temp dir`);
    assert.equal(combined.includes(os.homedir()), false, `${label}: P11 diagnostic must not leak home dir`);
    assert.equal(hasDisallowedControlOrBidi(combined), false, `${label}: P11 diagnostic must contain zero disallowed code points`);
  }
});

// ============================================================================
// REQ-GOV-079: Five-harness guidance cutover, active-decisions.md switch,
// RFC-4 -> REQ-GOV-077, P25 review rules, and the context-window bound
// ============================================================================

function parseYamlFrontmatterList(markdown: string, key: string): string[] {
  const normalized = markdown.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) return [];
  const endIdx = normalized.indexOf('\n---\n', 4);
  if (endIdx === -1) return [];
  const lines = normalized.slice(4, endIdx).split('\n');
  const items: string[] = [];
  for (let i = 0; i < lines.length; i += 1) {
    const m = new RegExp(`^${key}:\\s*(.*)$`).exec(lines[i]);
    if (m === null) continue;
    const inline = m[1].trim();
    if (inline === '[]') return [];
    if (inline.startsWith('[') && inline.endsWith(']')) {
      return inline
        .slice(1, -1)
        .split(',')
        .map((s) => s.trim().replace(/^["']|["']$/g, ''))
        .filter((s) => s !== '');
    }
    for (let j = i + 1; j < lines.length; j += 1) {
      const itemMatch = /^\s+-\s+(.+)$/.exec(lines[j]);
      if (itemMatch === null) break;
      items.push(itemMatch[1].trim().replace(/^["']|["']$/g, ''));
    }
    return items;
  }
  return items;
}

function collectFilesRecursive(rootDir: string, relDir: string): string[] {
  const absDir = path.join(rootDir, ...relDir.split('/'));
  if (!fs.existsSync(absDir)) return [];
  const out: string[] = [];
  const walk = (curAbs: string, curRel: string): void => {
    for (const entry of fs.readdirSync(curAbs, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
      if (entry.name === '.DS_Store' || entry.name.startsWith('._')) continue;
      const nextAbs = path.join(curAbs, entry.name);
      const nextRel = `${curRel}/${entry.name}`;
      if (entry.isDirectory()) walk(nextAbs, nextRel);
      else if (entry.isFile()) out.push(nextRel);
    }
  };
  walk(absDir, relDir);
  return out;
}

test('REQ-GOV-079 codexBindings and agents:sync --check require docs/engineering/active-decisions.md in agents/codex-reading.json and reject drift off active-decisions.md', (t) => {
  const activeDecisionsFixture = [
    '<!-- Generated from docs/decisions.md by npm run governance:sync (RFC-0040 REQ-GOV-074);',
    '     edit docs/decisions.md and run npm run governance:sync. -->',
    '',
    '# Active decisions',
    '',
    'Active decisions: 2 | Superseded decisions: 0 (full audit log lives in [docs/decisions.md](../decisions.md)).',
    '',
    '| ID | Date | By | Decision | Rationale |',
    '| --- | --- | --- | --- | --- |',
    '| D7141-010 | 2026-12-08 | commander | Synthetic only. | |',
    '',
  ].join('\n');

  const makeSkill = (name: string): string => `---\nname: ${name}\ntarget-version: v0.0\ndescription: Skill ${name}.\n---\n\n# ${name}\n`;
  const codexConfig = fs.readFileSync(path.join(REPO_ROOT, 'agents/codex.json'), 'utf8');

  const baseReadingItems = [
    { id: 'root-guide', kind: 'file', path: 'AGENTS.md', scope: 'full' },
    { id: 'principles', kind: 'file', path: 'docs/design-principles.md', scope: 'full' },
    { id: 'rfc-process', kind: 'file', path: 'rfcs/0000-rfc-process.md', scope: 'full' },
    { id: 'active-decisions', kind: 'file', path: 'docs/engineering/active-decisions.md', scope: 'full' },
    { id: 'practice', kind: 'file', path: 'docs/engineering/agentic-development.md', scope: 'full' },
    { id: 'features', kind: 'file', path: 'docs/features.json', scope: { keys: ['features'] } },
    { id: 'progress', kind: 'file', path: 'docs/progress.md', scope: { lines: [1, 60] } },
    { id: 'rule-build', kind: 'file', path: 'agents/rules/build.md', scope: 'full' },
    { id: 'rule-harness', kind: 'file', path: 'agents/rules/harness.md', scope: 'full' },
    { id: 'rule-provenance', kind: 'file', path: 'agents/rules/provenance.md', scope: 'full' },
    { id: 'rule-rfcs', kind: 'file', path: 'agents/rules/rfcs.md', scope: 'full' },
    { id: 'rule-tests', kind: 'file', path: 'agents/rules/tests.md', scope: 'full' },
    { id: 'skill-pr-ship', kind: 'file', path: 'agents/skills/pr-ship/SKILL.md', scope: 'full' },
    { id: 'skill-tdd', kind: 'file', path: 'agents/skills/tdd/SKILL.md', scope: 'full' },
    { id: 'skill-verify', kind: 'file', path: 'agents/skills/verify/SKILL.md', scope: 'full' },
  ];

  // Control 1: an over-budget read-full using active-decisions.md is a soft overflow within the context-window bound
  // (REQ-HRN-294): the run passes with one warning line naming the profile and its total.
  const overBudgetTree = fullProfilesTree({
    'docs/engineering/active-decisions.md': activeDecisionsFixture,
    'agents/profiles/session-commander.md': makeProfile(
      'session-commander',
      ['docs/engineering/active-decisions.md'],
      ['docs/decisions.md'],
      activeDecisionsFixture.length - 1,
    ),
  });
  assertWarn(syncTree(t, overBudgetTree), 'active-decisions over its soft budget', ['REQ-HRN-294', 'session-commander', String(activeDecisionsFixture.length)]);

  // Negative control 2 (already passing): synced .claude/rules/rfcs.md drifting off active-decisions.md fails CLI --check
  const ruleDriftDir = createFixtureRepo(
    t,
    fullProfilesTree({
      'docs/engineering/active-decisions.md': activeDecisionsFixture,
      'agents/rules/rfcs.md': makeAreaRule('rfcs', {
        paths: ['rfcs/**', 'docs/engineering/rfcs/**'],
        readFirst: ['rfcs/0001-architecture.md', 'docs/engineering/active-decisions.md'],
        body: '# RFC writing\n\nRead `docs/engineering/active-decisions.md` before editing.\n',
      }),
    }),
  );
  assert.equal(runSync(ruleDriftDir, { check: false }).ok, true, 'fixture sync with active-decisions.md rule passes');
  const syncedRfcsPath = path.join(ruleDriftDir, '.claude/rules/rfcs.md');
  fs.writeFileSync(syncedRfcsPath, readRel(ruleDriftDir, '.claude/rules/rfcs.md').replace('docs/engineering/active-decisions.md', 'docs/decisions.md'), 'utf8');
  const driftedRuleCli = runCli(['--check', '--root', ruleDriftDir]);
  assert.notEqual(driftedRuleCli.status, 0, 'drifted .claude/rules/rfcs.md must fail agents:sync --check');
  assert.ok(`${driftedRuleCli.stdout}${driftedRuleCli.stderr}`.includes('.claude/rules/rfcs.md'));
  assert.match(`${driftedRuleCli.stdout}${driftedRuleCli.stderr}`, /npm run agents:sync/);

  // Positive control: codexBindings and agents:sync --check accept docs/engineering/active-decisions.md in agents/codex-reading.json
  const codexDir = createFixtureRepo(
    t,
    fullProfilesTree({
      'docs/engineering/active-decisions.md': activeDecisionsFixture,
      'docs/engineering/agentic-development.md': '# Agentic development\n',
      'docs/features.json': '{"features": []}\n',
      'docs/progress.md': '# Progress\n',
      'rfcs/0023-harness-codex.md': '# RFC-0023: Codex\n\n- Status: Proposed\n',
      'agents/codex.json': codexConfig,
      'agents/codex-reading.json': `${JSON.stringify({ version: 1, items: baseReadingItems }, null, 2)}\n`,
      'agents/profiles/session-commander.md': makeProfile('session-commander', ['docs/engineering/active-decisions.md'], ['docs/decisions.md'], 100000),
      'agents/profiles/mission-commander.md': makeProfile(
        'mission-commander',
        ['{brief}', 'docs/engineering/active-decisions.md', '{named}'],
        ['docs/decisions.md'],
        100000,
      ),
      'agents/profiles/rfc-writer.md': makeProfile('rfc-writer', ['{rfc}', 'docs/engineering/active-decisions.md'], ['docs/decisions.md'], 100000),
      'agents/rules/rfcs.md': makeAreaRule('rfcs', {
        paths: ['rfcs/**', 'docs/engineering/rfcs/**'],
        readFirst: ['rfcs/0001-architecture.md', 'docs/engineering/active-decisions.md'],
        body: '# RFC writing\n\nRead `docs/engineering/active-decisions.md` before editing.\n',
      }),
      'agents/skills/pr-ship/SKILL.md': makeSkill('pr-ship'),
      'agents/skills/tdd/SKILL.md': makeSkill('tdd'),
      'agents/skills/verify/SKILL.md': makeSkill('verify'),
      'agents/skills/rfc-reviewer/SKILL.md': makeSkill('rfc-reviewer'),
    }),
  );

  const codexErrors: string[] = [];
  const bindings = codexBindings(codexDir, codexErrors);
  assert.ok(
    bindings !== undefined,
    `codexBindings must accept docs/engineering/active-decisions.md in agents/codex-reading.json; errors:\n${codexErrors.join('\n')}`,
  );
  assert.deepEqual(codexErrors, []);

  const syncOk = runSync(codexDir, { check: false });
  assert.equal(syncOk.ok, true, `agents:sync must pass with active-decisions.md codex baseline; errors:\n${syncOk.errors.join('\n')}`);
  const checkCliOk = runCli(['--check', '--root', codexDir]);
  assert.equal(checkCliOk.status, 0, `agents:sync --check must exit 0; stdout:\n${checkCliOk.stdout}\nstderr:\n${checkCliOk.stderr}`);

  // Negative controls: drifting agents/codex-reading.json back to docs/decisions.md, removing active-decisions.md, or narrowing its scope fails
  const writeReading = (items: unknown[]): void => {
    fs.writeFileSync(path.join(codexDir, 'agents/codex-reading.json'), `${JSON.stringify({ version: 1, items }, null, 2)}\n`, 'utf8');
  };

  // NC3: revert to docs/decisions.md
  writeReading(baseReadingItems.map((item) => (item.path === 'docs/engineering/active-decisions.md' ? { ...item, path: 'docs/decisions.md' } : item)));
  const revertErrors: string[] = [];
  assert.equal(codexBindings(codexDir, revertErrors), undefined, 'codexBindings must reject agents/codex-reading.json drifted back to docs/decisions.md');
  assert.ok(revertErrors.some((e) => e.includes('REQ-HCD-020') && e.includes('agents/codex-reading.json') && e.includes('npm run agents:sync')));
  const revertCli = runCli(['--check', '--root', codexDir]);
  assert.notEqual(revertCli.status, 0, 'CLI --check must exit non-zero when agents/codex-reading.json drifts back to docs/decisions.md');
  assert.ok(`${revertCli.stdout}${revertCli.stderr}`.includes('agents/codex-reading.json'));

  // NC4: omit active-decisions.md entry
  writeReading(baseReadingItems.filter((item) => item.path !== 'docs/engineering/active-decisions.md'));
  const omitErrors: string[] = [];
  assert.equal(codexBindings(codexDir, omitErrors), undefined, 'codexBindings must reject omitted docs/engineering/active-decisions.md');
  assert.ok(omitErrors.some((e) => e.includes('docs/engineering/active-decisions.md')));

  // NC5: narrow scope on active-decisions.md
  writeReading(baseReadingItems.map((item) => (item.path === 'docs/engineering/active-decisions.md' ? { ...item, scope: { lines: [1, 20] } } : item)));
  const narrowErrors: string[] = [];
  assert.equal(codexBindings(codexDir, narrowErrors), undefined, 'codexBindings must reject narrowed selector on docs/engineering/active-decisions.md');
  assert.ok(narrowErrors.some((e) => e.includes('docs/engineering/active-decisions.md') && /restore/i.test(e)));
});

test('REQ-GOV-079 environment: real repository five-harness canonical and synced trees remove 357-*.csv instructions, switch active-decisions.md profiles/rules/codex baseline, enforce P25 guidance, and keep every profile total within the context-window bound', () => {
  // 1. Real subprocess agents:sync --check passes on the real repository (REQ-GOV-079: no profile over the bound)
  const cli = runCli(['--check', '--root', REPO_ROOT]);
  assert.equal(cli.status, 0, `expected agents:sync --check exit 0 on real repository; stdout:\n${cli.stdout}\nstderr:\n${cli.stderr}`);

  // 2. Zero concrete 357-*.csv filenames or links across canonical guidance and all synced harness trees
  const canonicalFiles = [
    'AGENTS.md',
    'docs/AGENTS.md',
    'rfcs/AGENTS.md',
    'docs/design-principles.md',
    'agents/rules/rfcs.md',
    'agents/rules/build.md',
    'agents/rules/harness.md',
    'agents/profiles/session-commander.md',
    'agents/profiles/mission-commander.md',
    'agents/profiles/rfc-writer.md',
    'agents/profiles/rfc-reviewer.md',
    'agents/profiles/code-agent.md',
    'agents/prompts/compliance-verifier.md',
    'agents/prompts/rfc-writer.md',
    'agents/codex-reading.json',
    'opencode.jsonc',
  ];
  const syncedFiles = [
    ...collectFilesRecursive(REPO_ROOT, '.claude'),
    ...collectFilesRecursive(REPO_ROOT, '.cursor'),
    ...collectFilesRecursive(REPO_ROOT, '.agents'),
    ...collectFilesRecursive(REPO_ROOT, '.codex'),
  ];
  assert.ok(syncedFiles.length > 0, 'synced harness directories (.claude/.cursor/.agents/.codex) must contain generated files');

  for (const rel of [...canonicalFiles, ...syncedFiles]) {
    const content = readRel(REPO_ROOT, rel);
    assert.doesNotMatch(content, /\b357-[a-z0-9_-]+\.csv\b/i, `${rel} must not cite a concrete retired 357-*.csv ledger`);
    assert.doesNotMatch(content, /\]\([^)]*357-[^)]*\.csv[^)]*\)/i, `${rel} must not link to a retired 357-*.csv ledger`);
  }

  // 3. Profile switch: session-commander, mission-commander, and rfc-writer use active-decisions.md in read-full and docs/decisions.md in search
  for (const profileName of ['session-commander', 'mission-commander', 'rfc-writer'] as const) {
    const rel = `agents/profiles/${profileName}.md`;
    const content = readRel(REPO_ROOT, rel);
    const readFull = parseYamlFrontmatterList(content, 'read-full');
    const search = parseYamlFrontmatterList(content, 'search');
    assert.ok(readFull.includes('docs/engineering/active-decisions.md'), `${rel} read-full must include docs/engineering/active-decisions.md`);
    assert.equal(readFull.includes('docs/decisions.md'), false, `${rel} read-full must not include full docs/decisions.md`);
    assert.ok(search.includes('docs/decisions.md'), `${rel} search must include docs/decisions.md`);
    assert.ok(content.includes('docs/engineering/active-decisions.md'), `${rel} body must document docs/engineering/active-decisions.md`);
  }

  // rfc-reviewer and code-agent stay search-only on decision indexes
  for (const profileName of ['rfc-reviewer', 'code-agent'] as const) {
    const rel = `agents/profiles/${profileName}.md`;
    const content = readRel(REPO_ROOT, rel);
    const readFull = parseYamlFrontmatterList(content, 'read-full');
    const search = parseYamlFrontmatterList(content, 'search');
    assert.equal(readFull.includes('docs/decisions.md'), false, `${rel} must remain search-only (no docs/decisions.md in read-full)`);
    assert.equal(readFull.includes('docs/engineering/active-decisions.md'), false, `${rel} must remain search-only (no active-decisions.md in read-full)`);
    assert.ok(search.includes('docs/decisions.md'), `${rel} search must keep docs/decisions.md on demand`);
  }

  // agents/rules/rfcs.md + synced copies switch read-first to docs/engineering/active-decisions.md
  const rfcsRule = readRel(REPO_ROOT, 'agents/rules/rfcs.md');
  const rfcsReadFirst = parseYamlFrontmatterList(rfcsRule, 'read-first');
  assert.ok(
    rfcsReadFirst.includes('docs/engineering/active-decisions.md'),
    'agents/rules/rfcs.md read-first must include docs/engineering/active-decisions.md',
  );
  assert.equal(rfcsReadFirst.includes('docs/decisions.md'), false, 'agents/rules/rfcs.md read-first must not include full docs/decisions.md');
  for (const syncedRfcs of ['.claude/rules/rfcs.md', '.cursor/rules/rfcs.mdc', '.agents/rules/rfcs.md']) {
    assert.ok(
      readRel(REPO_ROOT, syncedRfcs).includes('docs/engineering/active-decisions.md'),
      `${syncedRfcs} must reference docs/engineering/active-decisions.md`,
    );
  }

  // agents/codex-reading.json uses docs/engineering/active-decisions.md instead of docs/decisions.md
  const codexReading = JSON.parse(readRel(REPO_ROOT, 'agents/codex-reading.json')) as {
    items: Array<{ path: string; scope: unknown }>;
  };
  assert.deepEqual(
    codexReading.items.find((i) => i.path === 'docs/engineering/active-decisions.md')?.scope,
    'full',
    'agents/codex-reading.json must read docs/engineering/active-decisions.md with scope "full"',
  );
  assert.equal(
    codexReading.items.some((i) => i.path === 'docs/decisions.md'),
    false,
    'agents/codex-reading.json must not load full docs/decisions.md',
  );

  // OpenCode V2 compatibility surface (opencode.jsonc + .claude/rules/rfcs.md)
  const opencodeRaw = readRel(REPO_ROOT, 'opencode.jsonc');
  const opencodeStripped = opencodeRaw.replace(/^\s*\/\/.*$/gm, '');
  const opencodeCfg = JSON.parse(opencodeStripped) as { instructions?: string[] };
  assert.ok(opencodeCfg.instructions?.includes('docs/design-principles.md'), 'opencode.jsonc must load docs/design-principles.md');
  assert.ok(opencodeCfg.instructions?.includes('rfcs/0000-rfc-process.md'), 'opencode.jsonc must load rfcs/0000-rfc-process.md');

  // 4. RFC-4 points to REQ-GOV-077 across agents/rules/rfcs.md and generated docs/engineering/rule-checks.md; zero superseded summary requirement pointers in rfc-writer prompt/profile
  assert.match(rfcsRule, /id:\s*RFC-4[\s\S]*?check:\s*REQ-GOV-077/, 'agents/rules/rfcs.md RFC-4 invariant must check REQ-GOV-077');
  const ruleChecks = readRel(REPO_ROOT, 'docs/engineering/rule-checks.md');
  assert.match(
    ruleChecks,
    /\|\s*`rfcs`\s*\|\s*`RFC-4`\s*\|\s*`REQ-GOV-077`\s*\|\s*passing\s*\|/,
    'docs/engineering/rule-checks.md RFC-4 row must point to passing REQ-GOV-077',
  );
  // The rules file, the rfc-writer prompt and the rfc-writer profile all cite REQ-GOV-077 for the summary caps.
  for (const rel of ['agents/rules/rfcs.md', 'agents/prompts/rfc-writer.md', 'agents/profiles/rfc-writer.md']) {
    const content = readRel(REPO_ROOT, rel);
    assert.doesNotMatch(content, /\bREQ-HRN-259\b/, `${rel} must not cite superseded REQ-HRN-259`);
    assert.doesNotMatch(content, /\bREQ-HRN-260\b/, `${rel} must not cite superseded REQ-HRN-260`);
    const capPointer = /\bREQ-GOV-077\b/;
    assert.match(content, capPointer, `${rel} must cite the rfc-summary.md cap requirement (${capPointer})`);
  }

  // 5. P25 plain-language new-decision review rules and governance tooling pointers across prompts, synced compliance-verifier subagents, and canonical guides
  for (const rel of [
    'agents/prompts/compliance-verifier.md',
    '.claude/agents/compliance-verifier.md',
    '.cursor/agents/compliance-verifier.md',
    '.agents/agents/compliance-verifier.md',
    '.codex/agents/compliance-verifier.toml',
  ]) {
    const content = readRel(REPO_ROOT, rel);
    assert.match(content, /\bP25\b/, `${rel} must reference P25`);
    assert.match(content, /docs\/decisions\.md/, `${rel} must cover docs/decisions.md`);
    assert.match(content, /plain[\s-]policy[\s-]language|plain[\s-]language/i, `${rel} must enforce plain-language new decision rows`);
    assert.match(content, /\bBLOCKING\b/, `${rel} must emit BLOCKING on P25 decision-row violations`);
    assert.match(content, /rewrite/i, `${rel} must direct rewriting offending decision clauses`);
    assert.match(content, /governance:sync/, `${rel} must reference governance:sync`);
    assert.match(content, /check:refs/, `${rel} must reference check:refs`);
    assert.match(content, /audit:refs/, `${rel} must reference audit:refs`);
  }

  const rfcWriterPrompt = readRel(REPO_ROOT, 'agents/prompts/rfc-writer.md');
  assert.match(rfcWriterPrompt, /\bP25\b/, 'agents/prompts/rfc-writer.md must reference P25');
  assert.match(
    rfcWriterPrompt,
    /plain[\s-]language|plain[\s-]policy[\s-]language/i,
    'agents/prompts/rfc-writer.md must enforce plain-language new decision rows',
  );
  assert.match(rfcWriterPrompt, /governance:sync/, 'agents/prompts/rfc-writer.md must reference governance:sync');
  assert.match(rfcWriterPrompt, /check:refs/, 'agents/prompts/rfc-writer.md must reference check:refs');
  assert.match(rfcWriterPrompt, /audit:refs/, 'agents/prompts/rfc-writer.md must reference audit:refs');

  const rootAgents = readRel(REPO_ROOT, 'AGENTS.md');
  assert.match(rootAgents, /governance:sync/, 'AGENTS.md must document npm run governance:sync');
  assert.match(rootAgents, /check:refs/, 'AGENTS.md must document npm run check:refs');
  assert.match(rootAgents, /audit:refs/, 'AGENTS.md must document npm run audit:refs');
  assert.match(rootAgents, /active-decisions\.md/, 'AGENTS.md must reference active-decisions.md');

  const docsAgents = readRel(REPO_ROOT, 'docs/AGENTS.md');
  assert.match(docsAgents, /active-decisions\.md/, 'docs/AGENTS.md must document active-decisions.md');
  assert.match(docsAgents, /governance:sync/, 'docs/AGENTS.md must document governance:sync');
  assert.match(docsAgents, /check:refs|audit:refs/, 'docs/AGENTS.md must document check:refs or audit:refs');

  const rfcsAgents = readRel(REPO_ROOT, 'rfcs/AGENTS.md');
  assert.match(rfcsAgents, /governance:sync/, 'rfcs/AGENTS.md must document governance:sync');
  assert.match(rfcsAgents, /check:refs|audit:refs/, 'rfcs/AGENTS.md must document check:refs or audit:refs');

  // 6. Generated docs/engineering/context-profiles.md: budgets are soft (REQ-HRN-294), so every total stays
  // within the 1,750,000-character context-window bound instead of its budget
  const contextWindowBound = 1_750_000;
  const cpMd = readRel(REPO_ROOT, 'docs/engineering/context-profiles.md').replace(/\r\n/g, '\n');

  // Parse top summary table rows
  const summaryRooms = new Map<string, { total: number; budget: number; room: number }>();
  const summarySection = cpMd.slice(0, cpMd.indexOf('\n## '));
  for (const line of summarySection.split('\n')) {
    const m = /^\|\s*`([^`]+)`\s*\|\s*(\d+)[^|]*\|\s*(\d+)\s*\|\s*(-?\d+)\s*\|/.exec(line);
    if (m !== null) {
      summaryRooms.set(m[1], {
        total: Number.parseInt(m[2], 10),
        budget: Number.parseInt(m[3], 10),
        room: Number.parseInt(m[4], 10),
      });
    }
  }
  assert.ok(summaryRooms.size >= 7, `expected >= 7 profiles in context-profiles.md summary table; parsed ${summaryRooms.size}`);
  for (const [name, stats] of summaryRooms) {
    assert.ok(
      stats.total <= contextWindowBound && stats.room === stats.budget - stats.total,
      `profile ${name} must stay within the context-window bound (total=${stats.total}, room=${stats.room})`,
    );
  }
  for (const unlocked of ['session-commander', 'mission-commander', 'rfc-writer'] as const) {
    const stats = summaryRooms.get(unlocked);
    assert.ok(stats !== undefined, `missing summary row for ${unlocked} in docs/engineering/context-profiles.md`);
  }

  // Parse ## code-agent area table: assert every area (including harness) has room >= 0 and the rfcs area counts active-decisions.md
  const codeAgentStart = cpMd.indexOf('\n## code-agent\n');
  assert.ok(codeAgentStart !== -1, 'docs/engineering/context-profiles.md must have a ## code-agent section');
  const nextSection = cpMd.indexOf('\n## ', codeAgentStart + 15);
  const codeAgentSection = nextSection === -1 ? cpMd.slice(codeAgentStart) : cpMd.slice(codeAgentStart, nextSection);

  const areaRows = new Map<string, { files: string; total: number; budget: number; room: number }>();
  for (const line of codeAgentSection.split('\n')) {
    const m = /^\|\s*`([^`]+)`\s*\|\s*(.+?)\s*\|\s*(\d+)\s*\|\s*(\d+)\s*\|\s*(-?\d+)\s*\|/.exec(line);
    if (m !== null) {
      areaRows.set(m[1], {
        files: m[2],
        total: Number.parseInt(m[3], 10),
        budget: Number.parseInt(m[4], 10),
        room: Number.parseInt(m[5], 10),
      });
    }
  }
  assert.ok(areaRows.size >= 14, `expected >= 14 code-agent areas in context-profiles.md; parsed ${areaRows.size}`);
  for (const [area, stats] of areaRows) {
    assert.ok(
      stats.total <= contextWindowBound && stats.room === stats.budget - stats.total,
      `code-agent area ${area} must stay within the context-window bound (total=${stats.total}, budget=${stats.budget}, room=${stats.room})`,
    );
  }
  assert.ok(areaRows.has('harness'), 'code-agent table must include harness area');
  const rfcsArea = areaRows.get('rfcs');
  assert.ok(rfcsArea !== undefined, 'code-agent table must include rfcs area');
  assert.ok(
    rfcsArea.files.includes('docs/engineering/active-decisions.md'),
    `code-agent rfcs counted files must include active-decisions.md; got: ${rfcsArea.files}`,
  );
  assert.equal(
    rfcsArea.files.includes('docs/decisions.md'),
    false,
    `code-agent rfcs counted files must not include full docs/decisions.md; got: ${rfcsArea.files}`,
  );
});

test('REQ-GOV-070 reports sanitized actionable errors for missing, corrupt, invalid-schema, and malformed docs/engineering/rfc-index.json entries and ranges', (t) => {
  // Positive control: valid compiled rfc-index.json passes sync cleanly.
  const okDir = createFixtureRepo(t, fullModeTree());
  const okRes = runSync(okDir, { check: false });
  assert.equal(okRes.ok, true, `valid rfc-index.json must pass sync; errors:\n${okRes.errors.join('\n')}`);
  assert.deepEqual(okRes.errors, []);

  const hasDisallowedPerLine = (text: string): boolean => {
    for (const line of text.split('\n')) {
      for (let i = 0; i < line.length; i += 1) {
        const c = line.charCodeAt(i);
        if (
          c <= 0x1f ||
          (c >= 0x7f && c <= 0x9f) ||
          c === 0x061c ||
          (c >= 0x200b && c <= 0x200f) ||
          (c >= 0x2028 && c <= 0x202e) ||
          (c >= 0x2060 && c <= 0x2069) ||
          c === 0xfeff
        ) {
          return true;
        }
      }
    }
    return false;
  };

  const baseIndex = () => JSON.parse(makeFixtureRfcIndex(false)) as { schemaVersion: number; rfcs: unknown[] };
  const expectIndexRejected = (label: string, tree: Tree, expectedField: RegExp, expectedReason: RegExp): void => {
    const dir = createFixtureRepo(t, tree);
    const res = runSync(dir, { check: false });
    assert.equal(res.ok, false, `${label}: expected runSync to fail, got ok=true`);
    const combined = res.errors.join('\n');
    const matching = res.errors.filter((e) => e.includes('REQ-GOV-070') && e.includes('docs/engineering/rfc-index.json') && /governance:sync/.test(e));
    assert.ok(
      matching.length > 0,
      `${label}: expected actionable REQ-GOV-070 diagnostic naming docs/engineering/rfc-index.json and npm run governance:sync; got:\n${combined}`,
    );
    const matchedText = matching.join('\n');
    assert.match(matchedText, expectedField, `${label}: expected field/item match ${expectedField} in:\n${matchedText}`);
    assert.match(matchedText, expectedReason, `${label}: expected rejection reason ${expectedReason} in:\n${matchedText}`);
    assert.equal(combined.includes(dir), false, `${label}: P11 diagnostic must not leak absolute temp directory`);
    assert.equal(hasDisallowedPerLine(combined), false, `${label}: REQ-HRN-108 diagnostic must strip disallowed code points`);
  };

  // 1. Missing docs/engineering/rfc-index.json when numbered rfcs/ exist in full mode.
  const missingTree = fullModeTree();
  delete missingTree['docs/engineering/rfc-index.json'];
  expectIndexRejected('missing rfc-index.json', missingTree, /rfc-index\.json/i, /missing/i);

  // 2. Invalid JSON in docs/engineering/rfc-index.json.
  expectIndexRejected('invalid JSON', fullModeTree({ 'docs/engineering/rfc-index.json': '{not-valid-json' }), /rfc-index\.json/i, /invalid JSON/i);

  // 3. Non-object top-level JSON, wrong schemaVersion, or non-array rfcs.
  expectIndexRejected('top-level array', fullModeTree({ 'docs/engineering/rfc-index.json': '[]\n' }), /schemaVersion|object/i, /expected|invalid|object/i);
  expectIndexRejected(
    'wrong schemaVersion',
    fullModeTree({ 'docs/engineering/rfc-index.json': `${JSON.stringify({ schemaVersion: 2, rfcs: [] })}\n` }),
    /schemaVersion/i,
    /expected|1|invalid|unsupported/i,
  );
  expectIndexRejected(
    'non-array rfcs',
    fullModeTree({ 'docs/engineering/rfc-index.json': `${JSON.stringify({ schemaVersion: 1, rfcs: 'not-an-array' })}\n` }),
    /\brfcs\b/i,
    /array|expected|invalid/i,
  );

  // 4. Malformed entries in rfcs (non-object entry, empty rfc/file, non-object requirements_by_domain, non-object domain stats).
  const malformedEntryCases: readonly [string, unknown, RegExp, RegExp][] = [
    ['string entry in rfcs', 'not-an-object', /rfcs\[\d+\]|\brfcs\b|entry/i, /object|malformed|invalid/i],
    ['null entry in rfcs', null, /rfcs\[\d+\]|\brfcs\b|entry/i, /object|malformed|invalid/i],
    ['array entry in rfcs', [], /rfcs\[\d+\]|\brfcs\b|entry/i, /object|malformed|invalid/i],
    [
      'empty rfc field',
      { rfc: '', file: 'rfcs/0002-extra.md', status: 'Proposed', requirements_by_domain: {} },
      /\brfc\b|rfcs\[\d+\]/i,
      /empty|missing|non-empty|invalid|required/i,
    ],
    [
      'whitespace file field',
      { rfc: '0002', file: '   ', status: 'Proposed', requirements_by_domain: {} },
      /\bfile\b|rfcs\[\d+\]/i,
      /empty|missing|non-empty|invalid|required/i,
    ],
    [
      'array requirements_by_domain',
      { rfc: '0002', file: 'rfcs/0002-extra.md', status: 'Proposed', requirements_by_domain: ['invalid'] },
      /requirements_by_domain/i,
      /object|malformed|invalid/i,
    ],
    [
      'primitive requirements_by_domain',
      { rfc: '0002', file: 'rfcs/0002-extra.md', status: 'Proposed', requirements_by_domain: 'invalid' },
      /requirements_by_domain/i,
      /object|malformed|invalid/i,
    ],
    [
      'null domain stats',
      { rfc: '0002', file: 'rfcs/0002-extra.md', status: 'Proposed', requirements_by_domain: { TST: null } },
      /requirements_by_domain|domain|\bTST\b/i,
      /object|stats|malformed|invalid/i,
    ],
    [
      'array domain stats',
      { rfc: '0002', file: 'rfcs/0002-extra.md', status: 'Proposed', requirements_by_domain: { TST: [] } },
      /requirements_by_domain|domain|\bTST\b/i,
      /object|stats|malformed|invalid/i,
    ],
  ];
  for (const [label, badEntry, expectedField, expectedReason] of malformedEntryCases) {
    const idx = baseIndex();
    idx.rfcs.push(badEntry);
    expectIndexRejected(label, fullModeTree({ 'docs/engineering/rfc-index.json': `${JSON.stringify(idx, null, 2)}\n` }), expectedField, expectedReason);
  }

  // 5. Non-array active_ranges/superseded_ids, malformed or reversed active_ranges tokens, and non-string/empty superseded_ids entries.
  const malformedRangeCases: readonly [string, Record<string, unknown>, RegExp, RegExp][] = [
    [
      'non-array active_ranges string',
      { active: 1, active_ranges: '001..005', superseded: 0, superseded_ids: [] },
      /active_ranges/i,
      /array|expected|invalid|malformed/i,
    ],
    [
      'non-array active_ranges object',
      { active: 1, active_ranges: {}, superseded: 0, superseded_ids: [] },
      /active_ranges/i,
      /array|expected|invalid|malformed/i,
    ],
    [
      'non-array superseded_ids string',
      { active: 0, active_ranges: [], superseded: 1, superseded_ids: 'REQ-TST-001' },
      /superseded_ids/i,
      /array|expected|invalid|malformed/i,
    ],
    [
      'non-array superseded_ids number',
      { active: 0, active_ranges: [], superseded: 1, superseded_ids: 123 },
      /superseded_ids/i,
      /array|expected|invalid|malformed/i,
    ],
    [
      'malformed active_ranges token',
      { active: 1, active_ranges: ['bad-token'], superseded: 0, superseded_ids: [] },
      /active_ranges|range|bad-token/i,
      /malformed|invalid|expected|token|format/i,
    ],
    [
      'disallowed code points in malformed active_ranges token',
      { active: 1, active_ranges: ['bad\u200B\u202E-token'], superseded: 0, superseded_ids: [] },
      /active_ranges|range|bad-token/i,
      /malformed|invalid|expected|token|format/i,
    ],
    [
      'reversed active_ranges token',
      { active: 1, active_ranges: ['010..005'], superseded: 0, superseded_ids: [] },
      /active_ranges|range|010\.\.005/i,
      /reversed|invalid|malformed|start|end|order/i,
    ],
    [
      'non-string active_ranges entry',
      { active: 1, active_ranges: [42], superseded: 0, superseded_ids: [] },
      /active_ranges|range/i,
      /string|non-string|malformed|invalid/i,
    ],
    [
      'empty string superseded_ids entry',
      { active: 0, active_ranges: [], superseded: 1, superseded_ids: [''] },
      /superseded_ids/i,
      /empty|non-empty|string|invalid|malformed/i,
    ],
    [
      'whitespace superseded_ids entry',
      { active: 0, active_ranges: [], superseded: 1, superseded_ids: ['   '] },
      /superseded_ids/i,
      /empty|non-empty|string|invalid|malformed/i,
    ],
    [
      'non-string superseded_ids entry',
      { active: 0, active_ranges: [], superseded: 1, superseded_ids: [123] },
      /superseded_ids/i,
      /string|non-string|invalid|malformed/i,
    ],
  ];
  for (const [label, badStats, expectedField, expectedReason] of malformedRangeCases) {
    const idx = baseIndex();
    idx.rfcs.push({
      rfc: '0002',
      file: 'rfcs/0002-extra.md',
      status: 'Proposed',
      requirements_by_domain: { TST: badStats },
    });
    expectIndexRejected(label, fullModeTree({ 'docs/engineering/rfc-index.json': `${JSON.stringify(idx, null, 2)}\n` }), expectedField, expectedReason);
  }

  // 5b. superseded_ids entries containing REQ-HRN-108 disallowed code points fail closed with item, reason, remediation, and zero raw payload echo.
  const disallowedSupCases: readonly [string, string, readonly string[]][] = [
    ['bidi U+202E with raw payload in superseded_ids', 'REQ-TST-001\u202Ehostile-sup-secret', ['hostile-sup-secret']],
    ['zero-width U+200B in superseded_ids', 'REQ-\u200BTST-001', []],
    ['ESC U+001B in superseded_ids', 'REQ-TST-001\x1B', []],
    ['newline U+000A in superseded_ids', 'REQ-TST-\n001', []],
  ];
  for (const [label, badSupId, forbiddenEchoes] of disallowedSupCases) {
    const idx = baseIndex();
    idx.rfcs.push({
      rfc: '0002',
      file: 'rfcs/0002-extra.md',
      status: 'Proposed',
      requirements_by_domain: { TST: { active: 0, active_ranges: [], superseded: 1, superseded_ids: [badSupId] } },
    });
    const dir = createFixtureRepo(t, fullModeTree({ 'docs/engineering/rfc-index.json': `${JSON.stringify(idx, null, 2)}\n` }));
    const res = runSync(dir, { check: false });
    assert.equal(res.ok, false, `${label}: expected runSync to fail on disallowed code point in superseded_ids`);
    const combined = res.errors.join('\n');
    assert.ok(combined.includes('REQ-GOV-070'), `${label}: expected REQ-GOV-070 in:\n${combined}`);
    assert.ok(combined.includes('docs/engineering/rfc-index.json'), `${label}: expected docs/engineering/rfc-index.json in:\n${combined}`);
    assert.match(combined, /superseded_ids/i, `${label}: expected superseded_ids item in:\n${combined}`);
    assert.match(combined, /disallowed code point/i, `${label}: expected disallowed code point reason in:\n${combined}`);
    assert.match(combined, /npm run governance:sync/, `${label}: expected governance:sync remediation in:\n${combined}`);
    assert.equal(combined.includes(dir), false, `${label}: P11 diagnostic must not leak absolute temp directory`);
    assert.equal(combined.includes(os.homedir()), false, `${label}: P11 diagnostic must not leak home directory`);
    assert.equal(hasDisallowedPerLine(combined), false, `${label}: REQ-HRN-108 diagnostic must contain zero disallowed code points`);
    for (const forbidden of forbiddenEchoes) {
      assert.equal(combined.includes(forbidden), false, `${label}: P11 diagnostic must not echo raw untrusted value "${forbidden}"; got:\n${combined}`);
    }
  }

  // 6. Real CLI wiring (--check) exits non-zero and prints sanitized actionable REQ-GOV-070 diagnostic naming the malformed field/token and reason.
  const cliIdx = baseIndex();
  cliIdx.rfcs.push({
    rfc: '0002',
    file: 'rfcs/0002-extra.md',
    status: 'Proposed',
    requirements_by_domain: { TST: { active: 1, active_ranges: ['010..005'], superseded: 0, superseded_ids: [] } },
  });
  const cliDir = createFixtureRepo(t, fullModeTree({ 'docs/engineering/rfc-index.json': `${JSON.stringify(cliIdx, null, 2)}\n` }));
  const cliRes = runCli(['--check', '--root', cliDir]);
  assert.notEqual(cliRes.status, 0, 'CLI --check must exit non-zero on malformed active_ranges token');
  const cliOutput = `${cliRes.stdout}${cliRes.stderr}`;
  assert.match(cliOutput, /REQ-GOV-070/, `CLI output must name REQ-GOV-070; got:\n${cliOutput}`);
  assert.match(cliOutput, /docs\/engineering\/rfc-index\.json/, `CLI output must name docs/engineering/rfc-index.json; got:\n${cliOutput}`);
  assert.match(cliOutput, /active_ranges|range|010\.\.005/i, `CLI output must name malformed active_ranges field or token; got:\n${cliOutput}`);
  assert.match(cliOutput, /reversed|invalid|malformed|start|end|order/i, `CLI output must name rejection reason; got:\n${cliOutput}`);
  assert.match(cliOutput, /governance:sync/, `CLI output must name governance:sync remediation; got:\n${cliOutput}`);
  assert.equal(cliOutput.includes(cliDir), false, 'CLI output must not leak absolute temp directory');
  assert.equal(hasDisallowedPerLine(cliOutput), false, 'CLI output must not emit disallowed code points');
});

function hasDisallowedCodePointPerLine(text: string): boolean {
  for (const line of text.split('\n')) {
    for (let i = 0; i < line.length; i += 1) {
      const c = line.charCodeAt(i);
      if (
        c <= 0x1f ||
        (c >= 0x7f && c <= 0x9f) ||
        c === 0x061c ||
        (c >= 0x200b && c <= 0x200f) ||
        (c >= 0x2028 && c <= 0x202e) ||
        (c >= 0x2060 && c <= 0x2069) ||
        c === 0xfeff
      ) {
        return true;
      }
    }
  }
  return false;
}

function assertRfcIndexRejected(
  t: TestContext,
  label: string,
  tree: Tree,
  expectedField: RegExp,
  expectedReason: RegExp,
  forbiddenEchoes: readonly string[] = [],
): void {
  const dir = createFixtureRepo(t, tree);
  const res = runSync(dir, { check: false });
  assert.equal(res.ok, false, `${label}: expected runSync to fail, got ok=true`);
  const combined = res.errors.join('\n');
  const matching = res.errors.filter((e) => e.includes('REQ-GOV-070') && e.includes('docs/engineering/rfc-index.json') && /governance:sync/.test(e));
  assert.ok(
    matching.length > 0,
    `${label}: expected actionable REQ-GOV-070 diagnostic naming docs/engineering/rfc-index.json and npm run governance:sync; got:\n${combined}`,
  );
  const matchedText = matching.join('\n');
  assert.match(matchedText, expectedField, `${label}: expected field/item match ${expectedField} in:\n${matchedText}`);
  assert.match(matchedText, expectedReason, `${label}: expected rejection reason ${expectedReason} in:\n${matchedText}`);
  assert.equal(combined.includes(dir), false, `${label}: P11 diagnostic must not leak absolute temp directory`);
  assert.equal(combined.includes(os.homedir()), false, `${label}: P11 diagnostic must not leak home directory`);
  assert.equal(hasDisallowedCodePointPerLine(combined), false, `${label}: REQ-HRN-108 diagnostic must strip disallowed code points`);
  for (const forbidden of forbiddenEchoes) {
    assert.equal(combined.includes(forbidden), false, `${label}: P11 diagnostic must not echo raw untrusted value "${forbidden}"; got:\n${combined}`);
  }
}

test('REQ-HRN-048 REQ-GOV-070 rejects wide requirement ranges exceeding 200 span when covering an interior superseded requirement while allowing clean wide ranges', (t) => {
  const wideIndex = `${JSON.stringify(
    {
      schemaVersion: 1,
      rfcs: [
        {
          rfc: '0000',
          file: 'rfcs/0000-rfc-process.md',
          status: 'Accepted',
          title: 'RFC-lite process',
          version: '1.0',
          requirements_by_domain: {},
        },
        {
          rfc: '0001',
          file: 'rfcs/0001-architecture.md',
          status: 'Accepted',
          title: 'Architecture',
          version: '1.0',
          requirements_by_domain: {
            HRN: { active: 1, active_ranges: ['001'], superseded: 0, superseded_ids: [] },
            ING: { active: 2, active_ranges: ['001..002'], superseded: 1, superseded_ids: ['REQ-ING-003'] },
            SRC: { active: 6, active_ranges: ['001', '055', '254', '256', '357', '600'], superseded: 1, superseded_ids: ['REQ-SRC-255'] },
          },
        },
      ],
    },
    null,
    2,
  )}\n`;

  const makeSearchRule = (body: string, invRule = 'Hold search.'): string =>
    makeAreaRule('search', {
      paths: ['packages/core/src/search/**'],
      body,
      invariants: [{ id: 'INV-SEARCH', rule: invRule, check: 'REQ-HRN-001' }],
    });

  // Positive control: wide ranges (> 200 span) containing zero same-area superseded interior IDs pass even though another area has REQ-ING-003 inside the numeric span.
  const cleanWideDir = createFixtureRepo(
    t,
    fullModeTree({
      'docs/engineering/rfc-index.json': wideIndex,
      'agents/rules/search.md': makeSearchRule('# Search\n\nFollow `REQ-SRC-001` to `REQ-SRC-254` and `REQ-SRC-357` to `REQ-SRC-600`.\n'),
    }),
  );
  const cleanWideRes = runSync(cleanWideDir, { check: false });
  assert.equal(cleanWideRes.ok, true, `clean wide range > 200 span without interior superseded IDs must pass; errors:\n${cleanWideRes.errors.join('\n')}`);

  // Negative controls: ranges wider than 200 (boundary span 201 and 356-span live shape) spanning interior superseded REQ-SRC-255 must fail REQ-HRN-048.
  const wideBadCases: readonly [string, string, string, string, string][] = [
    ['boundary 201-span body range', '# Search\n\nFollow `REQ-SRC-055` to `REQ-SRC-256`.\n', 'Hold search.', 'REQ-SRC-055', 'REQ-SRC-256'],
    ['356-span body range', '# Search\n\nFollow `REQ-SRC-001` to `REQ-SRC-357`.\n', 'Hold search.', 'REQ-SRC-001', 'REQ-SRC-357'],
    ['356-span invariant shorthand en-dash range', '# Search\n\nFollow `REQ-SRC-001`.\n', 'Hold `REQ-SRC-001`\u2013`357`.', 'REQ-SRC-001', 'REQ-SRC-357'],
  ];

  for (const [label, body, invRule, startId, endId] of wideBadCases) {
    const dir = createFixtureRepo(
      t,
      fullModeTree({
        'docs/engineering/rfc-index.json': wideIndex,
        'agents/rules/search.md': makeSearchRule(body, invRule),
      }),
    );
    const res = runSync(dir, { check: false });
    assert.equal(res.ok, false, `${label}: wide range spanning superseded REQ-SRC-255 must fail sync`);
    const combined = res.errors.join('\n');
    assert.ok(combined.includes('REQ-HRN-048'), `${label}: expected REQ-HRN-048 in:\n${combined}`);
    assert.ok(combined.includes('agents/rules/search.md'), `${label}: expected source file agents/rules/search.md in:\n${combined}`);
    assert.ok(combined.includes(startId) && combined.includes(endId), `${label}: expected range ${startId}..${endId} in:\n${combined}`);
    assert.ok(combined.includes('REQ-SRC-255'), `${label}: expected interior superseded ID REQ-SRC-255 in:\n${combined}`);
    assert.match(combined, /split|exclude|replace|successor/i, `${label}: expected split/replace remediation action in:\n${combined}`);
    assert.match(combined, /npm run agents:sync/, `${label}: expected npm run agents:sync rerun action in:\n${combined}`);
    assert.equal(combined.includes(dir), false, `${label}: diagnostic must not leak absolute temp directory`);
    assert.equal(hasDisallowedCodePointPerLine(combined), false, `${label}: diagnostic must contain zero disallowed code points`);
  }

  // Real CLI wiring: sync mode exits non-zero and prints sanitized actionable REQ-HRN-048 diagnostic on 356-span range.
  const cliDir = createFixtureRepo(
    t,
    fullModeTree({
      'docs/engineering/rfc-index.json': wideIndex,
      'agents/rules/search.md': makeSearchRule('# Search\n\nFollow `REQ-SRC-001` to `REQ-SRC-357`.\n'),
    }),
  );
  const cliRes = runCli(['--root', cliDir]);
  assert.notEqual(cliRes.status, 0, 'CLI sync must exit non-zero on 356-span range covering superseded REQ-SRC-255');
  const cliOut = `${cliRes.stdout}${cliRes.stderr}`;
  assert.ok(cliOut.includes('REQ-HRN-048'), `CLI output must cite REQ-HRN-048; got:\n${cliOut}`);
  assert.ok(cliOut.includes('agents/rules/search.md'), `CLI output must name agents/rules/search.md; got:\n${cliOut}`);
  assert.ok(cliOut.includes('REQ-SRC-001') && cliOut.includes('REQ-SRC-357'), `CLI output must name wide range; got:\n${cliOut}`);
  assert.ok(cliOut.includes('REQ-SRC-255'), `CLI output must name interior superseded REQ-SRC-255; got:\n${cliOut}`);
  assert.match(cliOut, /split|exclude|replace|successor/i, `CLI output must state split/replace remediation; got:\n${cliOut}`);
  assert.equal(cliOut.includes(cliDir), false, 'CLI output must not leak absolute temp directory');
  assert.equal(hasDisallowedCodePointPerLine(cliOut), false, 'CLI output must not emit disallowed code points');
});

test('REQ-GOV-070 rejects missing, non-string, and unrecognized rfc-index.json entry status outside the closed five-value enum without raw echo', (t) => {
  const baseIndex = () => JSON.parse(makeFixtureRfcIndex(false)) as { schemaVersion: number; rfcs: Record<string, unknown>[] };

  // Positive control: all five closed RFC statuses (Accepted, Implemented, Proposed, Superseded, Rejected) pass sync cleanly.
  const allFive = baseIndex();
  allFive.rfcs[1].status = 'Implemented';
  allFive.rfcs.push(
    { rfc: '0002', file: 'rfcs/0002-prop.md', status: 'Proposed', title: 'Prop', version: '1.0', requirements_by_domain: {} },
    { rfc: '0003', file: 'rfcs/0003-sup.md', status: 'Superseded', title: 'Sup', version: '1.0', requirements_by_domain: {} },
    { rfc: '0004', file: 'rfcs/0004-rej.md', status: 'Rejected', title: 'Rej', version: '1.0', requirements_by_domain: {} },
  );
  const okDir = createFixtureRepo(t, fullModeTree({ 'docs/engineering/rfc-index.json': `${JSON.stringify(allFive, null, 2)}\n` }));
  const okRes = runSync(okDir, { check: false });
  assert.equal(okRes.ok, true, `all five valid RFC statuses must pass sync; errors:\n${okRes.errors.join('\n')}`);
  assert.deepEqual(okRes.errors, []);

  // Negative controls: missing, non-string, empty, wrong-case, or hostile unrecognized entry.status must fail closed with sanitized REQ-GOV-070 diagnostic.
  const badStatusCases: readonly [string, Record<string, unknown>, readonly string[]][] = [
    ['missing status key', { rfc: '0002', file: 'rfcs/0002-extra.md', requirements_by_domain: {} }, []],
    ['null status', { rfc: '0002', file: 'rfcs/0002-extra.md', status: null, requirements_by_domain: {} }, []],
    ['numeric status', { rfc: '0002', file: 'rfcs/0002-extra.md', status: 42, requirements_by_domain: {} }, []],
    ['array status', { rfc: '0002', file: 'rfcs/0002-extra.md', status: ['Accepted'], requirements_by_domain: {} }, []],
    ['empty string status', { rfc: '0002', file: 'rfcs/0002-extra.md', status: '', requirements_by_domain: {} }, []],
    ['lowercase accepted status', { rfc: '0002', file: 'rfcs/0002-extra.md', status: 'accepted', requirements_by_domain: {} }, []],
    [
      'unrecognized hostile status with bidi and ANSI escape',
      { rfc: '0002', file: 'rfcs/0002-extra.md', status: 'Draft\u202E\x1B[31mhostile-status-secret', requirements_by_domain: {} },
      ['hostile-status-secret'],
    ],
  ];

  for (const [label, badEntry, forbiddenEchoes] of badStatusCases) {
    const idx = baseIndex();
    idx.rfcs.push(badEntry);
    assertRfcIndexRejected(
      t,
      label,
      fullModeTree({ 'docs/engineering/rfc-index.json': `${JSON.stringify(idx, null, 2)}\n` }),
      /rfcs\[\d+\].*status|\bstatus\b/i,
      /missing|invalid|unrecognized|expected|Proposed|Accepted|Implemented|Superseded|Rejected|string|enum/i,
      forbiddenEchoes,
    );
  }

  // Real CLI --check wiring on synced repo after corrupting entry.status.
  const cliDir = createFixtureRepo(t, fullModeTree());
  assert.equal(runSync(cliDir, { check: false }).ok, true);
  assert.equal(runCli(['--check', '--root', cliDir]).status, 0);
  const badCliIdx = baseIndex();
  badCliIdx.rfcs.push({
    rfc: '0002',
    file: 'rfcs/0002-extra.md',
    status: 'Unknown\u200Bhostile-cli-status',
    requirements_by_domain: {},
  });
  fs.writeFileSync(path.join(cliDir, 'docs/engineering/rfc-index.json'), `${JSON.stringify(badCliIdx, null, 2)}\n`, 'utf8');
  const cliRes = runCli(['--check', '--root', cliDir]);
  assert.notEqual(cliRes.status, 0, 'CLI --check must exit non-zero on unrecognized rfc-index.json status');
  const cliOut = `${cliRes.stdout}${cliRes.stderr}`;
  assert.match(cliOut, /REQ-GOV-070/);
  assert.match(cliOut, /docs\/engineering\/rfc-index\.json/);
  assert.match(cliOut, /\bstatus\b/i);
  assert.match(cliOut, /governance:sync/);
  assert.equal(cliOut.includes(cliDir), false);
  assert.equal(cliOut.includes('hostile-cli-status'), false);
  assert.equal(hasDisallowedCodePointPerLine(cliOut), false);
});

test('REQ-GOV-070 rejects rfc-index.json rfc, file, and domain keys carrying REQ-HRN-108 disallowed code points or non-canonical domain names', (t) => {
  const baseIndex = () => JSON.parse(makeFixtureRfcIndex(false)) as { schemaVersion: number; rfcs: Record<string, unknown>[] };

  // Positive control: canonical uppercase ASCII domain key and clean rfc/file pass sync cleanly.
  const cleanIdx = baseIndex();
  cleanIdx.rfcs.push({
    rfc: '0002',
    file: 'rfcs/0002-extra.md',
    status: 'Proposed',
    requirements_by_domain: {
      GOV: { active: 1, active_ranges: ['001'], superseded: 0, superseded_ids: [] },
    },
  });
  const cleanDir = createFixtureRepo(t, fullModeTree({ 'docs/engineering/rfc-index.json': `${JSON.stringify(cleanIdx, null, 2)}\n` }));
  assert.equal(runSync(cleanDir, { check: false }).ok, true, 'clean canonical domain key and rfc/file must pass sync');

  const validStats = { active: 1, active_ranges: ['001'], superseded: 0, superseded_ids: [] };
  const badCases: readonly [string, Record<string, unknown>, RegExp, RegExp, readonly string[]][] = [
    [
      'entry.rfc with bidi U+202E',
      { rfc: '0002\u202Ehostile-rfc', file: 'rfcs/0002-extra.md', status: 'Proposed', requirements_by_domain: {} },
      /rfcs\[\d+\].*rfc|\brfc\b/i,
      /disallowed|code point|invalid|malformed|format/i,
      ['hostile-rfc'],
    ],
    [
      'entry.rfc with zero-width U+200B',
      { rfc: '00\u200B02', file: 'rfcs/0002-extra.md', status: 'Proposed', requirements_by_domain: {} },
      /rfcs\[\d+\].*rfc|\brfc\b/i,
      /disallowed|code point|invalid|malformed|format/i,
      [],
    ],
    [
      'entry.rfc with ESC U+001B',
      { rfc: '0002\x1B', file: 'rfcs/0002-extra.md', status: 'Proposed', requirements_by_domain: {} },
      /rfcs\[\d+\].*rfc|\brfc\b/i,
      /disallowed|code point|invalid|malformed|format/i,
      [],
    ],
    [
      'entry.rfc with newline U+000A',
      { rfc: '00\n02', file: 'rfcs/0002-extra.md', status: 'Proposed', requirements_by_domain: {} },
      /rfcs\[\d+\].*rfc|\brfc\b/i,
      /disallowed|code point|invalid|malformed|format/i,
      [],
    ],
    [
      'entry.file with bidi U+202E',
      { rfc: '0002', file: 'rfcs/0002-hostile-file\u202E.md', status: 'Proposed', requirements_by_domain: {} },
      /rfcs\[\d+\].*file|\bfile\b/i,
      /disallowed|code point|invalid|malformed/i,
      ['hostile-file'],
    ],
    [
      'entry.file with zero-width U+200B',
      { rfc: '0002', file: 'rfcs/\u200B0002-extra.md', status: 'Proposed', requirements_by_domain: {} },
      /rfcs\[\d+\].*file|\bfile\b/i,
      /disallowed|code point|invalid|malformed/i,
      [],
    ],
    [
      'entry.file with ESC U+001B',
      { rfc: '0002', file: 'rfcs/0002-\x1Bextra.md', status: 'Proposed', requirements_by_domain: {} },
      /rfcs\[\d+\].*file|\bfile\b/i,
      /disallowed|code point|invalid|malformed/i,
      [],
    ],
    [
      'entry.file with newline U+000A',
      { rfc: '0002', file: 'rfcs/0002-\nextra.md', status: 'Proposed', requirements_by_domain: {} },
      /rfcs\[\d+\].*file|\bfile\b/i,
      /disallowed|code point|invalid|malformed/i,
      [],
    ],
    [
      'rawArea with bidi U+202E',
      { rfc: '0002', file: 'rfcs/0002-extra.md', status: 'Proposed', requirements_by_domain: { 'TST\u202Ehostile-area': validStats } },
      /requirements_by_domain|domain|area/i,
      /disallowed|code point|canonical|uppercase|domain|invalid|malformed/i,
      ['hostile-area'],
    ],
    [
      'rawArea with zero-width U+200B',
      { rfc: '0002', file: 'rfcs/0002-extra.md', status: 'Proposed', requirements_by_domain: { 'T\u200BST': validStats } },
      /requirements_by_domain|domain|area/i,
      /disallowed|code point|canonical|uppercase|domain|invalid|malformed/i,
      [],
    ],
    [
      'rawArea with ESC U+001B',
      { rfc: '0002', file: 'rfcs/0002-extra.md', status: 'Proposed', requirements_by_domain: { 'TST\x1B': validStats } },
      /requirements_by_domain|domain|area/i,
      /disallowed|code point|canonical|uppercase|domain|invalid|malformed/i,
      [],
    ],
    [
      'rawArea with newline U+000A',
      { rfc: '0002', file: 'rfcs/0002-extra.md', status: 'Proposed', requirements_by_domain: { 'T\nST': validStats } },
      /requirements_by_domain|domain|area/i,
      /disallowed|code point|canonical|uppercase|domain|invalid|malformed/i,
      [],
    ],
    [
      'non-canonical lowercase domain key gov',
      { rfc: '0002', file: 'rfcs/0002-extra.md', status: 'Proposed', requirements_by_domain: { gov: validStats } },
      /requirements_by_domain|domain|area/i,
      /canonical|uppercase|A-Z|domain|invalid|malformed/i,
      [],
    ],
    [
      'non-canonical hyphenated domain key GOV-1',
      { rfc: '0002', file: 'rfcs/0002-extra.md', status: 'Proposed', requirements_by_domain: { 'GOV-1': validStats } },
      /requirements_by_domain|domain|area/i,
      /canonical|uppercase|A-Z|domain|invalid|malformed/i,
      [],
    ],
    [
      'non-canonical empty domain key',
      { rfc: '0002', file: 'rfcs/0002-extra.md', status: 'Proposed', requirements_by_domain: { '': validStats } },
      /requirements_by_domain|domain|area/i,
      /canonical|uppercase|A-Z|empty|domain|invalid|malformed/i,
      [],
    ],
    [
      'non-canonical hostile domain key outside /^[A-Z]+$/',
      { rfc: '0002', file: 'rfcs/0002-extra.md', status: 'Proposed', requirements_by_domain: { bad_hostile_domain: validStats } },
      /requirements_by_domain|domain|area/i,
      /canonical|uppercase|A-Z|domain|invalid|malformed/i,
      ['bad_hostile_domain'],
    ],
  ];

  for (const [label, badEntry, expectedField, expectedReason, forbiddenEchoes] of badCases) {
    const idx = baseIndex();
    idx.rfcs.push(badEntry);
    assertRfcIndexRejected(
      t,
      label,
      fullModeTree({ 'docs/engineering/rfc-index.json': `${JSON.stringify(idx, null, 2)}\n` }),
      expectedField,
      expectedReason,
      forbiddenEchoes,
    );
  }
});

test('REQ-GOV-070 rejects schemaVersion 1 rfc-index.json entries missing required requirements_by_domain, active_ranges, or superseded_ids fields', (t) => {
  const baseIndex = () => JSON.parse(makeFixtureRfcIndex(false)) as { schemaVersion: number; rfcs: Record<string, unknown>[] };

  // Positive control: complete schemaVersion 1 entry passes cleanly.
  const okDir = createFixtureRepo(t, fullModeTree());
  assert.equal(runSync(okDir, { check: false }).ok, true, 'complete schemaVersion 1 rfc-index.json must pass sync');

  const missingFieldCases: readonly [string, Record<string, unknown>, RegExp, RegExp][] = [
    [
      'missing requirements_by_domain on schemaVersion 1 entry',
      { rfc: '0002', file: 'rfcs/0002-extra.md', status: 'Proposed' },
      /requirements_by_domain/i,
      /missing|required|expected|object|invalid|malformed/i,
    ],
    [
      'missing active_ranges in domain stats',
      {
        rfc: '0002',
        file: 'rfcs/0002-extra.md',
        status: 'Proposed',
        requirements_by_domain: { TST: { active: 0, superseded: 0, superseded_ids: [] } },
      },
      /active_ranges/i,
      /missing|required|expected|array|invalid|malformed/i,
    ],
    [
      'missing superseded_ids in domain stats',
      {
        rfc: '0002',
        file: 'rfcs/0002-extra.md',
        status: 'Proposed',
        requirements_by_domain: { TST: { active: 1, active_ranges: ['001'], superseded: 0 } },
      },
      /superseded_ids/i,
      /missing|required|expected|array|invalid|malformed/i,
    ],
  ];

  for (const [label, badEntry, expectedField, expectedReason] of missingFieldCases) {
    const idx = baseIndex();
    idx.rfcs.push(badEntry);
    assertRfcIndexRejected(t, label, fullModeTree({ 'docs/engineering/rfc-index.json': `${JSON.stringify(idx, null, 2)}\n` }), expectedField, expectedReason);
  }

  // Real CLI --check wiring on synced repo after dropping requirements_by_domain.
  const cliDir = createFixtureRepo(t, fullModeTree());
  assert.equal(runSync(cliDir, { check: false }).ok, true);
  assert.equal(runCli(['--check', '--root', cliDir]).status, 0);
  const badCliIdx = baseIndex();
  badCliIdx.rfcs.push({ rfc: '0002', file: 'rfcs/0002-extra.md', status: 'Proposed' });
  fs.writeFileSync(path.join(cliDir, 'docs/engineering/rfc-index.json'), `${JSON.stringify(badCliIdx, null, 2)}\n`, 'utf8');
  const cliRes = runCli(['--check', '--root', cliDir]);
  assert.notEqual(cliRes.status, 0, 'CLI --check must exit non-zero when requirements_by_domain is missing');
  const cliOut = `${cliRes.stdout}${cliRes.stderr}`;
  assert.match(cliOut, /REQ-GOV-070/);
  assert.match(cliOut, /requirements_by_domain/);
  assert.match(cliOut, /governance:sync/);
  assert.equal(cliOut.includes(cliDir), false);
  assert.equal(hasDisallowedCodePointPerLine(cliOut), false);
});

test('REQ-GOV-070 rejects corrupted oversized active_ranges spans in rfc-index.json fail-closed while allowing normal spans', (t) => {
  const baseIndex = () => JSON.parse(makeFixtureRfcIndex(false)) as { schemaVersion: number; rfcs: Record<string, unknown>[] };

  // Positive control: normal 400-ID active_ranges span succeeds cleanly.
  const normalIdx = baseIndex();
  normalIdx.rfcs.push({
    rfc: '0002',
    file: 'rfcs/0002-extra.md',
    status: 'Proposed',
    requirements_by_domain: {
      FOO: { active: 400, active_ranges: ['001..400'], superseded: 0, superseded_ids: [] },
    },
  });
  const normalDir = createFixtureRepo(t, fullModeTree({ 'docs/engineering/rfc-index.json': `${JSON.stringify(normalIdx, null, 2)}\n` }));
  const normalRes = runSync(normalDir, { check: false });
  assert.equal(normalRes.ok, true, `normal active_ranges span 001..400 must pass sync; errors:\n${normalRes.errors.join('\n')}`);

  // Negative control: corrupted oversized span 001..50000 (safe from OOM while exceeding fail-closed cap) fails closed with actionable REQ-GOV-070 diagnostic.
  const hugeIdx = baseIndex();
  hugeIdx.rfcs.push({
    rfc: '0002',
    file: 'rfcs/0002-extra.md',
    status: 'Proposed',
    requirements_by_domain: {
      FOO: { active: 50_000, active_ranges: ['001..50000'], superseded: 0, superseded_ids: [] },
    },
  });
  assertRfcIndexRejected(
    t,
    'oversized active_ranges span 001..50000',
    fullModeTree({ 'docs/engineering/rfc-index.json': `${JSON.stringify(hugeIdx, null, 2)}\n` }),
    /active_ranges|FOO|001\.\.50000/i,
    /span|exceed|cap|limit|large|max|bound|wide/i,
  );

  // Real CLI --check wiring on synced repo after planting oversized active_ranges span.
  const cliDir = createFixtureRepo(t, fullModeTree());
  assert.equal(runSync(cliDir, { check: false }).ok, true);
  assert.equal(runCli(['--check', '--root', cliDir]).status, 0);
  fs.writeFileSync(path.join(cliDir, 'docs/engineering/rfc-index.json'), `${JSON.stringify(hugeIdx, null, 2)}\n`, 'utf8');
  const cliRes = runCli(['--check', '--root', cliDir]);
  assert.notEqual(cliRes.status, 0, 'CLI --check must exit non-zero on corrupted oversized active_ranges span');
  const cliOut = `${cliRes.stdout}${cliRes.stderr}`;
  assert.match(cliOut, /REQ-GOV-070/);
  assert.match(cliOut, /docs\/engineering\/rfc-index\.json/);
  assert.match(cliOut, /active_ranges|FOO|001\.\.50000/i);
  assert.match(cliOut, /span|exceed|cap|limit|large|max|bound|wide/i);
  assert.match(cliOut, /governance:sync/);
  assert.equal(cliOut.includes(cliDir), false);
  assert.equal(hasDisallowedCodePointPerLine(cliOut), false);
});

// RFC-0042 REQ-HOK-605 & REQ-HOK-606: Antigravity issue-preflight PreToolUse shell + MCP matcher generation

test('REQ-HOK-605 REQ-HOK-606 runSync emits issue-preflight.ts --via agy under viewsesh-harness.PreToolUse with shell and MCP matchers and --check catches drift', (t) => {
  const dir = createFixtureRepo(t, baseTree());
  const r = runSync(dir, { check: false });
  assert.equal(r.ok, true, `expected sync to succeed; errors: ${r.errors.join('\n')}`);

  const parsed = JSON.parse(readRel(dir, '.agents/hooks.json')) as {
    'viewsesh-harness': {
      PreToolUse: Array<{ matcher: string; hooks: Array<{ type: string; command: string; timeout: number }> }>;
    };
  };
  const preEntries = parsed['viewsesh-harness'].PreToolUse;
  const issueEntry = preEntries.find((entry) => entry.hooks.some((h) => h.command.includes('issue-preflight.ts')));
  assert.ok(issueEntry !== undefined, 'viewsesh-harness.PreToolUse must include an issue-preflight.ts entry');
  assert.equal(issueEntry.matcher, 'run_command|call_mcp_tool|mcp_.*', 'issue-preflight matcher must cover shell and lazy/eager MCP tools');
  assert.deepEqual(issueEntry.hooks, [
    {
      type: 'command',
      command: 'node ../tools/agent-hooks/src/issue-preflight.ts --via agy',
      timeout: 15,
    },
  ]);

  assert.equal(runSync(dir, { check: true }).ok, true, '--check passes right after sync');

  const drifted = structuredClone(parsed);
  drifted['viewsesh-harness'].PreToolUse = drifted['viewsesh-harness'].PreToolUse.filter(
    (entry) => !entry.hooks.some((h) => h.command.includes('issue-preflight.ts')),
  );
  fs.writeFileSync(path.join(dir, '.agents/hooks.json'), `${JSON.stringify(drifted, null, 2)}\n`, 'utf8');
  const removedCheck = runSync(dir, { check: true });
  assert.equal(removedCheck.ok, false, '--check must fail when issue-preflight.ts is removed from .agents/hooks.json');
  assert.ok(removedCheck.errors.join('\n').includes('.agents/hooks.json'), 'drift error names .agents/hooks.json');

  const narrowed = structuredClone(parsed);
  const narrowTarget = narrowed['viewsesh-harness'].PreToolUse.find((entry) => entry.hooks.some((h) => h.command.includes('issue-preflight.ts')));
  assert.ok(narrowTarget !== undefined);
  narrowTarget.matcher = 'run_command';
  fs.writeFileSync(path.join(dir, '.agents/hooks.json'), `${JSON.stringify(narrowed, null, 2)}\n`, 'utf8');
  const narrowedCheck = runSync(dir, { check: true });
  assert.equal(narrowedCheck.ok, false, '--check must fail when MCP matchers are dropped from issue-preflight.ts');
  assert.ok(narrowedCheck.errors.join('\n').includes('.agents/hooks.json'), 'narrowed matcher error names .agents/hooks.json');
});

// D1062-007 (#452): compliance-verifier context profile, four-harness sync,
// root AGENTS.md context-dedup & npm run rfc guidance, and deployed-rule checks

test('REQ-HRN-250 REQ-HRN-253 requires compliance-verifier profile in full mode, indexes it in context-profiles.md with bounded read-full, and reports a total over its budget without failing', (t) => {
  // Negative control 1 (REQ-HRN-250): removing compliance-verifier profile fails sync and real CLI --check
  const missingDir = createFixtureRepo(t, fullProfilesTree());
  fs.rmSync(path.join(missingDir, 'agents/profiles/compliance-verifier.md'), { force: true });

  const missingSync = runSync(missingDir, { check: false });
  assertFail(missingSync, 'missing compliance-verifier profile', [
    'REQ-HRN-250',
    'agents/profiles/compliance-verifier.md',
    'compliance-verifier',
    'npm run agents:sync',
  ]);

  const missingCli = runCli(['--check', '--root', missingDir]);
  assert.notEqual(missingCli.status, 0, 'CLI --check must exit non-zero when agents/profiles/compliance-verifier.md is missing');
  const missingCliOut = `${missingCli.stdout}${missingCli.stderr}`;
  assert.ok(missingCliOut.includes('REQ-HRN-250'), `CLI --check must cite REQ-HRN-250; got:\n${missingCliOut}`);
  assert.ok(
    missingCliOut.includes('agents/profiles/compliance-verifier.md'),
    `CLI --check must name agents/profiles/compliance-verifier.md; got:\n${missingCliOut}`,
  );
  assert.ok(missingCliOut.includes('npm run agents:sync'), `CLI --check must name npm run agents:sync; got:\n${missingCliOut}`);
  assert.equal(missingCliOut.includes(missingDir), false, 'CLI --check error must not leak absolute temp dir');

  // Positive control (REQ-HRN-253): compliance-verifier profile syncs cleanly and appears in docs/engineering/context-profiles.md
  const validDir = createFixtureRepo(
    t,
    fullProfilesTree({
      'docs/engineering/active-decisions.md': '# Active decisions\n',
      'agents/profiles/compliance-verifier.md': makeProfile(
        'compliance-verifier',
        ['{diff}'],
        ['docs/engineering/active-decisions.md', 'docs/decisions.md', 'rfcs/README.md'],
        240000,
        '# Context profile: compliance-verifier\n\nVerify loaded principles and search decisions on demand.\n',
      ),
    }),
  );

  const validSync = runSync(validDir, { check: false });
  assert.equal(validSync.ok, true, `expected full-mode sync with compliance-verifier profile to pass; errors:\n${validSync.errors.join('\n')}`);
  const validCheck = runSync(validDir, { check: true });
  assert.equal(validCheck.ok, true, `expected --check with compliance-verifier profile to pass; errors:\n${validCheck.errors.join('\n')}`);
  const validCli = runCli(['--check', '--root', validDir]);
  assert.equal(validCli.status, 0, `expected CLI --check exit 0; stdout:\n${validCli.stdout}\nstderr:\n${validCli.stderr}`);

  const cpDoc = readRel(validDir, 'docs/engineering/context-profiles.md').replace(/\r\n/g, '\n');
  const cpSummary = cpDoc.slice(0, cpDoc.indexOf('\n## '));
  assert.match(
    cpSummary,
    /^\|\s*`compliance-verifier`\s*\|\s*0\s*\|\s*240000\s*\|\s*240000\s*\|\s*\{diff\}\s*\|$/m,
    `context-profiles.md summary must list compliance-verifier with 0 fixed read-full, 240000 budget, 240000 room, and {diff}; got:\n${cpSummary}`,
  );

  const cvSecStart = cpDoc.indexOf('\n## compliance-verifier\n');
  assert.ok(cvSecStart !== -1, 'context-profiles.md must contain a ## compliance-verifier section');
  const cvSecNext = cpDoc.indexOf('\n## ', cvSecStart + 24);
  const cvSection = cvSecNext === -1 ? cpDoc.slice(cvSecStart) : cpDoc.slice(cvSecStart, cvSecNext);
  assert.match(
    cvSection,
    /Search on demand:[\s\S]*`docs\/engineering\/active-decisions\.md`[\s\S]*`docs\/decisions\.md`/,
    `## compliance-verifier section must list active-decisions.md and docs/decisions.md under Search on demand; got:\n${cvSection}`,
  );
  assert.ok(
    cvSection.includes('Read-in-full total: 0 chars | Budget: 240000 chars | Room: 240000 chars'),
    `## compliance-verifier section must state 0 chars total, 240000 budget, 240000 room; got:\n${cvSection}`,
  );

  // Control 2: docs/decisions.md in read-full above the soft budget (REQ-HRN-294) passes sync and CLI --check with one
  // warning line and an ## Overflows row
  const overBudgetDir = createFixtureRepo(
    t,
    fullProfilesTree({
      'agents/profiles/compliance-verifier.md': makeProfile(
        'compliance-verifier',
        ['{diff}', 'docs/decisions.md'],
        ['rfcs/README.md'],
        FIXTURE_DECISIONS.length - 1,
        '# Context profile: compliance-verifier\n\nVerify loaded principles.\n',
      ),
    }),
  );

  assertWarn(runSync(overBudgetDir, { check: false }), 'compliance-verifier over its soft budget', [
    'REQ-HRN-294',
    'compliance-verifier',
    String(FIXTURE_DECISIONS.length),
    /supplements/i,
  ]);
  const overCli = runCli(['--check', '--root', overBudgetDir]);
  assert.equal(overCli.status, 0, `CLI --check must exit 0 when compliance-verifier is over its soft budget; stderr:\n${overCli.stderr}`);
  const overCliOut = `${overCli.stdout}${overCli.stderr}`;
  assert.ok(overCliOut.includes('REQ-HRN-294'), `CLI --check must cite REQ-HRN-294; got:\n${overCliOut}`);
  assert.ok(overCliOut.includes('compliance-verifier'), `CLI --check must name compliance-verifier; got:\n${overCliOut}`);
  assert.match(
    readRel(overBudgetDir, 'docs/engineering/context-profiles.md'),
    new RegExp(
      `^\\|\\s*\`compliance-verifier\`\\s*\\|\\s*${FIXTURE_DECISIONS.length}\\s*\\|\\s*${FIXTURE_DECISIONS.length - 1}\\s*\\|\\s*1\\s*\\|\\s*none\\s*\\|$`,
      'm',
    ),
    'context-profiles.md ## Overflows must hold a compliance-verifier row with its total',
  );
  assert.ok(overCliOut.includes(String(FIXTURE_DECISIONS.length)), `CLI --check must print counted char length; got:\n${overCliOut}`);
  assert.equal(overCliOut.includes(overBudgetDir), false, 'CLI --check warning must not leak absolute temp dir');
});

test('REQ-HRN-188 REQ-HRN-189 REQ-HRN-283 embeds compliance-verifier profile body across all four generated harness subagents and fails --check on omitted profile body', (t) => {
  const codexConfig = fs.readFileSync(path.join(REPO_ROOT, 'agents/codex.json'), 'utf8');
  const dir = createFixtureRepo(
    t,
    baseTree({
      'agents/profiles/compliance-verifier.md': makeProfile(
        'compliance-verifier',
        ['{diff}'],
        ['docs/decisions.md'],
        240000,
        '# Context profile: compliance-verifier\n\nUse npm run --silent rfc and targeted D* search.\n',
      ),
      'agents/codex.json': codexConfig,
    }),
  );

  const syncRes = runSync(dir, { check: false });
  assert.equal(syncRes.ok, true, `expected sync to succeed; errors:\n${syncRes.errors.join('\n')}`);
  const checkRes = runSync(dir, { check: true });
  assert.equal(checkRes.ok, true, `expected --check to pass after sync; errors:\n${checkRes.errors.join('\n')}`);

  const promptMarker = 'Verify compliance with RFCs, settled decisions and design principles.';
  const profileHeading = '## Context profile: compliance-verifier';
  const profileBodyLine = 'Use npm run --silent rfc and targeted D* search.';

  const mdTargets: readonly [string, RegExp][] = [
    [
      '.agents/agents/compliance-verifier.md',
      /^---\nname: compliance-verifier\ndescription: .+\nmodel: inherit\ntools: \[read_file, write_file, edit_file, grep_search, run_command, invoke_subagent, send_message, run_workflow\]\n---\n/,
    ],
    ['.claude/agents/compliance-verifier.md', /^---\nname: compliance-verifier\ndescription: .+\nmodel: opus\n---\n/],
    ['.cursor/agents/compliance-verifier.md', /^---\nname: compliance-verifier\ndescription: .+\nreadonly: false\n---\n/],
  ];

  for (const [rel, frontmatterRe] of mdTargets) {
    assert.equal(fs.existsSync(path.join(dir, rel)), true, `${rel} must be generated`);
    const raw = readRel(dir, rel).replace(/\r\n/g, '\n');
    assert.match(raw, frontmatterRe, `${rel} must preserve expected frontmatter`);
    const body = raw.slice(raw.indexOf('\n---\n') + 5);
    const promptIdx = body.indexOf(promptMarker);
    const profileIdx = body.indexOf(profileHeading);
    assert.ok(promptIdx !== -1, `${rel} must retain prompt body`);
    assert.ok(profileIdx !== -1, `${rel} must embed demoted "${profileHeading}"`);
    assert.ok(profileIdx > promptIdx, `${rel} must embed profile body after prompt body`);
    assert.ok(body.includes(profileBodyLine), `${rel} must embed profile body instructions`);
    assert.equal((body.match(/^# /gm) ?? []).length, 1, `${rel} must keep a single H1 heading after demotion`);
    assert.equal(raw.includes('budget: 240000'), false, `${rel} must strip profile YAML frontmatter`);
  }

  // Codex TOML subagent
  const codexRel = '.codex/agents/compliance-verifier.toml';
  assert.equal(fs.existsSync(path.join(dir, codexRel)), true, `${codexRel} must be generated`);
  const codexRaw = readRel(dir, codexRel).replace(/\r\n/g, '\n');
  assert.ok(codexRaw.includes('name = "compliance-verifier"'), `${codexRel} must set name`);
  const instrMatch = /^developer_instructions = ("(?:[^"\\]|\\.)*")$/m.exec(codexRaw);
  assert.ok(instrMatch !== null, `${codexRel} must set developer_instructions`);
  const decodedInstr = JSON.parse(instrMatch[1]) as string;
  assert.ok(decodedInstr.includes(promptMarker), `${codexRel} must retain prompt body`);
  assert.ok(decodedInstr.includes(profileHeading), `${codexRel} must embed "${profileHeading}"`);
  assert.ok(decodedInstr.indexOf(profileHeading) > decodedInstr.indexOf(promptMarker), `${codexRel} must embed profile body after prompt body`);
  assert.ok(decodedInstr.includes(profileBodyLine), `${codexRel} must embed profile body instructions`);
  assert.equal((decodedInstr.match(/^# /gm) ?? []).length, 1, `${codexRel} must keep a single H1 heading`);
  assert.equal(decodedInstr.includes('budget: 240000'), false, `${codexRel} must strip profile YAML frontmatter`);

  // Negative control (REQ-HRN-283): stripping the embedded profile body from each of the 4 generated files fails --check and CLI
  for (const [rel] of mdTargets) {
    const abs = path.join(dir, rel);
    const original = fs.readFileSync(abs, 'utf8');
    const cutIdx = original.indexOf(profileHeading);
    assert.ok(cutIdx !== -1, `${rel} must contain "${profileHeading}" before stripping`);
    fs.writeFileSync(abs, `${original.slice(0, cutIdx).trimEnd()}\n`, 'utf8');
    assertFail(runSync(dir, { check: true }), `omitted profile body in ${rel}`, ['REQ-HRN-283', rel, 'npm run agents:sync']);
    const cliFail = runCli(['--check', '--root', dir]);
    assert.notEqual(cliFail.status, 0, `CLI --check must exit non-zero when profile body is stripped from ${rel}`);
    const cliOut = `${cliFail.stdout}${cliFail.stderr}`;
    assert.ok(cliOut.includes('REQ-HRN-283') && cliOut.includes(rel) && cliOut.includes('npm run agents:sync'), `CLI --check output:\n${cliOut}`);
    assert.equal(cliOut.includes(dir), false, `CLI --check error for ${rel} must not leak absolute temp dir`);
    fs.writeFileSync(abs, original, 'utf8');
  }

  // Negative control for Codex TOML subagent
  const codexAbs = path.join(dir, codexRel);
  const originalCodex = fs.readFileSync(codexAbs, 'utf8');
  const strippedBody = `${decodedInstr.slice(0, decodedInstr.indexOf(profileHeading)).trimEnd()}\n`;
  const mutatedCodex = originalCodex.replace(/^developer_instructions = .*$/m, `developer_instructions = ${JSON.stringify(strippedBody)}`);
  fs.writeFileSync(codexAbs, mutatedCodex, 'utf8');
  assertFail(runSync(dir, { check: true }), `omitted profile body in ${codexRel}`, ['REQ-HRN-283', codexRel, 'npm run agents:sync']);
  const codexCliFail = runCli(['--check', '--root', dir]);
  assert.notEqual(codexCliFail.status, 0, `CLI --check must exit non-zero when profile body is stripped from ${codexRel}`);
  const codexCliOut = `${codexCliFail.stdout}${codexCliFail.stderr}`;
  assert.ok(
    codexCliOut.includes('REQ-HRN-283') && codexCliOut.includes(codexRel) && codexCliOut.includes('npm run agents:sync'),
    `CLI --check output:\n${codexCliOut}`,
  );
  assert.equal(codexCliOut.includes(dir), false, `CLI --check error for ${codexRel} must not leak absolute temp dir`);
  fs.writeFileSync(codexAbs, originalCodex, 'utf8');
  assert.equal(runSync(dir, { check: true }).ok, true, '--check passes again after restoring all 4 files');
});

test('REQ-HRN-268 REQ-HRN-289 environment: live repo AGENTS.md, compliance-verifier profile, and role prompts enforce context-dedup, npm run rfc, deployed-rule verification, and always-loaded budgets', () => {
  const extractH2Section = (md: string, heading: string): string | undefined => {
    const norm = md.replace(/\r\n/g, '\n');
    const needle = `\n## ${heading}\n`;
    const start = norm.indexOf(needle);
    if (start === -1) return undefined;
    const next = norm.indexOf('\n## ', start + needle.length);
    return next === -1 ? norm.slice(start + 1) : norm.slice(start + 1, next);
  };

  const extractReadSection = (md: string): string | undefined => {
    const norm = md.replace(/\r\n/g, '\n');
    const m = /^## Read (?:first|before writing)\b[^\n]*$/m.exec(norm);
    if (m === null) return undefined;
    const afterHeading = m.index + m[0].length;
    const nextH2 = norm.indexOf('\n## ', afterHeading);
    return nextH2 === -1 ? norm.slice(m.index) : norm.slice(m.index, nextH2);
  };

  const stripFrontmatterAndFences = (md: string): string => {
    const lines = md.replace(/\r\n/g, '\n').split('\n');
    let start = 0;
    if (lines[0] === '---') {
      const endFm = lines.indexOf('---', 1);
      if (endFm !== -1) start = endFm + 1;
    }
    const kept: string[] = [];
    let fence: string | undefined;
    for (let i = start; i < lines.length; i += 1) {
      const line = lines[i];
      const fm = /^\s*(`{3,}|~{3,})/.exec(line);
      if (fm !== null) {
        const marker = fm[1][0];
        if (fence === undefined) fence = marker;
        else if (fence === marker) fence = undefined;
        continue;
      }
      if (fence === undefined) kept.push(line);
    }
    return kept.join('\n');
  };

  const splitSentences = (text: string): string[] =>
    text
      .replace(/\s+/g, ' ')
      .split(/(?<!\be\.g)(?<!\bi\.e)(?<!\bvs)(?<!\betc)(?<=[.!?])\s+(?=[A-Z0-9`[(])/)
      .map((s) => s.trim())
      .filter(Boolean);

  const splitClauses = (text: string): string[] => splitSentences(text).flatMap((sentence) => sentence.split(/;\s+/));

  const CONDITIONAL_CANONICAL_EDIT_RE = /\bonly\s+when\b.*\b(?:edit(?:ing|s)?|audit(?:ing|s)?|modify(?:ing)?)\b/i;
  const DEPLOYED_RULE_LOAD_RE = /\b(?:load|read|open)\s+[^.!?;]{0,40}\.agents\/rules\/design-principles\.md/i;
  const ANY_PRINCIPLES_LINK_RE = /\[[^\]]*\]\([^)]*docs\/design-principles\.md[^)]*\)/i;
  const TARGETED_DECISIONS_RE = /(?:look\s+up|search|targeted)[^.!?;]{0,160}(?:active-decisions\.md|docs\/decisions\.md|\bD\*)/i;

  // 1. Root AGENTS.md line count, scoped ## Read before working checks, and ## Commands npm run --silent rfc entry
  const agentsMd = readRel(REPO_ROOT, 'AGENTS.md').replace(/\r\n/g, '\n');
  const agentsLines = agentsMd.trimEnd().split('\n');
  assert.ok(agentsLines.length <= 150, `root AGENTS.md must stay <= 150 lines; got ${agentsLines.length}`);

  const readBeforeSec = extractH2Section(agentsMd, 'Read before working');
  assert.ok(readBeforeSec !== undefined, 'root AGENTS.md must contain ## Read before working');
  const readBeforeNorm = readBeforeSec.replace(/\s+/g, ' ');
  assert.match(
    readBeforeNorm,
    /already loaded in context/i,
    'AGENTS.md ## Read before working must instruct checking whether a file is already loaded in context',
  );
  assert.match(readBeforeNorm, /\bD1062-007\b/, 'AGENTS.md ## Read before working must cite D1062-007');
  assert.match(
    readBeforeNorm,
    /(?:before\s+(?:re-?reading|reading|loading)|re-?read(?:ing)?\s+(?:it\s+)?(?:from\s+disk|only\s+when))/i,
    'AGENTS.md ## Read before working must guard disk re-reads when already loaded in context',
  );
  assert.match(
    readBeforeNorm,
    /(?:diff|worktree)[^.!?;]{0,80}(?:modif|chang|edit)|(?:modif|chang|edit)[^.!?;]{0,80}(?:diff|worktree)/i,
    'AGENTS.md ## Read before working must document the re-read exception when the target diff or worktree modifies the file',
  );
  assert.match(
    readBeforeNorm,
    /base(?:[-\s]commit|\s+revision|>)/i,
    'AGENTS.md ## Read before working must document the re-read exception for base-commit review rules',
  );
  assert.ok(readBeforeNorm.includes('npm run --silent rfc'), 'AGENTS.md ## Read before working must document npm run --silent rfc');
  for (const flag of ['--toc', '--section', '--req', '--reqs --active']) {
    assert.ok(readBeforeNorm.includes(flag), `AGENTS.md ## Read before working must document "${flag}" for npm run --silent rfc`);
  }

  const commandsSec = extractH2Section(agentsMd, 'Commands');
  assert.ok(commandsSec !== undefined, 'root AGENTS.md must contain ## Commands');
  assert.ok(commandsSec.includes('npm run --silent rfc'), 'AGENTS.md ## Commands must include npm run --silent rfc');

  // 2. Real CLI --check on live repository, always-loaded <= 36,000 chars (REQ-HRN-289), and .agents/rules/design-principles.md <= 24,000 bytes (REQ-HRN-268/276)
  const cli = runCli(['--check', '--root', REPO_ROOT]);
  assert.equal(cli.status, 0, `expected agents:sync --check exit 0 on real repo; stdout:\n${cli.stdout}\nstderr:\n${cli.stderr}`);
  const countsMatch = /Claude Code=(\d+), Cursor=(\d+), Antigravity=(\d+)/.exec(cli.stdout);
  assert.ok(countsMatch !== null, `expected always-loaded char counts in CLI stdout; got:\n${cli.stdout}`);
  for (const [label, rawVal] of [
    ['Claude Code', countsMatch[1]],
    ['Cursor', countsMatch[2]],
    ['Antigravity', countsMatch[3]],
  ] as const) {
    const count = Number.parseInt(rawVal, 10);
    assert.ok(count > 0 && count <= 36_000, `${label} always-loaded chars must be <= 36000 (REQ-HRN-289); got ${count}`);
  }

  const agyPrinciplesAbs = path.join(REPO_ROOT, '.agents/rules/design-principles.md');
  assert.equal(fs.existsSync(agyPrinciplesAbs), true, '.agents/rules/design-principles.md must exist');
  const agyPrinciplesBytes = fs.readFileSync(agyPrinciplesAbs).byteLength;
  assert.ok(
    agyPrinciplesBytes > 0 && agyPrinciplesBytes <= 24_000,
    `.agents/rules/design-principles.md must stay <= 24000 bytes (REQ-HRN-268, REQ-HRN-276); got ${agyPrinciplesBytes}`,
  );

  // 3. Canonical agents/profiles/compliance-verifier.md (frontmatter + concrete reading instructions), context-profiles.md row, and 4 synced subagents
  const profileAbs = path.join(REPO_ROOT, 'agents/profiles/compliance-verifier.md');
  assert.equal(fs.existsSync(profileAbs), true, 'agents/profiles/compliance-verifier.md must exist');
  const profileRaw = fs.readFileSync(profileAbs, 'utf8').replace(/\r\n/g, '\n');
  const fmEnd = profileRaw.indexOf('\n---\n', 4);
  assert.ok(profileRaw.startsWith('---\n') && fmEnd !== -1, 'agents/profiles/compliance-verifier.md must have valid YAML frontmatter');
  assert.match(profileRaw.slice(4, fmEnd), /^profile:\s*compliance-verifier\s*$/m, 'profile frontmatter must set profile: compliance-verifier');
  const readFull = parseYamlFrontmatterList(profileRaw, 'read-full');
  const search = parseYamlFrontmatterList(profileRaw, 'search');
  assert.ok(readFull.includes('{diff}'), 'compliance-verifier read-full must include "{diff}"');
  assert.equal(readFull.includes('docs/engineering/active-decisions.md'), false, 'compliance-verifier read-full must omit active-decisions.md');
  assert.equal(readFull.includes('docs/decisions.md'), false, 'compliance-verifier read-full must omit docs/decisions.md');
  assert.equal(
    readFull.some((entry) => entry.startsWith('rfcs/') || entry.includes('/rfcs/')),
    false,
    `compliance-verifier read-full must omit rfcs/ entries; got: ${readFull.join(', ')}`,
  );
  for (const expectedSearch of ['docs/engineering/active-decisions.md', 'docs/decisions.md', 'rfcs/README.md']) {
    assert.ok(search.includes(expectedSearch), `compliance-verifier search must include ${expectedSearch}; got: ${search.join(', ')}`);
  }

  const profileBody = profileRaw.slice(fmEnd + 5).replace(/^\n+/, '');
  assert.ok(
    profileBody.startsWith('# Context profile: compliance-verifier'),
    `compliance-verifier body must start with "# Context profile: compliance-verifier"; got: ${profileBody.slice(0, 80)}`,
  );
  assert.ok(profileBody.length <= 2_000, `compliance-verifier body must stay <= 2000 chars; got ${profileBody.length}`);

  const profileBodyNorm = profileBody.replace(/\s+/g, ' ');
  assert.ok(profileBodyNorm.includes('npm run --silent rfc'), 'compliance-verifier profile body must instruct npm run --silent rfc');
  assert.ok(
    profileBodyNorm.includes('active-decisions.md') && profileBodyNorm.includes('docs/decisions.md'),
    'compliance-verifier profile body must name active-decisions.md and docs/decisions.md',
  );
  assert.match(
    profileBodyNorm,
    TARGETED_DECISIONS_RE,
    'compliance-verifier profile body must direct targeted decision search on active-decisions.md / docs/decisions.md',
  );
  assert.match(profileBodyNorm, /\bD1062-007\b/, 'compliance-verifier profile body must cite D1062-007');
  assert.ok(
    splitSentences(profileBodyNorm).some(
      (s) => /\bverif(?:y|ying)\b/i.test(s) && s.includes('.agents/rules/design-principles.md') && /\bloaded\b/i.test(s) && /\bcontext\b/i.test(s),
    ),
    'compliance-verifier profile body must instruct verifying .agents/rules/design-principles.md is loaded in context',
  );
  assert.ok(
    splitSentences(profileBodyNorm).some((s) => /\bREQ-PRC-009\b/.test(s) && /base(?:[-\s]commit|>)/i.test(s) && /prompt/i.test(s) && /profile/i.test(s)),
    'compliance-verifier profile body must specify base-commit execution when diff modifies the prompt or profile (REQ-PRC-009)',
  );
  assert.doesNotMatch(
    profileBodyNorm,
    ANY_PRINCIPLES_LINK_RE,
    'compliance-verifier profile body must not link docs/design-principles.md as a read directive (D1062-007)',
  );
  assert.doesNotMatch(
    profileBodyNorm,
    DEPLOYED_RULE_LOAD_RE,
    'compliance-verifier profile body must not instruct reading or loading .agents/rules/design-principles.md from disk (D1062-007)',
  );
  for (const clause of splitClauses(profileBodyNorm)) {
    if (clause.includes('docs/design-principles.md')) {
      assert.match(
        clause,
        CONDITIONAL_CANONICAL_EDIT_RE,
        `compliance-verifier profile body may mention docs/design-principles.md only inside an explicit canonical-source edit/audit clause; got: ${clause}`,
      );
    }
  }

  const cpMd = readRel(REPO_ROOT, 'docs/engineering/context-profiles.md').replace(/\r\n/g, '\n');
  const cpSummary = cpMd.slice(0, cpMd.indexOf('\n## '));
  const cvRow = /^\|\s*`compliance-verifier`\s*\|\s*(\d+)\s*\|\s*(\d+)\s*\|\s*(-?\d+)\s*\|/m.exec(cpSummary);
  assert.ok(cvRow !== null, 'docs/engineering/context-profiles.md summary must list `compliance-verifier`');
  assert.equal(Number.parseInt(cvRow[1], 10), 0, `compliance-verifier fixed read-full must be 0; got ${cvRow[1]}`);
  assert.ok(Number.parseInt(cvRow[3], 10) > 0, `compliance-verifier room must be positive; got ${cvRow[3]}`);

  for (const rel of [
    '.agents/agents/compliance-verifier.md',
    '.claude/agents/compliance-verifier.md',
    '.cursor/agents/compliance-verifier.md',
    '.codex/agents/compliance-verifier.toml',
  ]) {
    const abs = path.join(REPO_ROOT, rel);
    assert.equal(fs.existsSync(abs), true, `${rel} must exist`);
    assert.ok(fs.readFileSync(abs, 'utf8').includes('## Context profile: compliance-verifier'), `${rel} must embed ## Context profile: compliance-verifier`);
  }

  // 4. Every agents/prompts/*.md omits design-principles load directives across read sections and full prompt body, and passes REQ-HRN-067 instruction linting
  const { entries: allowEntries, errors: allowErrors } = loadAllowList(REPO_ROOT);
  assert.deepEqual(allowErrors, [], `agents/instructions-allow.json must parse cleanly; got: ${JSON.stringify(allowErrors)}`);

  const profileFindings = checkInstructionText('agents/profiles/compliance-verifier.md', profileRaw, allowEntries);
  assert.deepEqual(
    profileFindings,
    [],
    `agents/profiles/compliance-verifier.md must pass REQ-HRN-067 instruction linting; got: ${JSON.stringify(profileFindings)}`,
  );

  const promptsDir = path.join(REPO_ROOT, 'agents/prompts');
  const promptFiles = fs
    .readdirSync(promptsDir, { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith('.md'))
    .map((e) => e.name)
    .sort();
  assert.ok(promptFiles.length >= 5, `expected >= 5 prompts in agents/prompts/; got ${promptFiles.length}`);

  for (const name of promptFiles) {
    const rel = `agents/prompts/${name}`;
    const content = readRel(REPO_ROOT, rel);
    const findings = checkInstructionText(rel, content, allowEntries);
    assert.deepEqual(findings, [], `${rel} must pass REQ-HRN-067 instruction linting; got: ${JSON.stringify(findings)}`);

    const readSection = extractReadSection(content);
    if (readSection !== undefined) {
      const readNorm = readSection.replace(/\s+/g, ' ');
      assert.doesNotMatch(readNorm, ANY_PRINCIPLES_LINK_RE, `${rel} read section must not link docs/design-principles.md regardless of link label (D1062-007)`);
      assert.doesNotMatch(
        readNorm,
        DEPLOYED_RULE_LOAD_RE,
        `${rel} read section must not command loading or reading .agents/rules/design-principles.md from disk (D1062-007)`,
      );
      for (const clause of splitClauses(readNorm)) {
        if (clause.includes('docs/design-principles.md')) {
          assert.match(
            clause,
            CONDITIONAL_CANONICAL_EDIT_RE,
            `${rel} read section must not command reading/loading docs/design-principles.md outside an explicit canonical-source edit/audit clause; got: ${clause}`,
          );
        }
      }
    }

    // Whole-prompt scan (outside frontmatter, fenced code blocks, and inline version changelog paragraphs)
    const stripped = stripFrontmatterAndFences(content);
    const firstH2 = stripped.indexOf('\n## ');
    const intro = firstH2 === -1 ? stripped : stripped.slice(0, firstH2);
    const rest = firstH2 === -1 ? '' : stripped.slice(firstH2);
    const introNoVersions = intro
      .split(/\n{2,}/)
      .filter((para) => !/^v\d+\.\d+\s+\(\d{4}-\d{2}-\d{2}\b/.test(para.trim()))
      .join('\n\n');
    const promptBodyNorm = `${introNoVersions}${rest}`.replace(/\s+/g, ' ');
    assert.doesNotMatch(
      promptBodyNorm,
      /\b(?:read|load|open)\s+(?:in\s+full\s+)?(?:the\s+)?(?:deployed\s+)?(?:rule\s+)?(?:\[[^\]]*\]\([^)]*design-principles\.md[^)]*\)|`?\.agents\/rules\/design-principles\.md`?)/i,
      `${rel} body must not instruct reading or loading design-principles from disk (D1062-007)`,
    );
    for (const clause of splitClauses(promptBodyNorm)) {
      if (/\b(?:read|load|open)\s+(?:full\s+copies\s+of\s+[^.!?;]{0,120}|in\s+full\s+)?`?docs\/design-principles\.md`?/i.test(clause)) {
        assert.match(
          clause,
          CONDITIONAL_CANONICAL_EDIT_RE,
          `${rel} body must not instruct reading or loading docs/design-principles.md outside an explicit canonical-source edit/audit clause; got: ${clause}`,
        );
      }
    }
  }

  // 5. Critical role prompts verify deployed .agents/rules/design-principles.md is loaded in context without commanding disk reads (D1062-007)
  for (const rel of ['agents/prompts/compliance-verifier.md', 'agents/prompts/rfc-reviewer.md', 'agents/prompts/rfc-writer.md']) {
    const readSection = extractReadSection(readRel(REPO_ROOT, rel));
    assert.ok(readSection !== undefined, `${rel} must contain a ## Read first or ## Read before writing section`);
    const readNorm = readSection.replace(/\s+/g, ' ');
    assert.match(readNorm, /\bD1062-007\b/, `${rel} read section must cite D1062-007`);
    assert.ok(
      splitSentences(readNorm).some(
        (s) => /\bverif(?:y|ying)\b/i.test(s) && s.includes('.agents/rules/design-principles.md') && /\bloaded\b/i.test(s) && /\bcontext\b/i.test(s),
      ),
      `${rel} read section must instruct verifying .agents/rules/design-principles.md is already loaded in context`,
    );
    assert.doesNotMatch(
      readNorm,
      DEPLOYED_RULE_LOAD_RE,
      `${rel} read section must not instruct loading or reading .agents/rules/design-principles.md from disk`,
    );
  }

  // 6. compliance-verifier.md targeted RFC slicing, targeted D* lookup, Round 2+ delta scoping, and REQ-PRC-009 base-commit scope for prompt + profile
  const cvContent = readRel(REPO_ROOT, 'agents/prompts/compliance-verifier.md').replace(/\r\n/g, '\n');
  const cvRead = extractReadSection(cvContent);
  assert.ok(cvRead !== undefined, 'agents/prompts/compliance-verifier.md must have ## Read first');
  const cvReadNorm = cvRead.replace(/\s+/g, ' ');
  assert.ok(cvReadNorm.includes('npm run --silent rfc'), 'compliance-verifier ## Read first must instruct npm run --silent rfc');
  for (const flag of ['--toc', '--section', '--req', '--reqs --active']) {
    assert.ok(cvReadNorm.includes(flag), `compliance-verifier ## Read first must include "${flag}"`);
  }
  assert.ok(
    cvReadNorm.includes('active-decisions.md') && cvReadNorm.includes('docs/decisions.md'),
    'compliance-verifier ## Read first must cite both active-decisions.md and docs/decisions.md',
  );
  assert.match(
    cvReadNorm,
    TARGETED_DECISIONS_RE,
    'compliance-verifier ## Read first must pair targeted/search/look-up guidance with active-decisions.md, docs/decisions.md, or D* IDs',
  );
  assert.match(cvReadNorm, /Round\s*`?2\+`?/i, 'compliance-verifier ## Read first must document Round 2+ delta scoping');
  assert.ok(cvReadNorm.includes('<prior-sha>..<head-sha>'), 'compliance-verifier ## Read first must include <prior-sha>..<head-sha> delta scoping');

  for (const sentence of splitSentences(cvReadNorm)) {
    assert.doesNotMatch(
      sentence,
      /docs\/decisions\.md[\s\S]*\bin\s+full\b|\bin\s+full\b[\s\S]*docs\/decisions\.md/i,
      `compliance-verifier ## Read first must not command reading docs/decisions.md in full; got: ${sentence}`,
    );
    assert.doesNotMatch(
      sentence,
      /active-decisions\.md[\s\S]*\bin\s+full\b|\bin\s+full\b[\s\S]*active-decisions\.md/i,
      `compliance-verifier ## Read first must not command reading active-decisions.md in full; got: ${sentence}`,
    );
    assert.doesNotMatch(
      sentence,
      /\bgoverning\s+RFCs?\b[\s\S]*\bin\s+full\b|\bin\s+full\b[\s\S]*\bgoverning\s+RFCs?\b/i,
      `compliance-verifier ## Read first must not command reading governing RFCs in full; got: ${sentence}`,
    );
  }

  const cvScope = extractH2Section(cvContent, 'Scope and triggers');
  assert.ok(cvScope !== undefined, 'agents/prompts/compliance-verifier.md must have ## Scope and triggers');
  const cvScopeNorm = cvScope.replace(/\s+/g, ' ');
  assert.ok(
    splitSentences(cvScopeNorm).some(
      (s) =>
        /\bREQ-PRC-009\b/.test(s) &&
        /base\s+commit/i.test(s) &&
        /(?:this\s+prompt|agents\/prompts\/compliance-verifier\.md)/i.test(s) &&
        s.includes('agents/profiles/compliance-verifier.md'),
    ),
    `compliance-verifier ## Scope and triggers must require running the base commit copy (REQ-PRC-009) when a change edits both this prompt and agents/profiles/compliance-verifier.md; got:\n${cvScopeNorm}`,
  );
});
