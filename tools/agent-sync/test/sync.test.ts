// Tests for tools/agent-sync (RFC-0005): REQ-HRN-005, 006, 015, 027, 041,
// 265, 268..272, 275, 276, 280, 281. Each fixture repository is created under
// os.tmpdir() and removed after its test.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';
import { runSync } from '../src/sync.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const SYNC_SCRIPT = path.resolve(import.meta.dirname, '..', 'src', 'sync.ts');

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
    ...overrides,
  };
}

function createFixtureRepo(t: TestContext, files: Tree): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-agent-sync-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  for (const [rel, content] of Object.entries(files)) {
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

// REQ-HRN-271 & REQ-HRN-281: generated subagents

test('REQ-HRN-271 generates .agents/agents/{doc-reviewer,code-reviewer,compliance-verifier}.md with model inherit, exact tools, and profile bodies', (t) => {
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
  assert.match(docReviewer, /^---\nname: doc-reviewer\ndescription: .+\nmodel: inherit\ntools: \[read_file, edit_file, run_command, send_message\]\n---\n/);
  assert.ok(docReviewer.includes('Review one Markdown file and return a verdict.'), 'doc-reviewer keeps prompt body');
  assert.ok(docReviewer.includes('## Context profile: doc-reviewer'), 'doc-reviewer appends profile body');
  assert.ok(!docReviewer.includes('budget: 200000'), 'strips profile YAML frontmatter');

  const codeReviewer = readRel(dir, '.agents/agents/code-reviewer.md');
  assert.match(codeReviewer, /^---\nname: code-reviewer\ndescription: .+\nmodel: inherit\ntools: \[read_file, run_command, send_message\]\n---\n/);
  assert.ok(codeReviewer.includes('Review the diff and tests without editing files.'), 'code-reviewer keeps prompt body');
  assert.ok(codeReviewer.includes('## Context profile: code-reviewer'), 'code-reviewer appends profile body');
  assert.ok(!codeReviewer.includes('budget: 120000'), 'strips profile YAML frontmatter');

  const complianceVerifier = readRel(dir, '.agents/agents/compliance-verifier.md');
  assert.match(complianceVerifier, /^---\nname: compliance-verifier\ndescription: .+\nmodel: inherit\ntools: \[read_file, run_command, send_message\]\n---\n/);
  assert.ok(complianceVerifier.includes('Verify compliance with RFCs, settled decisions and design principles.'), 'compliance-verifier keeps prompt body');

  assert.equal(fs.existsSync(path.join(dir, '.agents/agents/rfc-writer.md')), false, 'rfc-writer stays a saved prompt, not a generated subagent');
});

test('REQ-HRN-281 generates read-only compliance-verifier subagents in .claude/agents/ and .cursor/agents/', (t) => {
  const dir = createFixtureRepo(t, baseTree());
  const r = runSync(dir, { check: false });
  assert.equal(r.ok, true, `expected sync to succeed; errors: ${r.errors.join('\n')}`);

  const claude = readRel(dir, '.claude/agents/compliance-verifier.md');
  assert.match(claude, /^---\nname: compliance-verifier\ndescription: .+\nmodel: inherit\ndisallowedTools: \[Edit, Write, NotebookEdit\]\n---\n/);
  assert.ok(claude.includes('Verify compliance with RFCs, settled decisions and design principles.'), 'Claude compliance-verifier keeps prompt body');

  const cursor = readRel(dir, '.cursor/agents/compliance-verifier.md');
  assert.match(cursor, /^---\nname: compliance-verifier\ndescription: .+\nmodel: inherit\nreadonly: true\n---\n/);
  assert.ok(cursor.includes('Verify compliance with RFCs, settled decisions and design principles.'), 'Cursor compliance-verifier keeps prompt body');
});

// REQ-HRN-272: .agents/hooks.json

test('REQ-HRN-272 generates .agents/hooks.json with two named blocks, bare commands, and exact hook structure', (t) => {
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
          matcher: 'read_file|run_command|call_mcp_tool|mcp_.*',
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
      Stop: [
        {
          type: 'command',
          command: 'node ../tools/agent-hooks/src/check-on-stop.ts --via agy',
          timeout: 60,
        },
      ],
    },
  });

  // Every command is bare with no POSIX shell syntax.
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

