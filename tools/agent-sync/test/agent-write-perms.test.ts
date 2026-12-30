// Tests for RFC-0005 REQ-HRN-183 (D8efc-002, D8efc-004, D40ff-008):
// All five generated subagents (doc-reviewer, code-reviewer, compliance-verifier, rfc-reviewer, issue-writer)
// carry file-write permission across Claude Code, Cursor, Antigravity, and Codex while preserving calling-session
// git commit/push ownership guidance and failing --check on drifted write permissions.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';
import { runSync } from '../src/sync.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const SYNC_SCRIPT = path.resolve(import.meta.dirname, '..', 'src', 'sync.ts');

const ALL_SUBAGENTS = ['doc-reviewer', 'code-reviewer', 'compliance-verifier', 'rfc-reviewer', 'issue-writer'] as const;
const DURABLE_REVIEW_SUBAGENTS = ['code-reviewer', 'compliance-verifier', 'rfc-reviewer'] as const;

const CODEX_CONFIG = JSON.stringify(
  {
    schemaVersion: 1,
    events: {
      SessionStart: '*',
      SubagentStart: '*',
      PreToolUse: '*',
      PostToolUse: '^apply_patch$',
      PreCompact: '*',
      PostCompact: '*',
    },
    additionalContextLimit: 12000,
    timeout: 30,
    forbiddenReadPrefixes: [
      ['cat', '.env'],
      ['cat', 'auth.json'],
      ['cat', 'credentials.json'],
      ['cat', 'secrets.json'],
    ],
  },
  null,
  2,
);

function cleanEnv(tempHome: string): NodeJS.ProcessEnv {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
  env.HOME = tempHome;
  env.USERPROFILE = tempHome;
  return env;
}

function makePrompt(name: string, description: string, reviewDir?: string): string {
  const ownership =
    reviewDir !== undefined
      ? `Write durable review records under \`${reviewDir}\`; leave \`git add\`, \`commit\` and \`push\` to the calling session or mission.`
      : 'Write scratch drafts and leave `git add`, `commit` and `push` to the calling session or mission.';
  return `---\nname: ${name}\ndescription: ${description}\n---\n\n# ${name}\n\n${ownership}\n`;
}

function makeProfile(name: string): string {
  return `---\nprofile: ${name}\ndescription: Context profile for ${name}.\nread-full: []\nsearch: []\nbudget: 100000\n---\n\n## Context profile: ${name}\n\nFollow the role prompt.\n`;
}

function makeFixtureRepo(t: TestContext): { dir: string; home: string } {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-write-perms-'));
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-write-perms-home-'));
  t.after(() => {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
    fs.rmSync(home, { recursive: true, force: true, maxRetries: 5 });
  });

  const files: Record<string, string> = {
    'AGENTS.md': '# viewsesh agent guide\n\n@docs/design-principles.md\n',
    'CLAUDE.md': '@AGENTS.md\n@docs/design-principles.md\n',
    'docs/design-principles.md':
      '# viewsesh design principles\n\nv1.1 (2026-12-30): fixture.\n\nHistory: [design-principles-history.md](design-principles-history.md).\n',
    'docs/design-principles-history.md': '# History\n',
    'agents/codex.json': CODEX_CONFIG,
    'agents/prompts/rfc-writer.md': makePrompt('rfc-writer', 'RFC writer prompt.'),
    'agents/prompts/doc-reviewer.md': makePrompt('doc-reviewer', 'Doc reviewer.', 'docs/engineering/reviews/docs/'),
    'agents/prompts/code-reviewer.md': makePrompt('code-reviewer', 'Code reviewer.', 'docs/engineering/reviews/code/'),
    'agents/prompts/compliance-verifier.md': makePrompt('compliance-verifier', 'Compliance verifier.', 'docs/engineering/reviews/compliance/'),
    'agents/prompts/rfc-reviewer.md': makePrompt('rfc-reviewer', 'RFC reviewer.', 'docs/engineering/reviews/rfcs/'),
    'agents/prompts/issue-writer.md': makePrompt('issue-writer', 'Issue writer.'),
    'agents/profiles/doc-reviewer.md': makeProfile('doc-reviewer'),
    'agents/profiles/code-reviewer.md': makeProfile('code-reviewer'),
    'agents/profiles/compliance-verifier.md': makeProfile('compliance-verifier'),
    'agents/profiles/rfc-reviewer.md': makeProfile('rfc-reviewer'),
    'agents/profiles/issue-writer.md': makeProfile('issue-writer'),
  };

  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf8');
  }
  return { dir, home };
}

