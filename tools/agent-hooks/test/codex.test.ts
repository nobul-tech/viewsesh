// RFC-0023 direct adapter contracts. Harness discovery, trust and invocation
// are evaluated separately under REQ-HCD-018.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';

const checkout = path.resolve(import.meta.dirname, '../../..');
const adapter = 'tools/agent-hooks/src/codex.ts';
const source = 'packages/demo/src/example.ts';
const log = '.git/viewsesh/test-first.jsonl';
const sentinel = 'private-input-marker';

type Response = {
  hookSpecificOutput?: { hookEventName: string; additionalContext?: string; permissionDecision?: string; permissionDecisionReason?: string };
  systemMessage?: string;
};

function fixture(t: TestContext, mode = 'enforce') {
  assert.ok(fs.existsSync(path.join(checkout, adapter)), 'expected a Codex hook entry point at ' + adapter);
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-codex-hooks-')));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  const cwd = path.join(dir, 'repo');
  const home = path.join(dir, 'home');
  fs.mkdirSync(home);
  fs.mkdirSync(cwd);
  const env = {
    HOME: home,
    USERPROFILE: home,
    CODEX_HOME: path.join(home, '.codex'),
    TMPDIR: dir,
    TEMP: dir,
    TMP: dir,
    GIT_CONFIG_NOSYSTEM: '1',
    PATH: process.env.PATH,
    SystemRoot: process.env.SystemRoot,
  };
  const write = (rel: string, content: string) => {
    const file = path.join(cwd, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
  };
  const read = (rel: string) => fs.readFileSync(path.join(cwd, rel), 'utf8');
  const git = (...args: string[]) => execFileSync('git', args, { cwd, env, encoding: 'utf8' }).trim();
  const format = git('-C', checkout, 'rev-parse', '--show-object-format');
  git('init', '-q', '-b', 'main', '--object-format=' + format);
  write('agents/gate-modes.json', JSON.stringify({ 'test-first': mode }));
  write('docs/design-principles.md', '# Synthetic principles\n\nFull principle marker.\n');
  write('AGENTS.md', '# Fixture guide\n');
  git('add', 'agents', 'docs', 'AGENTS.md');
  git('-c', 'user.name=Fixture', '-c', 'user.email=info@nobul.tech', 'commit', '-q', '-m', 'test: fixture base');
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');

  function invoke(event: string, fields: Record<string, unknown>, scriptRoot = checkout): Response {
    const input = JSON.stringify({ session_id: 'fixture-session', turn_id: 'fixture-turn', cwd, hook_event_name: event, ...fields });
    const result = spawnSync(process.execPath, [path.join(scriptRoot, adapter)], { cwd, env, input, encoding: 'utf8', timeout: 15000 });
    assert.equal(result.status, 0, event + ' hook failed');
    assert.ok(!result.stdout.includes(sentinel) && !result.stderr.includes(sentinel), 'hook echoed private input');
    const response: Response = result.stdout.trim() === '' ? {} : JSON.parse(result.stdout);
    if (response.hookSpecificOutput) assert.equal(response.hookSpecificOutput.hookEventName, event);
    return response;
  }
  const pre = (tool_name: string, command: string) => invoke('PreToolUse', { tool_use_id: 'fixture-tool', tool_name, tool_input: { command } });
  function post(command: string, output: string, exit: number, scriptRoot = checkout) {
    return invoke(
      'PostToolUse',
      {
        tool_use_id: 'fixture-tool',
        tool_name: 'apply_patch',
        tool_input: { command },
        tool_response: JSON.stringify({ output, metadata: { exit_code: exit, duration_seconds: 0.01 } }),
      },
      scriptRoot,
    );
  }
  return { cwd, invoke, pre, post, write, read };
}

function context(response: Response): string {
  const text = response.hookSpecificOutput?.additionalContext;
  assert.ok(text, 'expected hookSpecificOutput.additionalContext');
  return text;
}

function allowed(response: Response) {
  const decision = response.hookSpecificOutput?.permissionDecision;
  assert.ok(decision === undefined || decision === 'allow', 'expected an unblocked request');
}

function denied(response: Response, rule: RegExp) {
  const output = response.hookSpecificOutput;
  assert.equal(output?.hookEventName, 'PreToolUse');
  assert.equal(output.permissionDecision, 'deny');
  assert.match(output.permissionDecisionReason ?? '', rule);
}

function patch(...parts: string[]): string {
  return ['*** Begin Patch', ...parts, '*** End Patch', ''].join('\n');
}

test('REQ-HCD-012 supplies principle text and repository reading paths at startup, after compaction and to children', (t) => {
  const { invoke, cwd } = fixture(t);
  const child = context(invoke('SubagentStart', { agent_id: 'fixture-child', agent_type: 'code-reviewer', permission_mode: 'default' }));
  assert.match(child, /agents\/profiles\/code-reviewer\.md/);
  for (const text of [child, context(invoke('SessionStart', { source: 'startup' })), context(invoke('SessionStart', { source: 'compact' }))]) {
    assert.match(text, /Full principle marker\./);
    assert.match(text, /docs\/decisions\.md/);
    assert.match(text, /rfcs\/README\.md/);
    assert.match(text, /agents\/rules\//);
  }
  fs.unlinkSync(path.join(cwd, 'docs/design-principles.md'));
  for (const event of ['SessionStart', 'SubagentStart']) {
    const warning = invoke(event, { source: 'startup', agent_type: 'code-reviewer' }).systemMessage ?? '';
    assert.match(warning, /context unavailable/i);
    assert.match(warning, /read.*AGENTS\.md.*docs\/design-principles\.md/i);
  }
});

test('REQ-HCD-012 selects area and directory guidance for a patch while excluding unrelated and external paths', (t) => {
  const { pre, write, cwd } = fixture(t);
  write('agents/rules/notes.md', '---\npaths:\n  - "notes/**"\n---\n\nArea marker.\n');
  write('agents/rules/other.md', '---\npaths:\n  - "other/**"\n---\n\nUnrelated marker.\n');
  write('notes/AGENTS.md', 'Parent guide marker.\n');
  write('notes/deep/AGENTS.md', 'Nested guide marker.\n');
  write('../external/AGENTS.md', sentinel);
  fs.symlinkSync(path.resolve(cwd, '../external'), path.join(cwd, 'notes/link'), 'junction');
  const edit = (name: string) => pre('apply_patch', patch('*** Add File: ' + name, '+safe'));
  const response = edit('notes/deep/item.txt');
  allowed(response);
  const guidance = context(response);
  assert.match(guidance, /Area marker\./);
  assert.match(guidance, /Parent guide marker\./);
  assert.match(guidance, /Nested guide marker\./);
  assert.doesNotMatch(guidance, /Unrelated marker/);
  assert.doesNotMatch(JSON.stringify(edit('plain.txt')), /Area marker|guide marker/);
  for (const file of ['../external/item.txt', 'notes/link/item.txt']) {
    assert.doesNotMatch(JSON.stringify(edit(file)), /Nested guide marker|Unrelated marker/);
  }
});

test('REQ-HCD-013 enforces the base mode on source writes through shell and multi-file patches until a workspace test exists', (t) => {
  const { pre, write, read } = fixture(t);
  const command = 'echo value > ' + source;
  const changes = patch('*** Add File: note.txt', '+note', '*** Add File: ' + source, '+export const value = 1;');
  write('agents/gate-modes.json', '{"test-first":"observe"}');
  write('packages/other/test/example.test.ts', "test('REQ-HCD-013 other', () => {});\n");
  allowed(pre('Bash', 'cat ' + source));
  denied(pre('Bash', command), /REQ-HRN-061/);
  denied(pre('apply_patch', changes), /REQ-HRN-061/);
  assert.match(read(log), /"decision":"deny"/);
  write('packages/demo/test/example.test.ts', "test('REQ-HCD-013 example', () => {});\n");
  allowed(pre('Bash', command));
  allowed(pre('apply_patch', changes));
});

test('REQ-HCD-013 logs observation and allows only a reasoned exception in enforce mode', (t) => {
  const observed = fixture(t, 'observe');
  const enforced = fixture(t);
  const changes = patch('*** Add File: ' + source, '+export const value = 1;');
  allowed(observed.pre('apply_patch', changes));
  assert.match(observed.read(log), /"mode":"observe"/);
  enforced.write('.test-first-bypass', source + ' -- \n');
  denied(enforced.pre('apply_patch', changes), /REQ-HRN-061/);
  enforced.write('.test-first-bypass', source + ' -- cross-workspace test\n');
  allowed(enforced.pre('apply_patch', changes));
  assert.match(enforced.read(log), /"decision":"bypass"/);
});

test('REQ-HCD-014 applies corpus path and content checks to patch writes and shell redirection', (t) => {
  const { pre } = fixture(t);
  const add = (target: string, text: string) => pre('apply_patch', patch('*** Add File: first.txt', '+safe', '*** Add File: ' + target, '+' + text));
  allowed(add('second.txt', 'safe'));
  denied(add('second.jsonl', 'safe'), /\bG1\b/);
  const unmarked = JSON.stringify({ type: 'fixture', payload: { text: sentinel }, timestamp: 0 });
  denied(add('second.txt', unmarked), /\bG4\b/);
  allowed(pre('Bash', 'echo safe > second.txt'));
  denied(pre('Bash', 'echo safe > second.jsonl'), /\bG1\b/);
});

test('REQ-HCD-015 refuses protected shell, MCP and patch targets without exposing private input', (t) => {
  const { pre, invoke } = fixture(t);
  const mcp = (file: string) => invoke('PreToolUse', { tool_use_id: 'fixture-tool', tool_name: 'mcp__fixture__read', tool_input: { files: [{ path: file }] } });
  allowed(pre('Bash', 'cat public.txt'));
  allowed(mcp('public.txt'));
  denied(pre('Bash', 'cat ' + sentinel + '/.EnV'), /REQ-SEC-164/);
  denied(mcp(sentinel + '/auth.json'), /REQ-SEC-164/);
  denied(pre('apply_patch', patch('*** Add File: info.txt', '+safe', '*** Update File: .env', '@@', '-old', '+' + sentinel)), /REQ-SEC-164/);
});

test('REQ-HCD-016 formats each eligible change while preserving exclusions and files after failed edits', (t) => {
  const { post, write, read } = fixture(t);
  const files = ['one.ts', 'two.ts', 'fixtures/synthetic/sample.ts', '.scratch/example.ts'];
  const ugly = 'export const   value=1\n';
  for (const file of files) write(file, ugly);
  const changes = patch(...files.flatMap((file) => ['*** Add File: ' + file, '+' + ugly.trim()]));
  const unsuccessful = post(changes, 'Failed to apply patch', 1);
  assert.match(unsuccessful.systemMessage ?? '', /patch.*unconfirmed/i);
  assert.match(unsuccessful.systemMessage ?? '', /check.*retry.*format/i);
  for (const file of files) assert.equal(read(file), ugly);
  post(changes, 'Success. Updated the following files:\n' + files.map((file) => 'A ' + file).join('\n'), 0);
  for (const file of ['one.ts', 'two.ts']) assert.equal(read(file), 'export const value = 1;\n');
  for (const file of ['fixtures/synthetic/sample.ts', '.scratch/example.ts']) assert.equal(read(file), ugly);
});

test('REQ-HCD-016 gives recovery instructions when formatter dependencies are missing', (t) => {
  const { cwd, post, write, read } = fixture(t);
  // A standalone copy has neither local dependencies nor the shared formatter's checkout fallback.
  for (const area of ['agent-hooks', 'harness-eval', 'agent-sync']) {
    const rel = path.join('tools', area, 'src');
    fs.cpSync(path.join(checkout, rel), path.join(cwd, rel), { recursive: true });
  }
  write('example.ts', 'export const   value=1\n');
  const warning = post(patch('*** Add File: example.ts', '+export const   value=1'), 'Success. Updated the following files:\nA example.ts', 0, cwd);
  assert.match(warning.systemMessage ?? warning.hookSpecificOutput?.additionalContext ?? '', /npm ci/);
  assert.equal(read('example.ts'), 'export const   value=1\n');
});

test('REQ-HCD-012 routes quoted shell read paths to the relevant area and nested guide only', (t) => {
  const { pre, write } = fixture(t);
  write('agents/rules/notes.md', '---\npaths:\n  - "notes/**"\n---\n\nShell area marker.\n');
  write('notes/deep/AGENTS.md', 'Shell directory marker.\n');
  write('notes/deep/read me.txt', sentinel);
  write('other.txt', 'Ordinary text.\n');
  const response = pre('Bash', 'cat "notes/deep/read me.txt"');
  allowed(response);
  assert.match(context(response), /Shell area marker/);
  assert.match(context(response), /Shell directory marker/);
  const unrelated = pre('Bash', 'cat other.txt');
  allowed(unrelated);
  assert.doesNotMatch(JSON.stringify(unrelated), /Shell (?:area|directory) marker/);
  write('agents/rules/notes.md', sentinel);
  const warning = pre('Bash', 'cat "notes/deep/read me.txt"').systemMessage ?? '';
  assert.match(warning, /area guidance unavailable/i);
  assert.match(warning, /check.*agents\/rules\/.*AGENTS\.md/i);
});

test('REQ-HCD-012 REQ-HCD-016 warns on external guidance and format targets without changing their files', (t) => {
  const { pre, post, write, read, cwd } = fixture(t);
  const input = 'export const   value=1\n';
  write('../external/AGENTS.md', sentinel);
  write('../external/item.ts', input);
  fs.symlinkSync(path.resolve(cwd, '../external'), path.join(cwd, 'external'), 'junction');
  for (const file of ['../external/item.ts', 'external/item.ts']) {
    const changes = patch('*** Add File: ' + file, '+' + input.trim());
    const responses = [pre('Bash', 'cat ' + file), pre('apply_patch', changes), post(changes, 'Success. Updated the following files:\nA ' + file, 0)];
    for (const response of responses) {
      assert.match(response.systemMessage ?? '', /repository|checkout|workspace|outside|unsafe|link/i);
      assert.match(response.systemMessage ?? '', /check|review|inspect|retry|read|use /i);
    }
    assert.equal(read('../external/item.ts'), input);
  }
});

test('REQ-HCD-012 REQ-HCD-013 checks a local patch for source writes without inspecting external patch contents', (t) => {
  const { pre, write, cwd } = fixture(t);
  const diff = '--- a/' + source + '\n+++ b/' + source + '\n@@ -1 +1 @@\n-old\n+new\n';
  write('changes.diff', diff);
  write('../external/changes.diff', diff);
  fs.symlinkSync(path.resolve(cwd, '../external'), path.join(cwd, 'external'), 'junction');
  for (const file of ['../external/changes.diff', 'external/changes.diff']) {
    const response = pre('Bash', 'git apply ' + file);
    assert.match(response.systemMessage ?? '', /patch|repository|checkout|workspace|outside|unsafe|link/i);
    assert.doesNotMatch(JSON.stringify(response), /REQ-HRN-061|example\.ts/);
    assert.equal(fs.existsSync(path.join(cwd, log)), false, 'an external patch reached the source gate');
  }
  denied(pre('Bash', 'git apply changes.diff'), /REQ-HRN-061/);
});

test('REQ-HCD-013 denies an incomplete patch with recovery guidance before checking writes', (t) => {
  const { pre } = fixture(t);
  const incomplete = '*** Begin Patch\n*** Add File: note.txt\n+' + sentinel;
  const response = pre('apply_patch', incomplete);
  denied(response, /patch/i);
  assert.match(response.hookSpecificOutput?.permissionDecisionReason ?? '', /check|fix|correct|repair|retry|resubmit|review|provide|supply|inspect|use /i);
  allowed(pre('apply_patch', patch('*** Add File: note.txt', '+ordinary text')));
});

test('REQ-HCD-016 reports formatter failure with recovery even when the subsequent lint command succeeds', (t) => {
  const { post, write, read } = fixture(t);
  // The installed Biome refuses to format a parse error. Disabling lint isolates that failure.
  const input = 'export const bad = ;\n';
  write('example.ts', input);
  write('biome.jsonc', '{"linter":{"enabled":false}}\n');
  const warning = post(patch('*** Add File: example.ts', '+' + input.trim()), 'Success. Updated the following files:\nA example.ts', 0);
  assert.match(warning.systemMessage ?? '', /fail|biome|format/i);
  assert.match(warning.systemMessage ?? '', /npm (?:run check|ci)/);
  assert.equal(read('example.ts'), input);
});

test('REQ-HRN-182 Codex PostToolUse omits retired two-file parity reminder on docs/decisions.md and docs/design-principles.md while preserving Markdown lint warnings', (t) => {
  const { post, write } = fixture(t);
  const retiredId = 'REQ-HRN-028';
  write('docs/decisions.md', '# Decisions\n\nClean synthetic decision log entry.\n');
  write('docs/design-principles.md', '# Principles\n\nClean synthetic principle statement.\n');

  const decRes = post(patch('*** Update File: docs/decisions.md', '+# Decisions'), 'Success. Updated the following files:\nM docs/decisions.md', 0);
  assert.equal(decRes.systemMessage, undefined, `expected no systemMessage parity reminder on clean docs/decisions.md, got: ${decRes.systemMessage}`);
  assert.equal(JSON.stringify(decRes).includes(retiredId), false);

  const priRes = post(
    patch('*** Update File: docs/design-principles.md', '+# Principles'),
    'Success. Updated the following files:\nM docs/design-principles.md',
    0,
  );
  assert.equal(priRes.systemMessage, undefined, `expected no systemMessage parity reminder on clean docs/design-principles.md, got: ${priRes.systemMessage}`);
  assert.equal(JSON.stringify(priRes).includes(retiredId), false);

  // Dirty Markdown still triggers Markdown lint warning without any parity reminder.
  write('docs/decisions.md', '## Skipped H1\n\n#### Skipped H3\n');
  const dirtyRes = post(patch('*** Update File: docs/decisions.md', '+## Skipped H1'), 'Success. Updated the following files:\nM docs/decisions.md', 0);
  assert.match(dirtyRes.systemMessage ?? '', /Markdown lint failed/i);
  assert.equal((dirtyRes.systemMessage ?? '').includes(retiredId), false);
  assert.equal((dirtyRes.systemMessage ?? '').includes('docs/design-principles.md'), false);
});