// REQ-HRN-275: always-loaded 24,000-character soft budget across all three harnesses

function padToLength(prefix: string, targetLen: number): string {
  assert.ok(targetLen >= prefix.length + 1, `target ${targetLen} too small for prefix ${prefix.length}`);
  return `${prefix}${'a'.repeat(targetLen - prefix.length - 1)}\n`;
}

test('REQ-HRN-275 --check passes at exactly 24000 characters and fails at 24001 for Claude Code, Cursor, and Antigravity with counted files and all three remediation actions', (t) => {
  const principlesText = padToLength(
    '# Principles\n\nv1.0 (2026-12-10): ok.\n\nEarlier entries: [design-principles-history.md](design-principles-history.md).\n\n',
    10000,
  );
  // Measure exact generated lengths for Cursor and Antigravity design-principles files
  const probeDir = createFixtureRepo(t, baseTree({ 'docs/design-principles.md': principlesText }));
  assert.equal(runSync(probeDir, { check: false }).ok, true);
  const cursorPrinciplesLen = readRel(probeDir, '.cursor/rules/design-principles.mdc').length;
  const agyPrinciplesLen = readRel(probeDir, '.agents/rules/design-principles.md').length;

  // 1. Exact 24,000 for Cursor (the largest set when CLAUDE.md > 0), with Claude and Antigravity <= 24,000
  {
    const claudeText = padToLength('@AGENTS.md\n', 1000);
    const agentsLen = 24000 - claudeText.length - cursorPrinciplesLen;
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
    const ok24k = runSync(dir, { check: true });
    assert.equal(ok24k.ok, true, `24000 chars must pass; errors: ${ok24k.errors.join('\n')}`);
    assert.equal(ok24k.alwaysLoaded.cursor.total, 24000);

    // Push Cursor to 24,001
    fs.writeFileSync(path.join(dir, 'AGENTS.md'), padToLength('# Guide\n\n', agentsLen + 1), 'utf8');
    const overCursor = runSync(dir, { check: true });
    assert.equal(overCursor.ok, false, '24001 chars for Cursor must fail');
    const msg = overCursor.errors.join('\n');
    assert.ok(msg.includes('REQ-HRN-275'), `cites REQ-HRN-275; got: ${msg}`);
    assert.ok(msg.includes('24001'), `prints total 24001; got: ${msg}`);
    assert.ok(msg.includes('AGENTS.md'), 'lists AGENTS.md');
    assert.ok(msg.includes('CLAUDE.md'), 'lists CLAUDE.md');
    assert.ok(msg.includes('.cursor/rules/design-principles.mdc'), 'lists .cursor/rules/design-principles.mdc');
    assert.ok(msg.includes('agents/rules/'), 'states remediation action 1 (move detail to agents/rules/)');
    assert.match(msg, /trim prose/i, 'states remediation action 2 (trim prose)');
    assert.match(msg, /RFC-0005.*RFC-0014|budget/i, 'states remediation action 3 (justified budget increase in RFC-0005 and RFC-0014)');
  }

  // 2. Claude Code exact 24,000 vs 24,001
  {
    const claudeText = padToLength('@AGENTS.md\n', 1000);
    const agentsExact = 24000 - claudeText.length - principlesText.length;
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
    assert.equal(atLimit.alwaysLoaded.claude.total, 24000, 'Claude Code total is exactly 24000');
    assert.equal(
      atLimit.errors.some((e) => e.includes('Claude Code')),
      false,
      'Claude Code at 24000 does not trigger REQ-HRN-275',
    );

    fs.writeFileSync(path.join(dir, 'AGENTS.md'), padToLength('# Guide\n\n', agentsExact + 1), 'utf8');
    const overClaude = runSync(dir, { check: true });
    assert.equal(overClaude.ok, false, '24001 chars for Claude Code must fail');
    const msg = overClaude.errors.join('\n');
    assert.ok(/Claude Code/i.test(msg), `names Claude Code; got: ${msg}`);
    assert.ok(msg.includes('docs/design-principles.md'), 'lists docs/design-principles.md');
    assert.ok(msg.includes('24001'), 'prints 24001');
  }

  // 3. Antigravity exact 24,000 vs 24,001
  {
    const claudeText = '@AGENTS.md\n';
    const agentsExact = 24000 - agyPrinciplesLen;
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
    assert.equal(atLimit.alwaysLoaded.antigravity.total, 24000, 'Antigravity total is exactly 24000');
    assert.equal(
      atLimit.errors.some((e) => /Antigravity/.test(e)),
      false,
      'Antigravity at 24000 does not trigger REQ-HRN-275',
    );

    fs.writeFileSync(path.join(dir, 'AGENTS.md'), padToLength('# Guide\n\n', agentsExact + 1), 'utf8');
    const overAgy = runSync(dir, { check: true });
    assert.equal(overAgy.ok, false, '24001 chars for Antigravity must fail');
    const msg = overAgy.errors.join('\n');
    assert.ok(/antigravity/i.test(msg), `names Antigravity; got: ${msg}`);
    assert.ok(msg.includes('.agents/rules/design-principles.md'), 'lists .agents/rules/design-principles.md');
    assert.ok(msg.includes('24001'), 'prints 24001');
    assert.ok(msg.includes('agents/rules/'), 'includes remediation 1');
    assert.match(msg, /trim prose/i, 'includes remediation 2');
    assert.match(msg, /RFC-0005.*RFC-0014/i, 'includes remediation 3');
  }
});

