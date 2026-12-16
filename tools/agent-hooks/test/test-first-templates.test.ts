// Exercise the hook entry points with synthetic wire events. Native harness
// discovery and invocation are separate checks (#166 and #216).
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';

const call = "test('REQ-HRN-061 synthetic case', () => {});";

function fixture(t: TestContext, module: string, linked = false) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-templates-')));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  const cwd = path.join(dir, 'repo');
  const home = path.join(dir, 'home');
  fs.mkdirSync(home);
  fs.mkdirSync(path.join(cwd, '.agents'), { recursive: true });
  fs.mkdirSync(path.join(cwd, 'agents'), { recursive: true });
  const env = {
    HOME: home,
    USERPROFILE: home,
    TMPDIR: dir,
    TMP: dir,
    TEMP: dir,
    PATH: process.env.PATH,
    SystemRoot: process.env.SystemRoot,
    GIT_CONFIG_NOSYSTEM: '1',
  };
  const git = (root: string, ...args: string[]) => execFileSync('git', args, { cwd: root, env, encoding: 'utf8' }).trim();
  const format = git(import.meta.dirname, 'rev-parse', '--show-object-format');
  git(cwd, 'init', '-q', '-b', 'main', '--object-format=' + format);
  git(cwd, 'config', 'user.name', 'Fixture');
  git(cwd, 'config', 'user.email', 'fixture@example.com');
  fs.writeFileSync(path.join(cwd, 'agents/gate-modes.json'), '{"test-first":"enforce"}\n');
  git(cwd, 'add', 'agents/gate-modes.json');
  git(cwd, 'commit', '-qm', 'chore: enforce test-first');
  git(cwd, 'update-ref', 'refs/remotes/origin/main', 'HEAD');

  const target = linked ? path.join(dir, 'linked') : cwd;
  if (linked) git(cwd, 'worktree', 'add', '-q', '-b', 'fix/fixture', target);
  else git(cwd, 'switch', '-qc', 'fix/fixture');
  const [workspace, name] = module.split('/');
  const source = 'tools/' + workspace + '/src/' + name + '.ts';
  const file = path.join(target, source);
  const spec = path.join(target, 'tools', workspace, 'test', name + '.test.ts');
  fs.mkdirSync(path.dirname(spec), { recursive: true });
  const log = path.resolve(target, git(target, 'rev-parse', '--git-dir'), 'viewsesh/test-first.jsonl');

  function write(body: string, state: 'untracked' | 'staged' | 'committed' = 'untracked') {
    fs.writeFileSync(spec, body + '\n');
    if (state !== 'untracked') git(target, 'add', spec);
    if (state === 'committed') git(target, 'commit', '-qm', 'test: cover the synthetic case');
  }

  function invoke(via: 'claude' | 'cursor' | 'agy' | 'codex', event: object, decision: 'deny' | 'allow') {
    const script = path.resolve(import.meta.dirname, '../src', via === 'codex' ? 'codex.ts' : 'test-first.ts');
    const args = via === 'codex' ? [script] : [script, '--via', via];
    const input = JSON.stringify({ cwd, ...event });
    const before = fs.existsSync(log) ? fs.readFileSync(log, 'utf8') : '';
    const hookDir = via === 'agy' ? path.join(cwd, '.agents') : cwd;
    const result = spawnSync(process.execPath, args, { cwd: hookDir, env, input, encoding: 'utf8', timeout: 15000 });
    assert.ifError(result.error);
    const { status, stderr, stdout } = result;
    const after = fs.existsSync(log) ? fs.readFileSync(log, 'utf8') : '';
    if (linked) assert.equal(fs.existsSync(path.join(cwd, '.git/viewsesh/test-first.jsonl')), false);
    if (decision === 'allow') {
      assert.equal(status, 0, stderr);
      assert.equal(stderr, '');
      if (via === 'codex') {
        const response = JSON.parse(stdout || '{}');
        assert.equal(response.systemMessage, undefined);
        assert.notEqual(response.hookSpecificOutput?.permissionDecision, 'deny', stdout);
      } else assert.equal(stdout, '');
      assert.equal(after, before);
      return;
    }

    assert.equal(status, via === 'agy' || via === 'codex' ? 0 : 2, stderr);
    assert.ok(stdout.trim(), 'expected explicit denial');
    const response = JSON.parse(stdout);
    const hook = response.hookSpecificOutput;
    assert.equal(via === 'codex' ? hook?.permissionDecision : via === 'agy' ? response.decision : response.permission, 'deny', stdout);
    const reason = via === 'codex' ? hook.permissionDecisionReason : via === 'agy' ? response.reason : stderr;
    if (via === 'codex') assert.match(reason, /source write/);
    else assert.ok(reason.includes(source), reason);
    assert.match(reason, /REQ-HRN-061/);
    assert.match(reason, /add a requirement-named test/i);
    assert.match(reason, /test-first-bypass/);
    const row = JSON.parse(after.slice(before.length));
    assert.deepEqual([row.path, row.branch, row.mode, row.decision], [source, 'fix/fixture', 'enforce', 'deny']);
  }

  return { write, invoke, file, source };
}

test('REQ-HRN-061 recognizes a committed test after an interpolated default argument', (t) => {
  const { write, invoke, file } = fixture(t, 'agent-hooks/test-first');
  const edit = { hook_event_name: 'PreToolUse', tool_name: 'Edit', tool_input: { file_path: file, old_string: 'a', new_string: 'b' } };
  invoke('claude', edit, 'deny');
  write(`function meta(root, log = \`\${root}/fixture.log\`) { return log; }\n` + call, 'committed');
  invoke('claude', edit, 'allow');
});