function extractFrontmatter(markdown: string, label: string): string {
  const m = /^---\n([\s\S]*?)\n---\n/.exec(markdown.replace(/\r\n/g, '\n'));
  assert.ok(m !== null, `${label}: expected YAML frontmatter`);
  return m[1]!;
}

function parseAgyTools(frontmatter: string, label: string): string[] {
  const m = /^tools:\s*\[([^\]]*)\]$/m.exec(frontmatter);
  assert.ok(m !== null, `${label}: expected tools: [...] in Antigravity frontmatter`);
  return m[1]!
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function assertSubagentWritePermissions(root: string, name: (typeof ALL_SUBAGENTS)[number], requireCommitGuidance: boolean): void {
  // 1. Claude Code: zero disallowedTools in frontmatter.
  const claudePath = path.join(root, '.claude', 'agents', `${name}.md`);
  assert.equal(fs.existsSync(claudePath), true, `.claude/agents/${name}.md must exist`);
  const claudeFm = extractFrontmatter(fs.readFileSync(claudePath, 'utf8'), `.claude/agents/${name}.md`);
  assert.doesNotMatch(claudeFm, /^disallowedTools:/m, `.claude/agents/${name}.md must omit disallowedTools (REQ-HRN-183)`);

  // 2. Cursor: readonly: false.
  const cursorPath = path.join(root, '.cursor', 'agents', `${name}.md`);
  assert.equal(fs.existsSync(cursorPath), true, `.cursor/agents/${name}.md must exist`);
  const cursorFm = extractFrontmatter(fs.readFileSync(cursorPath, 'utf8'), `.cursor/agents/${name}.md`);
  assert.match(cursorFm, /^readonly:\s*false$/m, `.cursor/agents/${name}.md must set readonly: false (REQ-HRN-183)`);
  assert.doesNotMatch(cursorFm, /^readonly:\s*true$/m, `.cursor/agents/${name}.md must not set readonly: true (REQ-HRN-183)`);

  // 3. Antigravity: tools allowlist includes both write_file and edit_file.
  const agyPath = path.join(root, '.agents', 'agents', `${name}.md`);
  assert.equal(fs.existsSync(agyPath), true, `.agents/agents/${name}.md must exist`);
  const agyFm = extractFrontmatter(fs.readFileSync(agyPath, 'utf8'), `.agents/agents/${name}.md`);
  const tools = parseAgyTools(agyFm, `.agents/agents/${name}.md`);
  assert.ok(tools.includes('write_file'), `.agents/agents/${name}.md tools must include write_file; got [${tools.join(', ')}]`);
  assert.ok(tools.includes('edit_file'), `.agents/agents/${name}.md tools must include edit_file; got [${tools.join(', ')}]`);
  if (name === 'rfc-reviewer') {
    assert.ok(tools.includes('invoke_subagent'), `.agents/agents/rfc-reviewer.md must retain invoke_subagent; got [${tools.join(', ')}]`);
  }

  // 4. Codex: .codex/agents/<name>.toml exists without read-only restriction and preserves calling-session commit guidance.
  const codexPath = path.join(root, '.codex', 'agents', `${name}.toml`);
  assert.equal(fs.existsSync(codexPath), true, `.codex/agents/${name}.toml must exist`);
  const codexToml = fs.readFileSync(codexPath, 'utf8');
  assert.ok(codexToml.includes(`name = "${name}"`), `.codex/agents/${name}.toml must declare name = "${name}"`);
  assert.doesNotMatch(codexToml, /sandbox_mode\s*=\s*"read-only"/i, `.codex/agents/${name}.toml must permit durable review writes`);
  if (requireCommitGuidance) {
    assert.match(codexToml, /calling session|git add/i, `.codex/agents/${name}.toml must carry calling-session git commit ownership guidance`);
  }
}

test('REQ-HRN-183 runSync generates all five subagents with file-write permission across Claude Code, Cursor, Antigravity, and Codex', (t) => {
  const { dir } = makeFixtureRepo(t);
  const res = runSync(dir, { check: false });
  assert.equal(res.ok, true, `runSync must succeed; errors:\n${res.errors.join('\n')}`);

  for (const name of ALL_SUBAGENTS) {
    assertSubagentWritePermissions(dir, name, true);
  }

  const check = runSync(dir, { check: true });
  assert.equal(check.ok, true, `runSync --check must pass after sync; errors:\n${check.errors.join('\n')}`);
});

