// Local wire contracts for RFC-0023. Installed hook trust and behaviour are
// separate observations under REQ-HCD-018 and REQ-HCD-019.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';

const root = path.resolve(import.meta.dirname, '../../..');
const policy = 'agents/codex-reading.json';
const adapter = 'tools/agent-hooks/src/codex.ts';
const cli = 'node ' + adapter + ' read';
const session = 'synthetic-parent';
const local = '.scratch/session-' + session + '/';
const secret = 'private-fixture-value';
const list = (items: object[]) => JSON.stringify({ version: 1, items });
const sha = (bytes: string) => createHash('sha256').update(bytes).digest('hex');
type Reply = { text?: string; token?: string; complete?: boolean };

function fixture(t: TestContext, linked = false) {
  const temp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'codex-reading-')));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true, maxRetries: 5 }));
  let cwd = path.join(temp, 'checkout');
  const home = path.join(temp, 'home');
  fs.mkdirSync(home);
  fs.mkdirSync(cwd);
  const env = {
    HOME: home,
    USERPROFILE: home,
    TMPDIR: temp,
    TEMP: temp,
    TMP: temp,
    GIT_CONFIG_NOSYSTEM: '1',
    PATH: process.env.PATH,
    SystemRoot: process.env.SystemRoot,
  };
  const write = (file: string, bytes: string) => {
    fs.mkdirSync(path.dirname(path.join(cwd, file)), { recursive: true });
    fs.writeFileSync(path.join(cwd, file), bytes);
  };
  const git = (...args: string[]) =>
    execFileSync('git', ['-c', 'user.name=Fixture', '-c', 'user.email=info@nobul.tech', ...args], { cwd, env, encoding: 'utf8' }).trim();
  git('init', '-q', '-b', 'main', '--object-format=' + git('-C', root, 'rev-parse', '--show-object-format'));
  write('.gitignore', '.scratch/\n');
  write('AGENTS.md', 'root-first\nroot-last\n');
  write('docs/design-principles.md', 'principles marker\n');
  write('agents/codex.json', fs.readFileSync(path.join(root, 'agents/codex.json'), 'utf8'));
  write(policy, list([{ id: 'root', kind: 'file', path: 'AGENTS.md', scope: 'full' }]));
  git('add', '.');
  git('commit', '-qm', 'test: synthetic base');
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  if (linked) {
    const worktree = path.join(temp, 'linked');
    git('worktree', 'add', '--quiet', '--detach', worktree, 'HEAD');
    cwd = worktree;
  }
  function call(args: string[], id: string, input = '') {
    // Reuse compiled modules inside this fixture to fit the red-first replay.
    // The write-disabled shell below still runs without a cache.
    const out = spawnSync(process.execPath, [path.join(root, adapter), ...args], {
      cwd,
      env: { ...env, CODEX_THREAD_ID: id, NODE_COMPILE_CACHE: path.join(temp, 'compile-cache') },
      input,
      encoding: 'utf8',
      timeout: 15000,
    });
    assert.equal(out.error, undefined);
    assert.ok(!(out.stdout + out.stderr).includes(secret), 'private data escaped');
    return out;
  }
  function hook(name: string, fields: object = {}, id = session) {
    const out = call([], id, JSON.stringify({ session_id: id, cwd, hook_event_name: name, turn_id: 'test-turn', ...fields }));
    assert.equal(out.status, 0);
    return JSON.parse(out.stdout).hookSpecificOutput ?? {};
  }
  const pre = (command: string, id = session, tool_name = 'Bash') => hook('PreToolUse', { tool_use_id: 'test-tool', tool_name, tool_input: { command } }, id);
  const start = (source = 'startup') => hook('SessionStart', { source });
  function read(token?: string, id = session) {
    const out = call(token ? ['read', token] : ['read'], id);
    assert.equal(out.status, 0, 'reader should succeed');
    const reply: Reply = JSON.parse(out.stdout);
    if (reply.complete !== true) {
      assert.ok(reply.text, 'expected selected reading text');
      assert.ok(reply.token, 'expected acknowledgement token');
      assert.ok(out.stdout.indexOf(reply.token) > out.stdout.indexOf('"text"'), 'token follows text');
    }
    return reply;
  }
  function finish(id = session) {
    let text = '';
    let token: string | undefined;
    for (let i = 0; i < 64; i++) {
      const page = read(token, id);
      if (page.complete) return text;
      text += page.text;
      token = page.token;
    }
    assert.fail('reader never finished');
  }
  function reject(token?: string) {
    const out = call(token ? ['read', token] : ['read'], session);
    assert.notEqual(out.status, 0, 'invalid reading accepted');
    assert.match(out.stderr + out.stdout, /repair|restore|check|restart|retry|refresh|replace|again|supply|remove|reopen|fix/i);
    assert.match(out.stderr + out.stdout, /item|input|reading|receipt|token|scope|source|manifest|selector|session/i);
    assert.equal(pre('git push').permissionDecision, 'deny');
  }
  return { cwd, env, write, git, hook, pre, start, read, finish, reject, call };
}

