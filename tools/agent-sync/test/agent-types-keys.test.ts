// Tests for RFC-0044 REQ-AGT-002, 003 and 005 to 008 (D2f16-001 to 004, D2f16-021, D2f16-046, D2f16-047, D40ff-008),
// TC-0044-01 cases 02, 03, 05a, 05b, 06, 07 and 08 with their on-disk negative controls. The controls that alter the
// generator template are in agent-types-template.test.ts.

import { test } from 'node:test';
import {
  BASE_TOOLS_LINE,
  CARBON_SENTENCE,
  definitionPath,
  definitionPaths,
  Expectations,
  entry,
  frontmatterKeys,
  frontmatterLines,
  frontmatterValue,
  type Harness,
  lineNumber,
  lineOf,
  makePrompt,
  makeTree,
  NEON_SENTENCE,
  ROSTER_REL,
  rosterText,
  tomlTopLevelKeys,
  typeWord,
  withFrontmatterLine,
  withoutFrontmatterKey,
  word,
} from './agent-types-helpers.ts';

test('REQ-AGT-002 the check passes on a dispatch reference to a roster type and fails naming the file, line and type of any other', (t) => {
  const x = new Expectations();
  const promptRel = 'agents/prompts/rfc-writer.md';
  // TC-0044-01 case 02: a span that names a roster type, and a fenced code block that holds the span `agent:research`.
  const promptWith = (span: string): string =>
    makePrompt('rfc-writer', { lines: [`Send each changed file to \`${span}\` for review.`, '', '```text', 'Example: `agent:research`', '```'] });
  const tree = makeTree(t, {
    roster: [entry('doc-reviewer', { profile: true }), entry('rfc-writer')],
    files: { [promptRel]: promptWith('agent:doc-reviewer') },
  });
  x.passes('sync', tree.sync());
  x.passes('the check on a dispatch reference that names a roster type, with agent:research inside a fence', tree.check());

  const line = lineOf(promptWith('agent:research'), 'Send each changed file');
  x.ok(line === 10, `premise: the span outside the fence sits on line 10 of the fixture prompt, got ${line}`);
  // Each control is synced first, so the definitions match their source and the dispatch reference is the one defect.
  const controls: readonly [string, string, string][] = [
    ['(1) span changed to agent:research, absent from the roster', promptWith('agent:research'), 'research'],
    ['(2) the prompt of control 1 with carriage-return and line-feed line endings', promptWith('agent:research').replaceAll('\n', '\r\n'), 'research'],
    ['(3) span changed to agent:Doc Reviewer', promptWith('agent:Doc Reviewer'), 'Doc Reviewer'],
  ];
  for (const [label, prompt, type] of controls) {
    tree.write(promptRel, prompt);
    x.passes(`${label}: sync keeps running`, tree.sync());
    x.failsNaming(label, tree.check(), [promptRel, lineNumber(line), word(type)]);
  }
  x.assertNone();
});