test('REQ-HRN-183 environment: CLI agents:sync --check fails on drifted write permissions naming file, missing write permission, and retest command', (t) => {
  const { dir, home } = makeFixtureRepo(t);
  const env = cleanEnv(home);
  const runCli = (args: readonly string[]) => spawnSync(process.execPath, [SYNC_SCRIPT, ...args], { encoding: 'utf8', env });

  const syncRes = runCli(['--root', dir]);
  assert.equal(syncRes.status, 0, `CLI sync must exit 0; stderr:\n${syncRes.stderr}`);

  // Confirm generated subagents actually have write permissions before injecting drift.
  for (const name of ALL_SUBAGENTS) {
    assertSubagentWritePermissions(dir, name, true);
  }

  const cleanCheck = runCli(['--root', dir, '--check']);
  assert.equal(cleanCheck.status, 0, `clean CLI --check must exit 0; stderr:\n${cleanCheck.stderr}`);

  const removeAgyTool = (toolName: string) => (raw: string) =>
    raw.replace(
      /(^tools:\s*\[)([^\]]*)(\])/m,
      (_m, pre: string, list: string, suf: string) =>
        `${pre}${list
          .split(',')
          .map((s) => s.trim())
          .filter((t) => t !== '' && t !== toolName)
          .join(', ')}${suf}`,
    );

  const driftCases: readonly [string, string, (raw: string) => string][] = [
    [
      'Claude Code disallowedTools injected',
      '.claude/agents/rfc-reviewer.md',
      (raw) => raw.replace('model: inherit\n---\n', 'model: inherit\ndisallowedTools: [Edit, Write, NotebookEdit]\n---\n'),
    ],
    ['Cursor readonly: true injected', '.cursor/agents/code-reviewer.md', (raw) => raw.replace('readonly: false', 'readonly: true')],
    ['Antigravity write_file removed', '.agents/agents/compliance-verifier.md', removeAgyTool('write_file')],
    ['Antigravity edit_file removed', '.agents/agents/doc-reviewer.md', removeAgyTool('edit_file')],
    ['Codex sandbox_mode read-only injected', '.codex/agents/rfc-reviewer.toml', (raw) => `${raw}sandbox_mode = "read-only"\n`],
  ];

  for (const [label, rel, mutate] of driftCases) {
    const abs = path.join(dir, ...rel.split('/'));
    const original = fs.readFileSync(abs, 'utf8');
    const mutated = mutate(original);
    assert.notEqual(mutated, original, `${label}: mutation must alter ${rel}`);
    fs.writeFileSync(abs, mutated, 'utf8');

    const failCheck = runCli(['--root', dir, '--check']);
    fs.writeFileSync(abs, original, 'utf8');

    assert.equal(failCheck.status, 1, `${label}: --check must exit 1; stdout:\n${failCheck.stdout}`);
    assert.ok(failCheck.stderr.includes(rel), `${label}: stderr must name drifted file ${rel}; got:\n${failCheck.stderr}`);
    assert.match(
      failCheck.stderr,
      /write permission|disallowedTools|readonly|read-only|sandbox_mode|write_file|edit_file/i,
      `${label}: stderr must identify missing write permission; got:\n${failCheck.stderr}`,
    );
    assert.match(failCheck.stderr, /npm run agents:sync(?!\s+--\s+--check)/, `${label}: stderr must direct npm run agents:sync; got:\n${failCheck.stderr}`);
    assert.match(
      failCheck.stderr,
      /npm run agents:sync -- --check/,
      `${label}: stderr must direct rerunning npm run agents:sync -- --check; got:\n${failCheck.stderr}`,
    );
  }
});

test('REQ-HRN-183 environment: real repository generated subagents grant file-write permission across all four harnesses and preserve calling-session commit guidance', () => {
  for (const name of ALL_SUBAGENTS) {
    const requireCommitGuidance = (DURABLE_REVIEW_SUBAGENTS as readonly string[]).includes(name);
    assertSubagentWritePermissions(REPO_ROOT, name, requireCommitGuidance);
  }
});