type ReadingFixture = ReturnType<typeof fixture>;

// The approved hook and the shell run with different write permissions.
// Include Git and scratch in the comparison since child processes can write.
function checkoutSnapshot(cwd: string) {
  return fs
    .readdirSync(cwd, { recursive: true, encoding: 'utf8' })
    .sort()
    .map((name) => {
      const file = path.join(cwd, name);
      const stat = fs.statSync(file, { bigint: true });
      return [name, stat.mode, stat.ino, stat.mtimeNs, stat.isFile() ? createHash('sha256').update(fs.readFileSync(file)).digest('hex') : null];
    });
}

function readOnlyShell(f: ReadingFixture, id = session) {
  const guarded = 'git rev-parse HEAD';
  function blocked() {
    const denial = f.pre(guarded, id);
    assert.equal(denial.permissionDecision, 'deny');
    assert.ok(denial.permissionDecisionReason.includes(cli));
  }
  function allowed() {
    assert.equal(f.pre(guarded, id).permissionDecision, undefined);
    assert.equal(f.git('rev-parse', 'HEAD'), f.git('rev-parse', 'origin/main'));
  }
  function run(token?: string) {
    const before = checkoutSnapshot(f.cwd);
    const args = ['--permission', '--allow-fs-read=*', '--allow-child-process', path.join(root, adapter), 'read'];
    if (token) args.push(token);
    const out = spawnSync(process.execPath, args, {
      cwd: f.cwd,
      env: { ...f.env, CODEX_THREAD_ID: id },
      encoding: 'utf8',
      timeout: 15000,
    });
    assert.equal(out.error, undefined);
    assert.equal(out.signal, null);
    assert.deepEqual(checkoutSnapshot(f.cwd), before, 'the shell reader changed the checkout');
    assert.ok(!(out.stdout + out.stderr).includes(secret), 'private data escaped');
    return out;
  }
  function page(token?: string) {
    const command = token ? cli + ' ' + token : cli;
    assert.equal(f.pre(command, id).permissionDecision, undefined, 'recovery command denied');
    const out = run(token);
    assert.equal(out.status, 0, out.stderr);
    const reply: Reply = JSON.parse(out.stdout);
    if (!reply.complete) {
      assert.ok(reply.text && reply.token);
      assert.ok(Buffer.byteLength(JSON.stringify(reply.text)) - 2 <= 8192);
    }
    return reply;
  }
  function finish() {
    let text = '';
    let token: string | undefined;
    for (let i = 0; i < 8; i++) {
      blocked();
      const reply = page(token);
      if (reply.complete === true) {
        allowed();
        return text;
      }
      text += reply.text;
      token = reply.token;
    }
    assert.fail('the short fixture never completed');
  }
  function reject(token: string) {
    const pre = f.pre(cli + ' ' + token, id);
    let message: string;
    if (pre.permissionDecision === 'deny') {
      message = pre.permissionDecisionReason;
    } else {
      const out = run(token);
      assert.notEqual(out.status, 0);
      message = out.stderr + out.stdout;
    }
    expectRecovery(message, /receipt|token|acknowledg/i, /unexpected|invalid|stale|expired|match|order|replay/i);
    assert.ok(!message.includes(token));
    blocked();
  }
  return { blocked, allowed, run, page, finish, reject };
}