test('REQ-AGT-003 generated definitions carry the tool keys of each path and the check fails naming the file and key of an on-disk breach', (t) => {
  const x = new Expectations();
  // TC-0044-01 case 03. The doc-reviewer prompt holds a `tools: [Read]` line in its body, after the frontmatter (control 4).
  const tree = makeTree(t, {
    roster: [entry('doc-reviewer', { profile: true }), entry('rfc-writer', { antigravityTools: ['search_web'] })],
    files: { 'agents/prompts/doc-reviewer.md': makePrompt('doc-reviewer', { lines: ['tools: [Read]'] }) },
  });
  x.passes('sync', tree.sync());
  const rel = (harness: Harness): string => definitionPath(harness, 'doc-reviewer');
  const forbidden: readonly [Harness, readonly string[]][] = [
    ['claude', ['tools']],
    ['cursor', ['tools']],
    ['grok', ['readonly', 'tools', 'disallowedTools']],
    ['opencode', ['permissions', 'permission', 'tools']],
  ];
  for (const [harness, keys] of forbidden) {
    const text = tree.read(rel(harness));
    x.ok(text !== undefined, `${rel(harness)} must exist`);
    const present = frontmatterKeys(text).filter((key) => keys.includes(key));
    x.ok(present.length === 0, `${rel(harness)} must carry no ${keys.join(', ')} key; found ${present.join(', ')}`);
  }
  const codexKeys = tomlTopLevelKeys(tree.read(rel('codex')));
  x.ok(
    tree.exists(rel('codex')) && !codexKeys.includes('features'),
    `${rel('codex')} must exist and carry no features key; top-level keys: ${codexKeys.join(', ')}`,
  );

  const agyTools = (name: string): string[] => frontmatterLines(tree.read(definitionPath('antigravity', name))).filter((l) => l.startsWith('tools:'));
  x.ok(
    JSON.stringify(agyTools('doc-reviewer')) === JSON.stringify([BASE_TOOLS_LINE]),
    `${rel('antigravity')} must carry the one line "${BASE_TOOLS_LINE}"; found ${JSON.stringify(agyTools('doc-reviewer'))}`,
  );
  const withSearch = `${BASE_TOOLS_LINE.slice(0, -1)}, search_web]`;
  x.ok(
    JSON.stringify(agyTools('rfc-writer')) === JSON.stringify([withSearch]),
    `.agents/agents/rfc-writer.md must carry the base set, then the entry's antigravityTools: "${withSearch}"; found ${JSON.stringify(agyTools('rfc-writer'))}`,
  );
  x.ok(
    (tree.read(rel('claude')) ?? '').split('\n').includes('tools: [Read]'),
    `premise of control 4: the body of ${rel('claude')} holds the line "tools: [Read]"`,
  );
  x.passes('the check after sync, with a tools line in a definition body (control 4)', tree.check());

  // Control 1: each forbidden key written into the frontmatter, or among the top-level TOML keys, of the on-disk files
  // outside .agents/agents/, one at a time.
  const plants: readonly [Harness, string, string][] = [
    ['claude', 'tools: [Read]', 'tools'],
    ['cursor', 'tools: [Read]', 'tools'],
    ['grok', 'readonly: true', 'readonly'],
    ['grok', 'tools: [Read]', 'tools'],
    ['grok', 'disallowedTools: [Edit]', 'disallowedTools'],
    ['codex', 'features = { web_search = true }', 'features'],
    ['codex', '"features" = { web_search = true }', 'features'],
    ['opencode', 'permissions: {}', 'permissions'],
    ['opencode', 'permission: {}', 'permission'],
    ['opencode', 'tools: {}', 'tools'],
  ];
  for (const [harness, planted, key] of plants) {
    const label = `(1) ${planted} written into ${rel(harness)}`;
    const original = tree.read(rel(harness));
    if (original === undefined) {
      x.ok(false, `${label}: premise: sync wrote ${rel(harness)}`);
      continue;
    }
    tree.write(rel(harness), harness === 'codex' ? `${original}${planted}\n` : withFrontmatterLine(original, planted));
    const run = tree.check();
    tree.write(rel(harness), original);
    x.failsNaming(label, run, [rel(harness), word(key)]);
  }

  // Control 2: the on-disk Antigravity definition with its tools line deleted, a base name removed and an extra name added.
  const agyRel = rel('antigravity');
  const agyOriginal = tree.read(agyRel) ?? '';
  const edits: readonly [string, string][] = [
    ['(2) the tools line deleted', withoutFrontmatterKey(agyOriginal, 'tools')],
    ['(2) grep_search removed from the tools line', agyOriginal.replace('grep_search, ', '')],
    ['(2) search_web added to the tools line', agyOriginal.replace('run_workflow]', 'run_workflow, search_web]')],
  ];
  for (const [label, edited] of edits) {
    x.ok(edited !== agyOriginal, `${label}: premise: the edit changes ${agyRel}`);
    tree.write(agyRel, edited);
    const run = tree.check();
    tree.write(agyRel, agyOriginal);
    x.failsNaming(`${label} in ${agyRel}`, run, [agyRel, word('tools')]);
  }
  x.assertNone();
});

test('REQ-AGT-005 Claude Code definitions carry model fable for rfc-writer and rfc-reviewer and model opus otherwise, and the check names another value or a missing key', (t) => {
  const x = new Expectations();
  // TC-0044-01 case 05a.
  const tree = makeTree(t, { roster: [entry('rfc-writer'), entry('rfc-reviewer', { profile: true }), entry('doc-reviewer', { profile: true })] });
  x.passes('sync', tree.sync());
  const expected: readonly [string, string][] = [
    ['rfc-writer', 'fable'],
    ['rfc-reviewer', 'fable'],
    ['doc-reviewer', 'opus'],
  ];
  for (const [name, model] of expected) {
    const rel = definitionPath('claude', name);
    const found = frontmatterValue(tree.read(rel), 'model');
    x.ok(found === model, `${rel} must carry model: ${model}; found ${found === undefined ? 'no model key or no file' : `model: ${found}`}`);
  }
  x.passes('the check after sync', tree.check());

  const rel = definitionPath('claude', 'doc-reviewer');
  const original = tree.read(rel) ?? '';
  const controls: readonly [string, string, string][] = [
    ['(1) model: inherit written into the on-disk file', withFrontmatterLine(original, 'model: inherit', 'model'), 'inherit'],
    ['(2) the model line deleted from the on-disk file', withoutFrontmatterKey(original, 'model'), 'model'],
  ];
  for (const [label, edited, named] of controls) {
    tree.write(rel, edited);
    const run = tree.check();
    tree.write(rel, original);
    x.failsNaming(`${label} ${rel}`, run, [rel, word(named)]);
  }
  x.assertNone();
});

