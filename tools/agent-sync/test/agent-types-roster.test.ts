// Tests for RFC-0044 REQ-AGT-001 (D2f16-001, D40ff-008), TC-0044-01 cases 01a to 01d: agents/agent-types.json is the one
// roster of generated agent types, sync writes one definition per roster type at each path, and a missing or malformed
// roster, a missing source file, and a missing, differing or leftover definition each fail with the named diagnostic.

import { type TestContext, test } from 'node:test';
import { definitionPaths, Expectations, entry, makeProfile, makePrompt, makeTree, ROSTER_REL, rosterText, type Tree, word } from './agent-types-helpers.ts';

/** The roster of case 01a: two types, prompts and one profile. */
const TWO_TYPES = [entry('doc-reviewer', { profile: true }), entry('rfc-writer')];
const TWO_TYPE_NAMES = ['doc-reviewer', 'rfc-writer'];

/** Sync and the check each fail naming `needles`, and neither writes, changes or removes a file. */
function expectBothStopWithoutWriting(x: Expectations, label: string, tree: Tree, needles: readonly (string | RegExp)[]): void {
  const before = tree.snapshot();
  x.failsNaming(`${label}: sync`, tree.sync(), needles);
  x.ok(JSON.stringify(tree.snapshot()) === JSON.stringify(before), `${label}: a failed sync must write no file`);
  x.failsNaming(`${label}: the check`, tree.check(), needles);
  x.ok(JSON.stringify(tree.snapshot()) === JSON.stringify(before), `${label}: a failed check must write no file`);
}

/** The negative control of case 01b: with the roster or the file restored, sync exits 0 and writes the definitions. */
function expectRestoredSyncWrites(x: Expectations, label: string, tree: Tree, names: readonly string[]): void {
  x.passes(`${label}: sync after the restore`, tree.sync());
  const missing = names.flatMap((name) => definitionPaths(name)).filter((rel) => !tree.exists(rel));
  x.ok(missing.length === 0, `${label}: sync after the restore must write the definitions; missing: ${missing.join(', ')}`);
}

test('REQ-AGT-001 sync writes one definition per roster type at each path, twelve with agents/codex.json and ten without', (t) => {
  const x = new Expectations();
  const cases: readonly [string, boolean][] = [
    ['a tree that holds agents/codex.json', true],
    ['a tree that holds neither agents/codex.json nor rfcs/0023-harness-codex.md', false],
  ];
  for (const [label, codex] of cases) {
    const tree = makeTree(t, { roster: TWO_TYPES, codex });
    x.passes(`${label}: sync`, tree.sync());
    const expected = TWO_TYPE_NAMES.flatMap((name) => definitionPaths(name, codex)).sort();
    x.ok(expected.length === (codex ? 12 : 10), `${label}: the fixture names ${expected.length} definition paths`);
    const actual = tree.definitions();
    x.ok(
      JSON.stringify(actual) === JSON.stringify(expected),
      `${label}: sync must write exactly one definition per roster type and path.\n  expected: ${expected.join(', ')}\n  found: ${actual.join(', ')}`,
    );
    if (!codex) {
      // An absent or an empty .codex/agents/ directory both mean no Codex definition.
      const codexFiles = actual.filter((rel) => rel.startsWith('.codex/agents/'));
      x.ok(codexFiles.length === 0, `${label}: a tree without agents/codex.json gets no Codex definition; found: ${codexFiles.join(', ')}`);
    }
    x.passes(`${label}: the check after sync`, tree.check());
  }
  x.assertNone();
});

test('REQ-AGT-001 sync and the check stop without writing when the roster is missing or malformed as a whole, naming the roster', (t) => {
  const x = new Expectations();
  const valid = rosterText(TWO_TYPES);
  // TC-0044-01 case 01b inputs 1 to 3: no roster, invalid JSON, no `types`, `types` that is an object, a second top-level key;
  // and a roster whose top level is a list, not a JSON object (REQ-HRN-071: the refusal `loadRoster` reports is asserted).
  const inputs: readonly [string, string | null][] = [
    ['(1) no roster', null],
    ['(2) a roster that is invalid JSON', '{ "types": [ '],
    ['a roster whose top level is a list, not a JSON object', '[]\n'],
    ['(3) a roster without types', '{}\n'],
    ['(3) a roster whose types is an object', '{ "types": {} }\n'],
    ['(3) a roster with a second top-level key extra', `${JSON.stringify({ types: TWO_TYPES, extra: 1 }, null, 2)}\n`],
  ];
  for (const [label, roster] of inputs) {
    const tree = makeTree(t, { roster });
    expectBothStopWithoutWriting(x, label, tree, [ROSTER_REL]);
    tree.write(ROSTER_REL, valid);
    expectRestoredSyncWrites(x, label, tree, TWO_TYPE_NAMES);
  }
  x.assertNone();
});