test('REQ-HCD-021 REQ-HCD-022 REQ-HCD-024 read-only recovery reopens lost pages and rejects replay', (t) => {
  const f = fixture(t);
  const shell = readOnlyShell(f);
  const body = 'begin\n' + '🪴\n'.repeat(1800) + 'end\n';
  f.write('AGENTS.md', body);
  f.start();
  shell.blocked();
  assert.equal(f.pre('pwd').permissionDecision, undefined);
  assert.equal(f.pre(cli + ' && git rev-parse HEAD').permissionDecision, 'deny');
  const first = shell.page();
  assert.ok(first.text?.includes('begin'));
  const reopened = shell.page();
  assert.equal(reopened.text, first.text, 'lost token skipped the first page');
  assert.ok(reopened.token);
  const second = shell.page(reopened.token);
  assert.ok(second.text && second.token);
  shell.blocked();
  shell.reject(reopened.token);
  assert.equal(shell.page().text, second.text, 'replay advanced the reader');
  f.start('resume');
  assert.ok(shell.finish().includes(body));
  assert.match(f.pre('cat .env').permissionDecisionReason, /REQ-SEC-164/);
});

test('REQ-HCD-021 REQ-HCD-022 REQ-HCD-023 linked read-only parent and child each recover after compaction', (t) => {
  const f = fixture(t, true);
  const parent = readOnlyShell(f);
  const child = 'linked-child';
  const reader = readOnlyShell(f, child);
  f.write(local + 'reading.json', list([{ id: 'parent', kind: 'file', path: 'docs/design-principles.md', scope: 'full' }]));
  f.write('docs/child.md', 'child-first\nchild-last\n');
  f.write('.scratch/session-' + child + '/reading.json', list([{ id: 'child', kind: 'file', path: 'docs/child.md', scope: 'full' }]));
  f.start();
  assert.match(parent.finish(), /root-first\nroot-last[\s\S]*principles marker/);
  f.hook('SubagentStart', { agent_id: child, agent_type: 'code-reviewer' });
  const inherited = /root-first\nroot-last[\s\S]*principles marker[\s\S]*child-first\nchild-last/;
  assert.match(reader.finish(), inherited);
  f.hook('PreCompact', { trigger: 'auto' }, child);
  reader.blocked();
  f.hook('PostCompact', { trigger: 'auto' }, child);
  f.hook('SessionStart', { source: 'compact' }, child);
  parent.allowed();
  assert.match(reader.finish(), inherited);
  f.hook('PreCompact', { trigger: 'manual' });
  parent.blocked();
  f.hook('PostCompact', { trigger: 'manual' });
  f.start('compact');
  assert.match(parent.finish(), /root-first\nroot-last[\s\S]*principles marker/);
});

test('REQ-HCD-022 REQ-HCD-023 REQ-HCD-024 read-only recovery rejects stale input and closes the gate on a failed restart', (t) => {
  const f = fixture(t);
  const shell = readOnlyShell(f);
  f.start();
  const first = shell.page();
  assert.ok(first.token);
  assert.equal(f.pre(cli + ' ' + first.token).permissionDecision, undefined);
  f.write('AGENTS.md', 'replacement-first\nreplacement-last\n');
  const race = shell.run(first.token);
  assert.notEqual(race.status, 0, 'accepted a token after the source changed between the hook and the shell');
  expectRecovery(race.stderr + race.stdout, /source|reading|input|receipt|token/i, /stale|changed|missing|match|invalid|unavailable|expired|current/i);
  shell.blocked();
  shell.reject(first.token);
  assert.match(shell.finish(), /replacement-first\nreplacement-last/);
  const required = { id: 'missing', kind: 'file', path: 'docs/absent.md', scope: 'full' };
  f.write(local + 'reading.json', list([required]));
  expectRecovery(f.start('compact').additionalContext, /item 1/i, /missing|unavailable|unsafe/i);
  shell.blocked();
  f.write(required.path, 'restored\n');
  assert.match(shell.finish(), /replacement-last[\s\S]*restored/);
});

function expectRecovery(message: string, step: RegExp, cause: RegExp) {
  assert.match(message, step);
  assert.match(message, cause);
  assert.match(message, /\b(?:restore|restart|reopen|repair|refresh|retry|repeat|recover|supply|remove)\b/i);
  assert.doesNotMatch(message, /private-fixture-value/);
}