test('REQ-AGT-005 Antigravity definitions carry model inherit, the other four paths carry no model key, and the check names a planted value', (t) => {
  const x = new Expectations();
  // TC-0044-01 case 05b: the generated text of one type on the five paths other than .claude/agents/.
  const tree = makeTree(t, { roster: [entry('doc-reviewer', { profile: true })] });
  x.passes('sync', tree.sync());
  const agyRel = definitionPath('antigravity', 'doc-reviewer');
  const agyModel = frontmatterValue(tree.read(agyRel), 'model');
  x.ok(agyModel === 'inherit', `${agyRel} must carry model: inherit; found ${agyModel ?? 'no model key or no file'}`);
  for (const harness of ['cursor', 'grok', 'opencode'] as const) {
    const rel = definitionPath(harness, 'doc-reviewer');
    x.ok(tree.exists(rel) && !frontmatterKeys(tree.read(rel)).includes('model'), `${rel} must exist and carry no model key`);
  }
  const codexRel = definitionPath('codex', 'doc-reviewer');
  x.ok(tree.exists(codexRel) && !tomlTopLevelKeys(tree.read(codexRel)).includes('model'), `${codexRel} must exist and carry no model key`);
  x.passes('the check after sync', tree.check());

  // Control 1: model = "x" added to the on-disk Codex file, and model: pro written into the Antigravity file.
  tree.write(codexRel, `${tree.read(codexRel) ?? ''}model = "x"\n`);
  tree.write(agyRel, withFrontmatterLine(tree.read(agyRel) ?? '', 'model: pro', 'model'));
  const run = tree.check();
  // The row asks the check to name the value or the key. The value x is one letter, so it counts only quoted as "x".
  x.failsNaming(`(1) model = "x" added to ${codexRel}`, run, [codexRel, new RegExp(`${word('model').source}|"x"`)]);
  x.failsNaming(`(1) model: pro written into ${agyRel}`, run, [agyRel, word('pro')]);
  x.assertNone();
});

test('REQ-AGT-006 the Antigravity description ends with the Carbon sentence for rfc-reviewer and the Neon sentence otherwise, and the check names a missing sentence', (t) => {
  const x = new Expectations();
  // TC-0044-01 case 06.
  const tree = makeTree(t, { roster: [entry('rfc-reviewer', { profile: true }), entry('doc-reviewer', { profile: true })] });
  x.passes('sync', tree.sync());
  const expected: readonly [string, string][] = [
    ['rfc-reviewer', CARBON_SENTENCE],
    ['doc-reviewer', NEON_SENTENCE],
  ];
  for (const [name, sentence] of expected) {
    const rel = definitionPath('antigravity', name);
    const description = frontmatterValue(tree.read(rel), 'description') ?? '';
    x.ok(description.endsWith(sentence), `the description of ${rel} must end with "${sentence}"; found "${description}"`);
  }
  x.passes('the check after sync', tree.check());

  // Control 1: the on-disk doc-reviewer description cut to end with "Launch from a session on Neon.".
  const rel = definitionPath('antigravity', 'doc-reviewer');
  const original = tree.read(rel) ?? '';
  const cut = original.replace(NEON_SENTENCE, 'Launch from a session on Neon.');
  x.ok(cut !== original, `premise of control 1: the on-disk ${rel} holds "${NEON_SENTENCE}"`);
  tree.write(rel, cut);
  x.failsNaming(`(1) the description of ${rel} cut to end with "Launch from a session on Neon."`, tree.check(), [rel, NEON_SENTENCE]);
  x.assertNone();
});