test('REQ-HRN-061 finds an untracked test after interpolation in the linked checkout receiving the write', (t) => {
  const { write, invoke, file } = fixture(t, 'agent-hooks/pr-preflight', true);
  const event = { hook_event_name: 'PreToolUse', tool_name: 'write', tool_input: { file_path: file, content: 'export {};' } };
  const helper = `const finding = "fixture";\nconst result = { stdout: \`\${finding}\\n\` };`;
  write(helper);
  invoke('claude', event, 'deny');
  write(helper + '\n' + call);
  invoke('claude', event, 'allow');
});

test('REQ-HRN-061 sees a staged test after nested templates, escaped delimiters and multiple substitutions', (t) => {
  const { write, invoke, file } = fixture(t, 'harness-eval/status');
  const event = { hookEventName: 'PreToolUse', toolCall: { name: 'write_file', args: { Path: file, Content: 'export {};' } } };
  invoke('agy', event, 'deny');
  write(`const before = "start";\nconst after = \`\${before}\`;\n` + call, 'staged');
  invoke('agy', event, 'allow');
  write(`const text = \`\\\` \\\${literal} \${{ value: \`inner \${1}\` }.value} \${2} end\`;\n` + call, 'staged');
  invoke('agy', event, 'allow');
});

test('REQ-HRN-061 ignores test-like text in a template tail even after a nested expression', (t) => {
  const { write, invoke, file } = fixture(t, 'agent-hooks/test-first');
  const event = { hook_event_name: 'preToolUse', cursor_version: '3.0.0', tool_name: 'Write', tool_input: { file_path: file, content: 'export {};' } };
  for (const prefix of ['plain ', `\\\${escaped} `, `\${1} `, `\${{ value: \`\${1}\` }.value} `]) {
    write('const text = `' + prefix + call + '`;');
    invoke('cursor', event, 'deny');
  }
});

test('REQ-HRN-061 REQ-HCD-013 Codex distinguishes a template tail from a later requirement test', (t) => {
  const { write, invoke, source } = fixture(t, 'harness-eval/status');
  const event = { session_id: 'fixture', hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'echo value > ' + source } };
  invoke('codex', event, 'deny');
  write(`const before = "start";\nconst text = \`\${before} ` + call + '`;');
  invoke('codex', event, 'deny');
  write(`const before = "start";\nconst text = \`\${before}\`;\n` + call);
  invoke('codex', event, 'allow');
});

test('REQ-HRN-061 a brace in a regular expression inside interpolation leaves later test calls visible', (t) => {
  const { write, invoke, file } = fixture(t, 'agent-hooks/test-first');
  const event = { hook_event_name: 'PreToolUse', tool_name: 'Write', tool_input: { file_path: file, content: 'export {};' } };
  for (const expression of ['"x".replace(/[{]/g, "")', '/[{]/.test("x")', '/[`]/.test("x")', '12 / 2']) {
    write('const result = `${' + expression + '}`;\n' + call);
    invoke('claude', event, 'allow');
  }
});

test('REQ-HRN-061 a regular expression cannot turn literal tail text into a requirement test', (t) => {
  const { write, invoke, file } = fixture(t, 'agent-hooks/test-first');
  const event = { hook_event_name: 'PreToolUse', tool_name: 'Write', tool_input: { file_path: file, content: 'export {};' } };
  for (const expression of ['"x".replace(/[{]/g, "")', '/[{]/.test("x")', '/[}]/.test("x")', '12 / 2']) {
    write('const result = `${' + expression + '} ' + call + '`;');
    invoke('claude', event, 'deny');
  }
});

function checkSlashContext(t: TestContext, expressions: string[]) {
  const { write, invoke, file } = fixture(t, 'agent-hooks/test-first');
  const event = { hook_event_name: 'PreToolUse', tool_name: 'Write', tool_input: { file_path: file, content: 'export {};' } };
  for (const expression of expressions) {
    const prefix = 'let v = 4; const obj = { of: 3, return: 2 }; const text = `${' + expression + '} / ';
    write(prefix + call + '`;');
    invoke('claude', event, 'deny');
    write(prefix + '`;\n' + call);
    invoke('claude', event, 'allow');
  }
}

test('REQ-HRN-061 division after a postfix operator or keyword property leaves slash text in the template', (t) => {
  checkSlashContext(t, ['v / 2', 'v++ / 2', 'v-- / 2', 'obj.of / 2', 'obj.return / 2']);
});

test('REQ-HRN-061 a regular expression after an if condition keeps braces in its character class', (t) => {
  checkSlashContext(t, ['(() => { if (v) /[{]/.test("x"); return v; })()', '(() => { if ((v)) /[{]/.test("x"); return v; })()']);
});

test('REQ-HRN-061 distinguishes the identifier of from the operator in a for-of loop within a template', (t) => {
  const { write, invoke, file } = fixture(t, 'agent-hooks/test-first');
  const event = { hook_event_name: 'PreToolUse', tool_name: 'Write', tool_input: { file_path: file, content: 'export {};' } };
  for (const expression of ['of / 2', 'obj.if() / 2', '(() => { for (const ch of /[{]/.source) return ch; })()']) {
    const prefix = 'const of = 2; const obj = { if() { return of; } }; const text = `${' + expression + '} / ';
    write(prefix + call + '`;');
    invoke('claude', event, 'deny');
    write(prefix + '`;\n' + call);
    invoke('claude', event, 'allow');
  }
});