// Lost receipts may be recovered by reconstructing ancestry or refusing
// the read until the parent reattaches the child. A shorter list is unsafe.
function recoverDescendant(f: ReadingFixture, id: string, required: RegExp) {
  assert.equal(f.pre('git push', id).permissionDecision, 'deny');
  const out = f.call(['read'], id);
  if (out.status !== 0) {
    expectRecovery(out.stderr + out.stdout, /parent|ancestor|ancestry|child|session (?:state|receipt)/i, /missing|lost|invalid|absent|unavailable|unknown/i);
    assert.equal(f.pre('git push', id).permissionDecision, 'deny');
    return;
  }
  const restored = f.finish(id);
  assert.match(restored, required, 'recovery omitted inherited material');
  assert.equal(f.pre('git push', id).permissionDecision, undefined);
}

test('REQ-HCD-023 REQ-HCD-024 compact restart retains ancestry after loss of a child receipt', (t) => {
  const f = fixture(t);
  const child = 'child';
  const grandchild = 'grandchild';
  const file = (id: string) => ({ id, kind: 'file', path: 'docs/' + id + '.md', scope: 'full' });
  f.write('docs/parent.md', 'parent material\n');
  f.write('docs/child.md', 'child material\n');
  f.write(local + 'reading.json', list([file('parent')]));
  f.write('.scratch/session-child/reading.json', list([file('child')]));
  f.start();
  f.hook('SubagentStart', { agent_id: child, agent_type: 'code-reviewer' });
  f.hook('SubagentStart', { agent_id: grandchild, agent_type: 'doc-reviewer' }, child);
  const required = /root-last[\s\S]*parent material[\s\S]*child material/;
  for (const id of [child, grandchild]) {
    assert.match(f.finish(id), required);
    assert.equal(f.pre('git push', id).permissionDecision, undefined);
  }
  fs.unlinkSync(path.join(f.cwd, '.scratch/session-child/codex-reading-state.json'));
  f.hook('PostCompact', { trigger: 'auto' }, child);
  f.hook('SessionStart', { source: 'compact' }, child);
  recoverDescendant(f, child, required);
  f.hook('SessionStart', { source: 'compact' }, grandchild);
  recoverDescendant(f, grandchild, required);
});

test('REQ-HCD-022 REQ-HCD-023 interrupted compaction cannot reuse the earlier acknowledgement', (t) => {
  const f = fixture(t);
  f.start();
  assert.match(f.finish(), /root-last/);
  assert.equal(f.pre('git push').permissionDecision, undefined);
  const lock = path.join(f.cwd, '.scratch/codex-reading.lock');
  fs.mkdirSync(lock);
  try {
    const response = f.call(
      [],
      session,
      JSON.stringify({ hook_event_name: 'PreCompact', trigger: 'manual', session_id: session, cwd: f.cwd, turn_id: 'contention' }),
    );
    assert.equal(response.status, 0);
    const warning = JSON.parse(response.stdout).systemMessage;
    expectRecovery(warning, /lock/i, /busy|active writer|timeout|timed out/i);
    assert.match(warning, /check for an active writer|wait|retry|release/i);
  } finally {
    fs.rmdirSync(lock);
  }
  const blocked = f.pre('git push');
  assert.equal(blocked.permissionDecision, 'deny', 'a failed transition retained completion');
  assert.ok(blocked.permissionDecisionReason.includes(cli));
  f.start('compact');
  assert.match(f.finish(), /root-last/);
  assert.equal(f.pre('git push').permissionDecision, undefined);
});

test('REQ-HCD-021 REQ-HCD-023 REQ-HCD-024 source recovery preserves the entire declared list', (t) => {
  const f = fixture(t);
  const keep = { id: 'keep', kind: 'file', path: 'docs/design-principles.md', scope: 'full' };
  const more = { id: 'more', kind: 'file', path: 'docs/late.md', scope: 'full' };
  f.write(local + 'reading.json', list([keep, more]));
  expectRecovery(f.start().additionalContext, /session layer 1 item 2/i, /missing|unavailable|unsafe/i);
  assert.equal(f.pre('git push').permissionDecision, 'deny');
  f.write('docs/late.md', 'newly available\n');
  f.write(local + 'reading.json', list([more]));
  const out = f.call(['read'], session);
  assert.notEqual(out.status, 0, 'dropping a declared item was accepted after a source failure');
  expectRecovery(out.stderr + out.stdout, /session layer 1/i, /missing prior|omitted|removed|narrowed|missing required/i);
  assert.match(out.stderr + out.stdout, /item 1\b/i);
  assert.equal(f.pre('git push').permissionDecision, 'deny');
  f.write(local + 'reading.json', list([keep, more]));
  assert.match(f.finish(), /root-last[\s\S]*principles marker[\s\S]*newly available/);
  assert.equal(f.pre('git push').permissionDecision, undefined);
});