test('REQ-AGT-007 the check passes on a code span and a link to another file and fails naming every generated definition, its line and the prompt for an inline link to the inlined prompt or profile', (t) => {
  const x = new Expectations();
  const promptRel = 'agents/prompts/issue-writer.md';
  // TC-0044-01 case 07: the profile path in a code span beside `git show <base>:`, and a link to another file.
  const base = [
    'Review rules come from `git show <base>:` with `agents/profiles/issue-writer.md` as the path.',
    '',
    'Follow [RFC-0041](../../rfcs/0041-github-issue-governance.md) for the issue schema.',
    '',
  ];
  const tree = makeTree(t, {
    roster: [entry('issue-writer', { profile: true }), entry('doc-reviewer', { profile: true })],
    files: { [promptRel]: makePrompt('issue-writer', { lines: base }) },
  });
  x.passes('sync', tree.sync());
  x.passes('the check on a prompt that names its profile in a code span and links another file', tree.check());

  const controls: readonly [string, string, string][] = [
    [
      '(1) a root-relative link to its own profile',
      'Read [agents/profiles/issue-writer.md](../../agents/profiles/issue-writer.md) first.',
      '[agents/profiles/issue-writer.md](',
    ],
    ['(2) a sibling-directory link to its own profile', 'Read the [profile](../profiles/issue-writer.md) first.', '[profile]('],
    ['(3) a link to its own prompt with a fragment', 'See [this prompt](issue-writer.md#scope) for the scope.', '[this prompt]('],
  ];
  for (const [label, linkLine, needle] of controls) {
    const prompt = makePrompt('issue-writer', { lines: [...base, linkLine] });
    tree.write(promptRel, prompt);
    x.passes(`${label}: sync keeps running`, tree.sync());
    const run = tree.check();
    x.ok(run.stderr.includes(promptRel), `${label}: the check must name the source file ${promptRel}; stderr:\n${run.stderr}`);
    // "Its line" is read as the link's line in the generated file; the link's line in the source prompt is accepted too.
    const sourceLine = lineNumber(lineOf(prompt, needle)).source;
    for (const rel of definitionPaths('issue-writer')) {
      const line = lineOf(tree.read(rel) ?? '', needle);
      if (line === 0) {
        x.ok(false, `${label}: premise: the generated ${rel} holds the link ${needle}...)`);
        continue;
      }
      x.failsNaming(`${label}: ${rel}`, run, [rel, new RegExp(`${lineNumber(line).source}|${sourceLine}`)]);
    }
    const other = definitionPaths('doc-reviewer').filter((rel) => run.stderr.includes(rel));
    x.ok(other.length === 0, `${label}: the check must name no doc-reviewer definition; named ${other.join(', ')}`);
  }
  x.assertNone();
});

test('REQ-AGT-008 the check passes when a new type names its own existing agent RFC and fails naming the type and the path otherwise', (t) => {
  const x = new Expectations();
  // TC-0044-01 case 08: three existing types without an RFC path, and researcher naming a fixture agent RFC.
  const existing = [entry('doc-reviewer', { profile: true }), entry('rfc-writer'), entry('hook-writer')];
  const researcher = entry('researcher', { rfc: 'rfcs/9001-agent-researcher.md' });
  const rfcFile = (title: string): string => `# ${title}\n\nFixture RFC.\n`;
  const tree = makeTree(t, {
    roster: [...existing, researcher],
    files: {
      'agents/prompts/hook-writer.md': makePrompt('hook-writer'),
      'agents/prompts/researcher.md': makePrompt('researcher'),
      'rfcs/9001-agent-researcher.md': rfcFile('RFC-9001: Agent — researcher'),
      'rfcs/0005-agent-harness.md': rfcFile('RFC-0005: Agent harness'),
      'rfcs/9002-agent-code-agent.md': rfcFile('RFC-9002: Agent — code-agent'),
      'rfcs/9003-researcher.md': rfcFile('RFC-9003: Researcher'),
    },
  });
  x.passes('sync', tree.sync());
  x.passes('the check on a roster whose new type names its own existing agent RFC', tree.check());

  const { rfc: _rfc, ...withoutRfc } = researcher;
  // Each control: its label, the researcher entry, a file to delete first, and what one diagnostic line names. The type
  // needle skips researcher inside a path, so a line naming only rfcs/9001-agent-researcher.md does not name the type.
  const controls: readonly [string, unknown, string | undefined, readonly (string | RegExp)[]][] = [
    ['(1) the RFC path removed', withoutRfc, undefined, [typeWord('researcher'), /agent-researcher\.md|(?<![A-Za-z0-9_])rfc(?![A-Za-z0-9_])/]],
    ['(2) the path kept and the file deleted', researcher, 'rfcs/9001-agent-researcher.md', [typeWord('researcher'), 'rfcs/9001-agent-researcher.md']],
    [
      '(3) the path of the fixture rfcs/0005-agent-harness.md',
      { ...researcher, rfc: 'rfcs/0005-agent-harness.md' },
      undefined,
      [typeWord('researcher'), 'rfcs/0005-agent-harness.md'],
    ],
    [
      '(4) the path of the agent RFC of another type',
      { ...researcher, rfc: 'rfcs/9002-agent-code-agent.md' },
      undefined,
      [typeWord('researcher'), 'rfcs/9002-agent-code-agent.md'],
    ],
    ['(5) a path without the agent- form', { ...researcher, rfc: 'rfcs/9003-researcher.md' }, undefined, [typeWord('researcher'), 'rfcs/9003-researcher.md']],
  ];
  for (const [label, changed, deleted, needles] of controls) {
    tree.write(ROSTER_REL, rosterText([...existing, changed]));
    if (deleted !== undefined) tree.remove(deleted);
    const run = tree.check();
    if (deleted !== undefined) tree.write(deleted, rfcFile('RFC-9001: Agent — researcher'));
    x.failsNaming(label, run, needles);
  }
  x.assertNone();
});
