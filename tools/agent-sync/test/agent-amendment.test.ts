// Tests for what is new in the RFC-0005 rows REQ-HRN-186 to 189 and the RFC-0041 row REQ-ISS-018 against the rows they
// supersede (TC-0005-33, 41, 51 and 55; TC-0041-01 and 02): the Antigravity tools list and the model keys that RFC-0044
// gives, the write-boundary citation REQ-HRN-187 for every roster type, and the issue-writer definitions that
// REQ-AGT-001 adds. The clauses these rows carry over unchanged stay with the tests of the superseded rows, which take
// the successor IDs in the change that implements them.

import { test } from 'node:test';
import {
  BASE_TOOLS_LINE,
  definitionPath,
  Expectations,
  entry,
  frontmatterKeys,
  frontmatterLines,
  frontmatterValue,
  makePrompt,
  makeTree,
  REPO_ROOT,
  readRepoFile,
  readRoster,
  type Tree,
  word,
} from './agent-types-helpers.ts';

/** The calling-session statement of the prompt boundary, matched after whitespace runs collapse to one space. */
const CALLING_SESSION_RE = /`git add`, `commit` and `push`[^.]*calling session/;
const RERUN_CHECK = 'npm run agents:sync -- --check';

/** The one Antigravity tools line of a definition, or what stands in its place. */
function agyToolsLines(tree: Tree, name: string): string[] {
  return frontmatterLines(tree.read(definitionPath('antigravity', name))).filter((l) => l.startsWith('tools:'));
}