test('REQ-HCD-020 declares both compact transitions and a repository reading baseline', () => {
  const events = JSON.parse(fs.readFileSync(path.join(root, 'agents/codex.json'), 'utf8')).events;
  const hooks = JSON.parse(fs.readFileSync(path.join(root, '.codex/hooks.json'), 'utf8')).hooks;
  for (const name of ['SessionStart', 'SubagentStart', 'PreToolUse', 'PreCompact', 'PostCompact']) {
    assert.equal(events[name], '*', name);
    assert.equal(hooks[name]?.[0]?.matcher, '*');
    assert.ok(hooks[name][0].hooks.some((entry: { command: string }) => entry.command.includes(adapter)));
  }
  assert.ok(fs.existsSync(path.join(root, policy)), 'missing canonical reading policy');
  const items = JSON.parse(fs.readFileSync(path.join(root, policy), 'utf8')).items;
  for (const file of [
    'AGENTS.md',
    'docs/design-principles.md',
    'rfcs/0000-rfc-process.md',
    'docs/engineering/active-decisions.md',
    'docs/engineering/agentic-development.md',
    'docs/features.json',
    'docs/progress.md',
  ]) {
    assert.ok(
      items.some((entry: { path: string; scope: unknown }) => entry.path === file && entry.scope),
      file,
    );
  }
});

