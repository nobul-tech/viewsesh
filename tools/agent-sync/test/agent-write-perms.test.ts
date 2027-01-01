// Tests for RFC-0005 REQ-HRN-187 (D8efc-002, D8efc-004, D40ff-008):
// All five generated subagents (doc-reviewer, code-reviewer, compliance-verifier, rfc-reviewer, issue-writer)
// carry file-write permission across Claude Code, Cursor, Antigravity, and Codex while preserving calling-session
// git commit/push ownership guidance and failing --check on drifted write permissions, on a Codex read-only
// sandbox_mode in any key or string form, and on a role prompt that drops its REQ-HRN-187 boundary statements
// (TC-0005-55 controls 1 to 6 and 8). These local tests carry no `REQ-HRN-187 environment:` name.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { runSync } from '../src/sync.ts';
import { withFixtureRoster } from './fixture-roster.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const SYNC_SCRIPT = path.resolve(import.meta.dirname, '..', 'src', 'sync.ts');

const ALL_SUBAGENTS = ['doc-reviewer', 'code-reviewer', 'compliance-verifier', 'rfc-reviewer', 'issue-writer'] as const;
/** Statement (b) of the REQ-HRN-187 prompt boundary: `git add`, `commit` and `push` stay with the calling session or mission. */
const CALLING_SESSION_RE = /`git add`, `commit` and `push`[^.]*calling session/;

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

/**
 * A fixture role prompt stating its write boundary with the `REQ-HRN-187` citation and the calling-session `git add`,
 * `commit` and `push` statement; `citation: false` or `callingSession: false` drops one of the two (TC-0005-55 control 8).
 */
function makePrompt(name: string, description: string, reviewDir?: string, opts?: { citation?: boolean; callingSession?: boolean }): string {
  const boundary = reviewDir !== undefined ? `Write durable review records under \`${reviewDir}\`` : 'Write scratch drafts';
  const citation = opts?.citation === false ? '' : ' (`REQ-HRN-187`)';
  const sentences = [`${boundary}${citation}.`];
  if (opts?.callingSession !== false) sentences.push('Leave `git add`, `commit` and `push` to the calling session or mission.');
  return `---\nname: ${name}\ndescription: ${description}\n---\n\n# ${name}\n\n${sentences.join(' ')}\n`;
}

function makeProfile(name: string): string {
  return `---\nprofile: ${name}\ndescription: Context profile for ${name}.\nread-full: []\nsearch: []\nbudget: 100000\n---\n\n## Context profile: ${name}\n\nFollow the role prompt.\n`;
}