/** The write-permission fields REQ-HRN-187 names on Claude Code, Cursor, Antigravity and Codex, for one type. */
function expectWritePermission(x: Expectations, tree: Tree, name: string): void {
  const claude = definitionPath('claude', name);
  x.ok(tree.exists(claude) && !frontmatterKeys(tree.read(claude)).includes('disallowedTools'), `${claude} must exist and carry no disallowedTools key`);
  const cursor = definitionPath('cursor', name);
  x.ok(frontmatterValue(tree.read(cursor), 'readonly') === 'false', `${cursor} must carry readonly: false`);
  const tools = agyToolsLines(tree, name).join(' ');
  x.ok(
    word('write_file').test(tools) && word('edit_file').test(tools),
    `${definitionPath('antigravity', name)} must list write_file and edit_file; found "${tools}"`,
  );
  const codex = definitionPath('codex', name);
  const readOnly = /^[ \t]*["']?sandbox_mode["']?[ \t]*=.*read-only/m.test(tree.read(codex) ?? '');
  x.ok(tree.exists(codex) && !readOnly, `${codex} must exist and carry no sandbox_mode key whose value holds read-only`);
}

test('REQ-HRN-186 sync generates the rfc-reviewer Antigravity definition with the tools list of REQ-AGT-003 and the check names the file when a name is deleted from it', (t) => {
  const x = new Expectations();
  // TC-0005-51: the write-permission fields on four harnesses and, on Antigravity, the tools list RFC-0044 gives.
  const tree = makeTree(t, { roster: [entry('rfc-reviewer', { profile: true }), entry('doc-reviewer', { profile: true })] });
  x.passes('sync', tree.sync());
  expectWritePermission(x, tree, 'rfc-reviewer');
  const rel = definitionPath('antigravity', 'rfc-reviewer');
  const found = agyToolsLines(tree, 'rfc-reviewer');
  x.ok(JSON.stringify(found) === JSON.stringify([BASE_TOOLS_LINE]), `${rel} must carry the one line "${BASE_TOOLS_LINE}"; found ${JSON.stringify(found)}`);
  x.passes('the check after sync', tree.check());

  // Negative control 2: one name deleted by hand from the tools line of the generated file.
  const original = tree.read(rel) ?? '';
  const edited = original.replace('grep_search, ', '');
  x.ok(edited !== original, `premise of control 2: the tools line of ${rel} holds grep_search`);
  tree.write(rel, edited);
  x.failsNaming(`(2) grep_search deleted from the tools line of ${rel}`, tree.check(), [rel, 'npm run agents:sync']);
  x.assertNone();
});

test('REQ-HRN-187 agents:sync stops, writing no file, on a role prompt that cites the superseded row and holds no REQ-HRN-187', (t) => {
  const x = new Expectations();
  // TC-0005-55 control 8, second input: the body cites superseded `REQ-HRN-183` and holds no successor citation.
  const promptRel = 'agents/prompts/doc-reviewer.md';
  const stale = makePrompt('doc-reviewer', { citation: ' (superseded `REQ-HRN-183`)' });
  const tree = makeTree(t, { roster: [entry('doc-reviewer', { profile: true }), entry('rfc-writer')], files: { [promptRel]: stale } });
  const before = tree.snapshot();
  const runs: readonly [string, ReturnType<Tree['sync']>][] = [
    ['npm run agents:sync', tree.sync()],
    [RERUN_CHECK, tree.check()],
  ];
  x.ok(JSON.stringify(tree.snapshot()) === JSON.stringify(before), 'a failed sync and a failed check must write no file');
  for (const [label, run] of runs) {
    x.failsNaming(`${label} on a prompt without REQ-HRN-187`, run, [promptRel, 'REQ-HRN-187']);
    const lines = run.stderr.split(/\r?\n/).filter((l) => l.includes(promptRel));
    x.ok(lines.length === 1, `${label}: expected one diagnostic for ${promptRel}; got ${lines.length}:\n${lines.join('\n')}`);
    x.ok(!/calling.session/i.test(lines.join('\n')), `${label}: the diagnostic must not name the calling-session statement the prompt still holds`);
    x.ok(run.stderr.includes(RERUN_CHECK), `${label}: the diagnostic must direct a rerun of ${RERUN_CHECK}; stderr:\n${run.stderr}`);
  }

  tree.write(promptRel, makePrompt('doc-reviewer'));
  x.passes('negative control: sync with the REQ-HRN-187 citation restored', tree.sync());
  x.assertNone();
});

test('REQ-HRN-187 sync gives a roster type beyond the five earlier roles file-write permission and holds its prompt to the boundary statement', (t) => {
  const x = new Expectations();
  // The successor row covers each type of the roster; rfc-writer was outside the scope of the row it supersedes.
  const promptRel = 'agents/prompts/rfc-writer.md';
  const tree = makeTree(t, { roster: [entry('doc-reviewer', { profile: true }), entry('rfc-writer')] });
  x.passes('sync', tree.sync());
  expectWritePermission(x, tree, 'rfc-writer');
  x.passes('the check after sync', tree.check());

  tree.write(promptRel, makePrompt('rfc-writer', { citation: '' }));
  x.failsNaming('sync on an rfc-writer prompt without REQ-HRN-187', tree.sync(), [promptRel, 'REQ-HRN-187']);
  x.failsNaming('the check on an rfc-writer prompt without REQ-HRN-187', tree.check(), [promptRel, 'REQ-HRN-187']);
  x.assertNone();
});

test('REQ-HRN-187 the canonical prompt of every roster type of this repository cites REQ-HRN-187 and leaves git add, commit and push to the calling session', () => {
  const roster = readRoster(REPO_ROOT);
  const x = new Expectations();
  for (const e of roster) {
    // Read as the sync reads it: the body after the YAML frontmatter, with each whitespace run collapsed to one space.
    const body = (readRepoFile(REPO_ROOT, e.prompt) ?? '')
      .replace(/\r\n/g, '\n')
      .replace(/^---\n[\s\S]*?\n---(?:\n|$)/, '')
      .replace(/\s+/g, ' ');
    x.ok(body.includes('REQ-HRN-187'), `${e.prompt} must cite REQ-HRN-187 in its body at its write boundary`);
    x.ok(CALLING_SESSION_RE.test(body), `${e.prompt} must state that \`git add\`, \`commit\` and \`push\` stay with the calling session or mission`);
  }
  x.assertNone();
});

test('REQ-HRN-188 sync generates the doc-reviewer, code-reviewer and compliance-verifier Antigravity definitions with model inherit, the tools list of REQ-AGT-003 and their profile bodies', (t) => {
  const x = new Expectations();
  // TC-0005-33, the clause on .agents/agents/{doc-reviewer,code-reviewer,compliance-verifier}.md.
  const names = ['doc-reviewer', 'code-reviewer', 'compliance-verifier'];
  const tree = makeTree(t, { roster: names.map((name) => entry(name, { profile: true })) });
  x.passes('sync', tree.sync());
  for (const name of names) {
    const rel = definitionPath('antigravity', name);
    const text = tree.read(rel);
    x.ok(frontmatterValue(text, 'name') === name, `${rel} must carry name: ${name}`);
    x.ok((frontmatterValue(text, 'description') ?? '') !== '', `${rel} must carry a description`);
    x.ok(frontmatterValue(text, 'model') === 'inherit', `${rel} must carry model: inherit`);
    const found = agyToolsLines(tree, name);
    x.ok(JSON.stringify(found) === JSON.stringify([BASE_TOOLS_LINE]), `${rel} must carry the one line "${BASE_TOOLS_LINE}"; found ${JSON.stringify(found)}`);
    x.ok((text ?? '').includes(`Context profile: ${name}`), `${rel} must hold the body of its profile after the prompt`);
  }
  x.passes('the check after sync', tree.check());
  x.assertNone();
});

test('REQ-HRN-189 sync generates compliance-verifier with model opus for Claude Code and no model key for Cursor, each with write permission', (t) => {
  const x = new Expectations();
  // TC-0005-41, the compliance-verifier clause: the model key or its absence as REQ-AGT-005 gives it.
  const tree = makeTree(t, { roster: [entry('compliance-verifier', { profile: true })] });
  x.passes('sync', tree.sync());
  expectWritePermission(x, tree, 'compliance-verifier');
  const claude = definitionPath('claude', 'compliance-verifier');
  const model = frontmatterValue(tree.read(claude), 'model');
  x.ok(model === 'opus', `${claude} must carry model: opus; found ${model ?? 'no model key'}`);
  const cursor = definitionPath('cursor', 'compliance-verifier');
  x.ok(tree.exists(cursor) && !frontmatterKeys(tree.read(cursor)).includes('model'), `${cursor} must exist and carry no model key`);
  x.ok(tree.exists(definitionPath('antigravity', 'compliance-verifier')), '.agents/agents/compliance-verifier.md must exist alongside');
  x.passes('the check after sync', tree.check());
  x.assertNone();
});

test('REQ-ISS-018 sync generates the issue-writer definitions that REQ-AGT-001 adds with the tool keys of REQ-AGT-003, and the check names a hand-edited .opencode/agents/issue-writer.md', (t) => {
  const x = new Expectations();
  // TC-0041-02 (unit) with the negative control of TC-0041-01.
  const tree = makeTree(t, { roster: [entry('issue-writer', { profile: true })] });
  x.passes('sync', tree.sync());
  const added = [definitionPath('grok', 'issue-writer'), definitionPath('opencode', 'issue-writer')];
  for (const rel of added) x.ok(tree.exists(rel), `sync must generate ${rel}`);
  for (const harness of ['claude', 'cursor', 'grok', 'opencode'] as const) {
    const rel = definitionPath(harness, 'issue-writer');
    x.ok(!frontmatterKeys(tree.read(rel)).includes('tools'), `${rel} must carry no tools allow-list`);
  }
  const found = agyToolsLines(tree, 'issue-writer');
  x.ok(
    JSON.stringify(found) === JSON.stringify([BASE_TOOLS_LINE]),
    `.agents/agents/issue-writer.md must carry the one line "${BASE_TOOLS_LINE}"; found ${JSON.stringify(found)}`,
  );
  x.passes('the check after sync', tree.check());

  const rel = definitionPath('opencode', 'issue-writer');
  const original = tree.read(rel);
  x.ok(original !== undefined, `premise of the negative control: sync wrote ${rel}`);
  tree.write(rel, `${original ?? ''}\nOne line edited by hand.\n`);
  x.failsNaming(`one line edited by hand in ${rel}`, tree.check(), [rel]);
  x.passes('sync after the hand edit', tree.sync());
  x.passes('the check after sync', tree.check());
  x.ok(tree.read(rel) === original, `sync must restore the generated text of ${rel}`);
  x.assertNone();
});

test('REQ-ISS-018 environment: this repository holds the issue-writer definitions that REQ-AGT-001 adds, in step with their sources', () => {
  const roster = readRoster(REPO_ROOT);
  const x = new Expectations();
  x.ok(
    roster.some((e) => e.name === 'issue-writer'),
    'agents/agent-types.json must hold an issue-writer entry',
  );
  const prompt = readRepoFile(REPO_ROOT, 'agents/prompts/issue-writer.md') ?? '';
  const heading = prompt.split(/\r?\n/).find((l) => l.startsWith('# ')) ?? '';
  x.ok(heading !== '', 'premise: agents/prompts/issue-writer.md holds a first-level heading');
  for (const rel of [definitionPath('grok', 'issue-writer'), definitionPath('opencode', 'issue-writer')]) {
    const text = readRepoFile(REPO_ROOT, rel);
    x.ok(text !== undefined, `${rel} must exist`);
    x.ok((text ?? '').includes(heading), `${rel} must hold the saved prompt (its heading "${heading}")`);
  }
  x.assertNone();
});