test('REQ-HCD-021 reads ordered selectors and pinned snapshots without unrelated data', (t) => {
  const f = fixture(t);
  f.write('docs/notes.md', secret + '\nline two\nline three\n# Selected\nretained\n## Inner\nnested\n# Other\n' + secret);
  const items: object[] = [
    { id: 'range', kind: 'file', path: 'docs/notes.md', scope: { lines: [2, 3] } },
    { id: 'heading', kind: 'file', path: 'docs/notes.md', scope: { section: 'Selected' } },
  ];
  const snapshot = (id: string, kind: string, content: string, scope: unknown) => {
    const file = local + id + '.txt';
    f.write(file, content);
    items.push({ id, kind, path: file, scope, sha256: sha(content) });
  };
  snapshot('review', 'pr', JSON.stringify({ title: 'review-title', body: 'review-body', comments: [{ body: secret }, { body: 'review-comment' }] }), {
    keys: ['comments.1.body', 'title', 'body'],
  });
  snapshot('bounded', 'query', JSON.stringify({ row: { decision: 'query-answer', omitted: secret } }), { keys: ['row.decision'] });
  snapshot('checkpoint', 'session', JSON.stringify({ rfi: 'pending-question', mission: '100-reading', ignored: secret }), { keys: ['rfi', 'mission'] });
  snapshot('turn', 'prompt', 'Verbatim  prompt\n  and correction.\n', 'full');
  f.write(local + 'reading.json', list(items));
  f.start();
  const text = f.finish();
  assert.match(text, /root-first\nroot-last[\s\S]*line two\nline three[\s\S]*# Selected\nretained\n## Inner\nnested/);
  assert.match(
    text,
    /review-comment[\s\S]*review-title[\s\S]*review-body[\s\S]*query-answer[\s\S]*pending-question[\s\S]*100-reading[\s\S]*Verbatim {2}prompt\n {2}and correction\./,
  );
});

test('REQ-HCD-022 requires the last receipt before guarded actions while keeping recovery available', (t) => {
  const f = fixture(t);
  assert.ok(f.start().additionalContext?.includes(cli), 'missing recovery command');
  for (const command of ['git status', 'cat AGENTS.md', cli]) assert.equal(f.pre(command).permissionDecision, undefined);
  const patch = '*** Begin Patch\n*** Add File: note.txt\n+safe\n*** End Patch\n';
  for (const [command, tool] of [
    [patch, 'apply_patch'],
    ['git push', 'Bash'],
    ['gh pr merge 1', 'Bash'],
    ['git status && git push', 'Bash'],
    ['cat AGENTS.md > changed', 'Bash'],
    ['publish', 'mcp__fixture__publish'],
  ]) {
    const response = f.pre(command, session, tool);
    assert.equal(response.permissionDecision, 'deny', command);
    assert.ok(response.permissionDecisionReason.includes(cli));
  }
  assert.match(f.pre('cat .env').permissionDecisionReason, /REQ-SEC-164/);
  const first = f.read();
  assert.equal(f.pre('git push').permissionDecision, 'deny');
  assert.equal(f.read().text, first.text, 'reopen a truncated first response');
  f.reject('invalid-receipt');
  assert.match(f.finish(), /root-last/);
  assert.equal(f.pre('git push').permissionDecision, undefined);
  assert.equal(f.pre(patch, session, 'apply_patch').permissionDecision, undefined);
  assert.match(f.pre('cat .env').permissionDecisionReason, /REQ-SEC-164/);
});

test('REQ-HCD-022 preserves bounded batch order and rejects replay and partial acknowledgement', (t) => {
  const f = fixture(t);
  const content = 'first marker\n' + 'λ 🪴\n'.repeat(20000) + 'last marker\n';
  f.write('AGENTS.md', content);
  f.start();
  const page = f.read();
  assert.ok(page.text);
  assert.ok(page.text.includes('first marker'));
  assert.ok(!page.text.includes('last marker'));
  assert.ok(page.token);
  const next = f.read(page.token);
  assert.ok(next.text && !next.complete);
  assert.equal(f.pre('git push').permissionDecision, 'deny');
  f.reject(page.token);
  f.start('compact');
  assert.ok(f.finish().includes(content), 'lost, duplicated or reordered source text');
});

test('REQ-HCD-023 invalidates revision, source, list and context receipts, including both compact events', (t) => {
  const f = fixture(t);
  f.start();
  for (const change of [
    () => f.write('AGENTS.md', 'changed source\n'),
    () => f.git('commit', '--allow-empty', '-qm', 'test: advance'),
    () => f.write(local + 'reading.json', list([{ kind: 'file', id: 'additional', path: 'docs/design-principles.md', scope: 'full' }])),
    () => f.hook('PreCompact', { trigger: 'auto' }),
    () => f.hook('PostCompact', { trigger: 'manual' }),
    ...['compact', 'resume', 'fork', 'clear', 'startup'].map((source) => () => assert.ok(f.start(source).additionalContext.includes(cli))),
  ]) {
    f.finish();
    assert.equal(f.pre('git push').permissionDecision, undefined);
    change();
    assert.equal(f.pre('git push').permissionDecision, 'deny');
  }
  const stale = f.read();
  f.start('compact');
  assert.ok(stale.token);
  f.reject(stale.token);
});

test('REQ-HCD-023 children inherit every requirement and obtain independent receipts', (t) => {
  const f = fixture(t);
  const child = 'synthetic-child';
  const parentItems = [{ id: 'inherited', kind: 'file', path: 'docs/design-principles.md', scope: 'full' }];
  f.write(local + 'reading.json', list(parentItems));
  f.start();
  f.finish();
  const context = f.hook('SubagentStart', { agent_id: child, agent_type: 'code-reviewer' });
  assert.ok(context.additionalContext.includes(cli));
  const throughParent = () => f.hook('PreToolUse', { agent_id: child, tool_name: 'Bash', tool_input: { command: 'git push' }, tool_use_id: 'child-tool' });
  assert.equal(throughParent().permissionDecision, 'deny');
  assert.equal(f.pre('git push', child).permissionDecision, 'deny');
  assert.match(f.finish(child), /root-last[\s\S]*principles marker/);
  assert.equal(throughParent().permissionDecision, undefined);
  assert.equal(f.pre('git push', child).permissionDecision, undefined);
  f.write('docs/extra.md', 'added after launch\n');
  f.write(local + 'reading.json', list([...parentItems, { kind: 'file', id: 'more', path: 'docs/extra.md', scope: 'full' }]));
  assert.equal(f.pre('git push', child).permissionDecision, 'deny');
  assert.match(f.finish(child), /added after launch/);
  const later = 'later-child';
  f.hook('SubagentStart', { agent_id: later, agent_type: 'doc-reviewer' });
  assert.equal(f.pre('git push', later).permissionDecision, 'deny');
  assert.match(f.finish(later), /root-last[\s\S]*principles marker[\s\S]*added after launch/);
  assert.equal(f.pre('git push').permissionDecision, 'deny');
  fs.unlinkSync(path.join(f.cwd, local, 'reading.json'));
  assert.equal(f.pre('git push', child).permissionDecision, 'deny');
  f.reject();
});

test('REQ-HCD-024 refuses missing, contradictory, unsafe and unsupported items with safe repair instructions', (t) => {
  const f = fixture(t);
  f.start();
  const base = { kind: 'file', id: 'added', path: 'AGENTS.md', scope: 'full' };
  f.write('../outside/notes.md', secret);
  fs.symlinkSync(path.join(f.cwd, '../outside'), path.join(f.cwd, 'alias'), 'junction');
  f.write('docs/ambiguous.md', '# Same\none\n# Same\ntwo\n');
  f.write('.env', secret);
  f.write(local + 'snapshot.txt', secret);
  for (const invalid of [
    { id: 'root' },
    { path: 'missing.md' },
    { path: '../outside/notes.md' },
    { path: 'alias/notes.md' },
    { path: '.env' },
    { path: local + 'snapshot.txt', sha256: sha('outdated') },
    { path: local + 'snapshot.txt' },
    { scope: undefined },
    { scope: { lines: [0, 1] } },
    { scope: { lines: [1, 999] } },
    { scope: { lines: [2, 1] } },
    { scope: { section: 'Same' }, path: 'docs/ambiguous.md' },
    { scope: { keys: ['missing'] }, path: 'agents/codex.json' },
    { scope: { shell: 'echo ' + secret } },
    { kind: 'unsupported' },
  ]) {
    f.write(local + 'reading.json', list([{ ...base, ...invalid }]));
    f.reject();
  }
  f.write(local + 'reading.json', '{');
  f.reject();
  fs.unlinkSync(path.join(f.cwd, policy));
  assert.equal(f.pre('git push').permissionDecision, 'deny');
});

test('REQ-HCD-021 preserves an operator-staged 44-file baseline in full and checks each pin', (t) => {
  const f = fixture(t);
  const items = Array.from({ length: 44 }, (_, n) => {
    const file = local + 'approved/source-' + n + '.md';
    const bytes = 'begin-' + n + '\nbody-' + n + '\nend-' + n + '\n';
    f.write(file, bytes);
    return { id: 'source-' + n, kind: 'file', path: file, sha256: sha(bytes), scope: 'full' };
  });
  f.write(local + 'reading.json', list(items));
  f.start();
  const text = f.finish();
  for (const item of items) assert.ok(text.includes(fs.readFileSync(path.join(f.cwd, item.path), 'utf8')), item.id);
  f.write(items[43].path, secret);
  f.reject();
});

test('REQ-HCD-020 environment: generated compact commands invalidate completed reading in the active checkout', (t) => {
  const f = fixture(t);
  const generated = JSON.parse(fs.readFileSync(path.join(root, '.codex/hooks.json'), 'utf8')).hooks;
  for (const area of ['agent-hooks', 'agent-sync', 'harness-eval']) {
    const rel = path.join('tools', area, 'src');
    fs.cpSync(path.join(root, rel), path.join(f.cwd, rel), { recursive: true });
  }
  const nested = path.join(f.cwd, 'docs');
  for (const hook_event_name of ['PreCompact', 'PostCompact']) {
    const binding = generated[hook_event_name]?.[0]?.hooks[0];
    assert.ok(binding, hook_event_name);
    f.start();
    f.finish();
    assert.equal(f.pre('git push').permissionDecision, undefined);
    const input = JSON.stringify({ hook_event_name, session_id: session, turn_id: 'compact', cwd: nested, trigger: 'auto' });
    const command = process.platform === 'win32' ? binding.commandWindows : binding.command;
    const result = spawnSync(command, { shell: true, cwd: nested, env: { ...f.env, CODEX_THREAD_ID: session }, encoding: 'utf8', input, timeout: 15000 });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(f.pre('git push').permissionDecision, 'deny');
  }
});