// REQ-HRN-276: 24,000-byte per-file cap on generated .agents/rules/*.md

test('REQ-HRN-276 --check passes a generated .agents/rules/*.md at 24000 bytes and fails at 24001 bytes (including multi-byte UTF-8)', (t) => {
  // Use a model_decision area rule so it does not trip the always-loaded 24,000-char budget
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
  assert.match(claudeDoc, /^---\nname: doc-reviewer\ndescription: .+\nmodel: inherit\n---\n/);
  assert.ok(!claudeDoc.includes('disallowedTools:'), 'Claude doc-reviewer edits in place and has no disallowedTools');
  assert.ok(claudeDoc.includes('<!-- Generated from agents/prompts/doc-reviewer.md'), 'Claude doc-reviewer has generated header');
  assert.ok(claudeDoc.includes('Review one Markdown file and return a verdict.'), 'Claude doc-reviewer keeps prompt body');
  assert.ok(claudeDoc.includes('## Context profile: doc-reviewer'), 'Claude doc-reviewer appends profile body');

  const claudeCode = readRel(dir, '.claude/agents/code-reviewer.md');
  assert.match(claudeCode, /^---\nname: code-reviewer\ndescription: .+\nmodel: inherit\ndisallowedTools: \[Edit, Write, NotebookEdit\]\n---\n/);
  assert.ok(claudeCode.includes('<!-- Generated from agents/prompts/code-reviewer.md'), 'Claude code-reviewer has generated header');
  assert.ok(claudeCode.includes('Review the diff and tests without editing files.'), 'Claude code-reviewer keeps prompt body');
  assert.ok(claudeCode.includes('## Context profile: code-reviewer'), 'Claude code-reviewer appends profile body');

  const cursorDoc = readRel(dir, '.cursor/agents/doc-reviewer.md');
  assert.match(cursorDoc, /^---\nname: doc-reviewer\ndescription: .+\nmodel: inherit\nreadonly: false\n---\n/);
  assert.ok(cursorDoc.includes('<!-- Generated from agents/prompts/doc-reviewer.md'), 'Cursor doc-reviewer has generated header');
  assert.ok(cursorDoc.includes('Review one Markdown file and return a verdict.'), 'Cursor doc-reviewer keeps prompt body');
  assert.ok(cursorDoc.includes('## Context profile: doc-reviewer'), 'Cursor doc-reviewer appends profile body');

  const cursorCode = readRel(dir, '.cursor/agents/code-reviewer.md');
  assert.match(cursorCode, /^---\nname: code-reviewer\ndescription: .+\nmodel: inherit\nreadonly: true\n---\n/);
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