test('REQ-AGT-001 sync and the check stop without writing on a malformed roster entry, naming the roster, the entry and its key', (t) => {
  const x = new Expectations();
  const valid = rosterText(TWO_TYPES);
  const misplaced = makePrompt('misplaced');
  // TC-0044-01 case 01b inputs 4 to 9 and 12. Each input: its label, the roster entries, and what one diagnostic line names
  // beside the roster. The entry is named by its `name` where it has a usable one; input 7 has none, so its key is named. An
  // entry that is not a JSON object has no keys, so it is named by its position (REQ-HRN-071: that refusal is asserted).
  const inputs: readonly [string, readonly unknown[], readonly (string | RegExp)[]][] = [
    ['an entry that is the string rfc-writer, not a JSON object', [TWO_TYPES[0], 'rfc-writer'], [word('entry 2'), 'not a JSON object']],
    ['(4) an entry without prompt', [TWO_TYPES[0], { name: 'rfc-writer' }], [word('rfc-writer'), word('prompt')]],
    ['(5) an entry holding a model key', [TWO_TYPES[0], { ...TWO_TYPES[1], model: 'opus' }], [word('rfc-writer'), word('model')]],
    ['(6) two entries named doc-reviewer', [TWO_TYPES[0], { ...TWO_TYPES[1], name: 'doc-reviewer' }], [word('doc-reviewer'), word('name')]],
    ['(7) an entry named ../x', [TWO_TYPES[0], { ...TWO_TYPES[1], name: '../x' }], [word('name')]],
    ['(8) an entry whose prompt is docs/x.md', [TWO_TYPES[0], { ...TWO_TYPES[1], prompt: 'docs/x.md' }], [word('rfc-writer'), word('prompt')]],
    [
      '(9) an entry whose prompt is agents/prompts/../../docs/x.md, an existing file',
      [TWO_TYPES[0], { ...TWO_TYPES[1], prompt: 'agents/prompts/../../docs/x.md' }],
      [word('rfc-writer'), word('prompt')],
    ],
    [
      '(12) an entry whose antigravityTools is the string search_web',
      [TWO_TYPES[0], { ...TWO_TYPES[1], antigravityTools: 'search_web' }],
      [word('rfc-writer'), word('antigravityTools')],
    ],
  ];
  for (const [label, types, needles] of inputs) {
    const tree = makeTree(t, { roster: types, files: { 'docs/x.md': misplaced } });
    expectBothStopWithoutWriting(x, label, tree, [ROSTER_REL, ...needles]);
    tree.write(ROSTER_REL, valid);
    expectRestoredSyncWrites(x, label, tree, TWO_TYPE_NAMES);
  }
  x.assertNone();
});

test('REQ-AGT-001 sync and the check stop without writing when the prompt or profile file of a roster entry is missing, naming its path', (t) => {
  const x = new Expectations();
  // TC-0044-01 case 01b inputs 10 and 11: the roster is well formed and names a file the tree lacks.
  const inputs: readonly [string, readonly unknown[], string][] = [
    ['(10) an entry whose prompt file is absent', [TWO_TYPES[0], entry('researcher')], 'agents/prompts/researcher.md'],
    ['(11) an entry whose profile file is absent', [TWO_TYPES[0], entry('rfc-writer', { profile: true })], 'agents/profiles/rfc-writer.md'],
  ];
  for (const [label, types, missingRel] of inputs) {
    const tree = makeTree(t, { roster: types });
    expectBothStopWithoutWriting(x, label, tree, [missingRel]);
    tree.write(missingRel, missingRel.includes('/prompts/') ? makePrompt('researcher') : makeProfile('rfc-writer'));
    expectRestoredSyncWrites(
      x,
      label,
      tree,
      (types as { name: string }[]).map((e) => e.name),
    );
  }
  x.assertNone();
});

/** A synced tree of case 01a (1); a failed sync is recorded and the tree is returned as it stands. */
function syncedTree(t: TestContext, x: Expectations): Tree {
  const tree = makeTree(t, { roster: TWO_TYPES });
  x.passes('fixture sync', tree.sync());
  x.passes('the check on the synced fixture', tree.check());
  return tree;
}

test('REQ-AGT-001 the check fails naming a definition that is missing or differs from the generated text, and passes after sync is rerun', (t) => {
  const x = new Expectations();
  const tree = syncedTree(t, x);
  // TC-0044-01 case 01c: (1) one definition deleted; (2) one byte changed in another.
  const deleted = '.grok/agents/doc-reviewer.md';
  const changed = '.opencode/agents/rfc-writer.md';
  x.ok(tree.exists(deleted), `premise: sync wrote ${deleted}`);
  tree.remove(deleted);
  const original = tree.read(changed);
  x.ok(original !== undefined, `premise: sync wrote ${changed}`);
  if (original !== undefined) tree.write(changed, `${original.slice(0, -1)}!`);

  const failed = tree.check();
  x.failsNaming(`(1) ${deleted} deleted`, failed, [deleted]);
  x.failsNaming(`(2) one byte changed in ${changed}`, failed, [changed]);

  x.passes('sync rerun', tree.sync());
  x.passes('negative control: the check after sync is rerun', tree.check());
  x.ok(tree.exists(deleted), `sync rerun must restore ${deleted}`);
  x.ok(tree.read(changed) === original, `sync rerun must restore the generated text of ${changed}`);
  x.assertNone();
});

test('REQ-AGT-001 the check fails naming the six definitions of a type removed from the roster, and passes once they are deleted', (t) => {
  const x = new Expectations();
  const tree = syncedTree(t, x);
  // TC-0044-01 case 01d: the synced tree of case 01a (1), then one roster entry removed.
  const leftovers = definitionPaths('rfc-writer');
  for (const rel of leftovers) x.ok(tree.exists(rel), `premise: sync wrote ${rel}`);
  tree.write(ROSTER_REL, rosterText([TWO_TYPES[0]]));

  const failed = tree.check();
  for (const rel of leftovers) x.failsNaming(`a definition with no roster type: ${rel}`, failed, [rel]);

  for (const rel of leftovers) tree.remove(rel);
  x.passes('negative control: the check after the six leftover definitions are deleted', tree.check());
  x.assertNone();
});