function makeFixtureRepo(t: TestContext, overrides: Record<string, string> = {}): { dir: string; home: string } {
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
    ...overrides,
  };

  for (const [rel, content] of Object.entries(withFixtureRoster(files))) {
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
  assert.doesNotMatch(claudeFm, /^disallowedTools:/m, `.claude/agents/${name}.md must omit disallowedTools (REQ-HRN-187)`);

  // 2. Cursor: readonly: false.
  const cursorPath = path.join(root, '.cursor', 'agents', `${name}.md`);
  assert.equal(fs.existsSync(cursorPath), true, `.cursor/agents/${name}.md must exist`);
  const cursorFm = extractFrontmatter(fs.readFileSync(cursorPath, 'utf8'), `.cursor/agents/${name}.md`);
  assert.match(cursorFm, /^readonly:\s*false$/m, `.cursor/agents/${name}.md must set readonly: false (REQ-HRN-187)`);
  assert.doesNotMatch(cursorFm, /^readonly:\s*true$/m, `.cursor/agents/${name}.md must not set readonly: true (REQ-HRN-187)`);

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

test('REQ-HRN-187 runSync generates all five subagents with file-write permission across Claude Code, Cursor, Antigravity, and Codex', (t) => {
  const { dir } = makeFixtureRepo(t);
  const res = runSync(dir, { check: false });
  assert.equal(res.ok, true, `runSync must succeed; errors:\n${res.errors.join('\n')}`);

  for (const name of ALL_SUBAGENTS) {
    assertSubagentWritePermissions(dir, name, true);
  }

  const check = runSync(dir, { check: true });
  assert.equal(check.ok, true, `runSync --check must pass after sync; errors:\n${check.errors.join('\n')}`);
});

test('REQ-HRN-187 CLI agents:sync --check fails on drifted write permissions naming file, missing write permission, and retest command', (t) => {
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
      (raw) => raw.replace('model: fable\n---\n', 'model: fable\ndisallowedTools: [Edit, Write, NotebookEdit]\n---\n'),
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

test('REQ-HRN-187 real repository generated subagents grant file-write permission across all four harnesses and preserve calling-session commit guidance', () => {
  for (const name of ALL_SUBAGENTS) {
    assertSubagentWritePermissions(REPO_ROOT, name, true);

    // The repository's own canonical prompt, not a fixture, states the write boundary of each role (TC-0005-55 positive).
    // It is read as the sync check reads it: CRLF to LF, the leading YAML frontmatter stripped, each whitespace run collapsed.
    const promptRel = `agents/prompts/${name}.md`;
    const body = fs
      .readFileSync(path.join(REPO_ROOT, ...promptRel.split('/')), 'utf8')
      .replace(/\r\n/g, '\n')
      .replace(/^---\n[\s\S]*?\n---(?:\n|$)/, '')
      .replace(/\s+/g, ' ');
    assert.ok(body.includes('REQ-HRN-187'), `${promptRel} must cite REQ-HRN-187 in its body, after the YAML frontmatter, at its write boundary`);
    assert.match(
      body,
      CALLING_SESSION_RE,
      `${promptRel} must state in its body that \`git add\`, \`commit\` and \`push\` stay with the calling session or mission`,
    );
  }
});

test('REQ-HRN-187 agents:sync fails when a generated role prompt lacks its REQ-HRN-187 citation or its calling-session git statement, naming the prompt', (t) => {
  // TC-0005-55 control 8: input A drops the citation from doc-reviewer, input B drops the calling-session sentence from issue-writer,
  // and input C keeps REQ-HRN-187 in the frontmatter description of code-reviewer alone, with the calling-session sentence in its body.
  // Each case: the role, what it lacks, its prompt, the statement its diagnostic must name and the statement it must not name.
  const cases: readonly [string, string, string, RegExp, RegExp][] = [
    [
      'doc-reviewer',
      'REQ-HRN-187 citation',
      makePrompt('doc-reviewer', 'Doc reviewer.', 'docs/engineering/reviews/docs/', { citation: false }),
      /citation|write.boundary/i,
      /calling.session/i,
    ],
    [
      'issue-writer',
      'calling-session statement',
      makePrompt('issue-writer', 'Issue writer.', undefined, { callingSession: false }),
      /calling.session/i,
      /citation|write.boundary/i,
    ],
    [
      'code-reviewer',
      'REQ-HRN-187 citation in its body (frontmatter description only)',
      makePrompt('code-reviewer', 'Code reviewer (REQ-HRN-187).', 'docs/engineering/reviews/code/', { citation: false }),
      /citation|write.boundary/i,
      /calling.session/i,
    ],
  ];
  // "Write no file": the listing of the whole fixture tree is the same before and after each failed sync.
  const listTree = (dir: string): string[] => (fs.readdirSync(dir, { recursive: true }) as string[]).map((p) => p.replaceAll('\\', '/')).sort();
  for (const [role, lacks, prompt, missing, present] of cases) {
    const promptRel = `agents/prompts/${role}.md`;
    const { dir, home } = makeFixtureRepo(t, { [promptRel]: prompt });
    const label = `${promptRel} without its ${lacks}`;
    const before = listTree(dir);
    const assertNoGeneratedFile = (where: string): void => {
      assert.deepEqual(listTree(dir), before, `${label} (${where}): a failed sync must write no file`);
    };

    const res = runSync(dir, { check: false });
    const errors = res.errors.join('\n');
    assert.equal(res.ok, false, `${label}: runSync must fail; errors:\n${errors}`);
    assert.deepEqual(res.written, [], `${label}: the failed sync must report no written file; got ${JSON.stringify(res.written)}`);
    assertNoGeneratedFile('runSync');
    assert.ok(errors.includes(promptRel), `${label}: errors must name ${promptRel}; got:\n${errors}`);
    assert.match(errors, /REQ-HRN-187/, `${label}: errors must name REQ-HRN-187; got:\n${errors}`);
    assert.match(errors, missing, `${label}: errors must name the missing statement; got:\n${errors}`);
    const promptErrorList = res.errors.filter((e) => e.includes(promptRel));
    assert.equal(promptErrorList.length, 1, `${label}: runSync must give one diagnostic for ${promptRel}; got:\n${errors}`);
    const promptErrors = promptErrorList.join('\n');
    assert.doesNotMatch(
      promptErrors,
      present,
      `${label}: the diagnostics for ${promptRel} must not name the statement the prompt still holds; got:\n${promptErrors}`,
    );

    const checked = runSync(dir, { check: true });
    assert.equal(checked.ok, false, `${label}: runSync --check must fail; errors:\n${checked.errors.join('\n')}`);
    assert.ok(checked.errors.join('\n').includes(promptRel), `${label}: --check errors must name ${promptRel}; got:\n${checked.errors.join('\n')}`);

    const env = cleanEnv(home);
    const syncCli = spawnSync(process.execPath, [SYNC_SCRIPT, '--root', dir], { encoding: 'utf8', env });
    assert.notEqual(syncCli.status, 0, `${label}: npm run agents:sync must exit non-zero; stderr:\n${syncCli.stderr}`);
    const checkCli = spawnSync(process.execPath, [SYNC_SCRIPT, '--root', dir, '--check'], { encoding: 'utf8', env });
    assert.notEqual(checkCli.status, 0, `${label}: npm run agents:sync -- --check must exit non-zero; stderr:\n${checkCli.stderr}`);
    assertNoGeneratedFile('CLI sync and --check');
    const line = checkCli.stderr.split('\n').find((l) => l.includes(promptRel)) ?? '';
    assert.match(line, /REQ-HRN-187/, `${label}: the --check diagnostic for ${promptRel} must name REQ-HRN-187; got:\n${checkCli.stderr}`);
    assert.match(line, missing, `${label}: the --check diagnostic for ${promptRel} must name the missing statement; got:\n${checkCli.stderr}`);
    assert.doesNotMatch(
      line,
      present,
      `${label}: the --check diagnostic for ${promptRel} must not name the statement the prompt still holds; got:\n${checkCli.stderr}`,
    );
    assert.match(
      checkCli.stderr,
      /npm run agents:sync -- --check/,
      `${label}: stderr must direct rerunning npm run agents:sync -- --check; got:\n${checkCli.stderr}`,
    );
  }
});

test('REQ-HRN-187 agents:sync --check fails on a Codex read-only sandbox_mode in either quote style and on source drift, naming the file', (t) => {
  const { dir, home } = makeFixtureRepo(t);
  const env = cleanEnv(home);
  const runCli = (args: readonly string[]) => spawnSync(process.execPath, [SYNC_SCRIPT, ...args], { encoding: 'utf8', env });
  assert.equal(runCli(['--root', dir]).status, 0, 'fixture sync must exit 0');

  // TC-0005-55 control 4: sandbox_mode = "read-only" and sandbox_mode = 'read-only' both fail, also in a CRLF file.
  const codexRel = '.codex/agents/rfc-reviewer.toml';
  const codexAbs = path.join(dir, ...codexRel.split('/'));
  const original = fs.readFileSync(codexAbs, 'utf8');
  const variants: readonly [string, boolean][] = [
    ['sandbox_mode = "read-only"', false],
    ["sandbox_mode = 'read-only'", false],
    ["sandbox_mode='read-only'", false],
    ["sandbox_mode = 'read-only'", true],
  ];
  for (const [planted, crlf] of variants) {
    const text = `${original}${planted}\n`;
    fs.writeFileSync(codexAbs, crlf ? text.replace(/\n/g, '\r\n') : text, 'utf8');
    const res = runCli(['--root', dir, '--check']);
    fs.writeFileSync(codexAbs, original, 'utf8');
    assert.equal(res.status, 1, `${planted}: --check must exit 1; stdout:\n${res.stdout}`);
    const line = res.stderr.split('\n').find((l) => l.includes(codexRel)) ?? '';
    assert.match(line, /sandbox_mode/, `${planted}: the diagnostic for ${codexRel} must name sandbox_mode; got:\n${res.stderr}`);
    assert.match(res.stderr, /npm run agents:sync -- --check/, `${planted}: stderr must direct rerunning npm run agents:sync -- --check; got:\n${res.stderr}`);
  }

  // TC-0005-55 control 6: a canonical prompt edited without a sync names the drifted generated file.
  const promptAbs = path.join(dir, 'agents', 'prompts', 'code-reviewer.md');
  fs.appendFileSync(promptAbs, '\nDrifted sentence added without a sync.\n', 'utf8');
  const drift = runCli(['--root', dir, '--check']);
  assert.equal(drift.status, 1, `source drift must exit 1; stdout:\n${drift.stdout}`);
  assert.ok(drift.stderr.includes('.claude/agents/code-reviewer.md'), `source drift must name the drifted generated file; got:\n${drift.stderr}`);
  assert.match(drift.stderr, /npm run agents:sync/, `source drift must direct npm run agents:sync; got:\n${drift.stderr}`);
});

test('REQ-HRN-187 agents:sync --check fails on a quoted sandbox_mode key and on read-only in any TOML string form, naming the file and sandbox_mode', (t) => {
  const { dir, home } = makeFixtureRepo(t);
  const env = cleanEnv(home);
  const runCli = (args: readonly string[]) => spawnSync(process.execPath, [SYNC_SCRIPT, ...args], { encoding: 'utf8', env });
  assert.equal(runCli(['--root', dir]).status, 0, 'fixture sync must exit 0');

  // TC-0005-55 control 4: a quoted key and the multi-line string forms of read-only.
  const codexRel = '.codex/agents/code-reviewer.toml';
  const codexAbs = path.join(dir, ...codexRel.split('/'));
  const original = fs.readFileSync(codexAbs, 'utf8');
  const variants: readonly [string, boolean][] = [
    ['"sandbox_mode" = "read-only"', false],
    ["'sandbox_mode' = 'read-only'", false],
    ['sandbox_mode = """read-only"""', false],
    ["sandbox_mode = '''read-only'''", false],
    ['"sandbox_mode" = "read-only"', true],
  ];
  for (const [planted, crlf] of variants) {
    const label = `${planted}${crlf ? ' (CRLF)' : ''}`;
    const text = `${original}${planted}\n`;
    fs.writeFileSync(codexAbs, crlf ? text.replace(/\n/g, '\r\n') : text, 'utf8');
    const res = runCli(['--root', dir, '--check']);
    fs.writeFileSync(codexAbs, original, 'utf8');
    assert.equal(res.status, 1, `${label}: --check must exit 1; stdout:\n${res.stdout}`);
    const line = res.stderr.split('\n').find((l) => l.includes(codexRel)) ?? '';
    assert.match(line, /sandbox_mode/, `${label}: the diagnostic for ${codexRel} must name sandbox_mode; got:\n${res.stderr}`);
    assert.match(res.stderr, /npm run agents:sync -- --check/, `${label}: stderr must direct rerunning npm run agents:sync -- --check; got:\n${res.stderr}`);
  }
});

test('REQ-HRN-187 agents:sync --check fails when the sync template itself emits a restricting field, with expected and on-disk output byte-equal', (t) => {
  const { dir, home } = makeFixtureRepo(t);
  const env = cleanEnv(home);

  // TC-0005-55 control 5: regress the generator in memory through a module load hook, so no
  // repository file changes. Each patch must find its seam in today's generator source.
  // Patch texts are TypeScript source; OPEN spells the placeholder opener so the strings stay plain.
  const OPEN = '$' + '{';
  const patches = [
    {
      suffix: '/tools/agent-sync/src/sync.ts',
      from: `model: ${OPEN}claudeModel(spec.name)}\\n---`,
      to: `model: ${OPEN}claudeModel(spec.name)}\\ndisallowedTools: [Edit, Write, NotebookEdit]\\n---`,
    },
    {
      suffix: '/tools/agent-sync/src/sync.ts',
      from: 'readonly: false\\n---',
      to: 'readonly: true\\n---',
    },
    {
      suffix: '/tools/agent-sync/src/sync.ts',
      from: "[...ANTIGRAVITY_BASE_TOOLS, ...spec.antigravityTools].join(', ')",
      to: "[...ANTIGRAVITY_BASE_TOOLS, ...spec.antigravityTools].filter((tool) => tool !== 'write_file').join(', ')",
    },
    {
      suffix: '/tools/agent-sync/src/codex.ts',
      from: `\`name = ${OPEN}tomlString(name)}\`,`,
      to: `\`name = ${OPEN}tomlString(name)}\`, "sandbox_mode = 'read-only'",`,
    },
  ];
  for (const p of patches) {
    const src = fs.readFileSync(path.join(REPO_ROOT, ...p.suffix.slice(1).split('/')), 'utf8');
    assert.ok(
      src.includes(p.from),
      `template-regression seam not found in ${p.suffix}: ${p.from}; update this test's patch to the generator's current template`,
    );
  }
  fs.writeFileSync(path.join(home, 'patches.json'), JSON.stringify(patches), 'utf8');
  const hookPath = path.join(home, 'template-regression-hook.mts');
  fs.writeFileSync(
    hookPath,
    [
      "import { readFileSync } from 'node:fs';",
      "import { registerHooks } from 'node:module';",
      "const patches = JSON.parse(readFileSync(new URL('./patches.json', import.meta.url), 'utf8'));",
      'registerHooks({',
      '  load(url, context, nextLoad) {',
      '    const result = nextLoad(url, context);',
      '    const mine = patches.filter((p) => url.endsWith(p.suffix));',
      '    if (mine.length === 0) return result;',
      "    let source = typeof result.source === 'string' ? result.source : Buffer.from(result.source).toString('utf8');",
      '    for (const p of mine) source = source.split(p.from).join(p.to);',
      '    return { ...result, source };',
      '  },',
      '});',
      '',
    ].join('\n'),
    'utf8',
  );
  const hookUrl = pathToFileURL(hookPath).href;
  const runPatched = (args: readonly string[]) => spawnSync(process.execPath, ['--import', hookUrl, SYNC_SCRIPT, ...args], { encoding: 'utf8', env });

  runPatched(['--root', dir]);
  const claudeRel = '.claude/agents/rfc-reviewer.md';
  const cursorRel = '.cursor/agents/rfc-reviewer.md';
  const agyRel = '.agents/agents/rfc-reviewer.md';
  const codexRel = '.codex/agents/rfc-reviewer.toml';
  const read = (rel: string) => fs.readFileSync(path.join(dir, ...rel.split('/')), 'utf8');
  assert.match(read(claudeRel), /^disallowedTools:/m, 'premise: the regressed template wrote a restricted Claude Code agent to disk');
  assert.match(read(codexRel), /sandbox_mode = 'read-only'/, 'premise: the regressed template wrote a read-only Codex agent to disk');

  const res = runPatched(['--root', dir, '--check']);
  assert.equal(res.status, 1, `--check must fail on a regressed template even when on-disk output matches it; stdout:\n${res.stdout}\nstderr:\n${res.stderr}`);
  const expectations: readonly [string, RegExp][] = [
    [claudeRel, /disallowedTools/],
    [cursorRel, /readonly/],
    [agyRel, /write_file/],
    [codexRel, /sandbox_mode/],
  ];
  for (const [rel, field] of expectations) {
    const line = res.stderr.split('\n').find((l) => l.includes(rel)) ?? '';
    assert.match(line, field, `--check must name ${rel} and its restricting field; got:\n${res.stderr}`);
  }
  assert.match(res.stderr, /sync template|template/i, `--check must direct repairing the sync template; got:\n${res.stderr}`);
  assert.match(res.stderr, /npm run agents:sync -- --check/, `--check must direct rerunning npm run agents:sync -- --check; got:\n${res.stderr}`);
});
