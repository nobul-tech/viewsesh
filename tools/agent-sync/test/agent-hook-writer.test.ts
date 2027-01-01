// Tests for the failure clause of RFC-0005 REQ-HRN-174 (Df9cf-038, Df9cf-062, D40ff-008; TC-0005-46) as the generator
// can check it: `npm run agents:sync` generates native hook-writer definitions, and a missing source or generated
// artifact fails `npm run agents:sync -- --check`, naming the artifact. The launch evidence the row also asks for on
// each surface is an environment proof and is not covered here.

import { type TestContext, test } from 'node:test';
import {
  definitionPath,
  Expectations,
  entry,
  makeProfile,
  makePrompt,
  makeTree,
  REPO_ROOT,
  ROSTER_REL,
  readRepoFile,
  readRoster,
  type Tree,
} from './agent-types-helpers.ts';

const SOURCES = ['agents/prompts/hook-writer.md', 'agents/profiles/hook-writer.md', 'agents/skills/hook-writer/SKILL.md'] as const;
/** Claude Code, Antigravity, the Cursor agent CLI 2.x (which reads .grok/agents/, RFC-0044) and Codex. */
const SURFACES = (['claude', 'antigravity', 'grok', 'codex'] as const).map((harness) => definitionPath(harness, 'hook-writer'));
const SKILL = '---\nname: hook-writer\ndescription: Fixture hook-writer skill.\n---\n\n# Hook writer\n\nFollow the hook RFC template.\n';

/**
 * A path named from its first segment on: `agents/skills/hook-writer/SKILL.md` matches itself and not the generated copy
 * `.agents/skills/hook-writer/SKILL.md`, which a leftover-file diagnostic names.
 */
function wholePath(rel: string): RegExp {
  return new RegExp(`(?<![A-Za-z0-9_./-])${rel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z0-9_/-])`);
}

function hookWriterTree(t: TestContext, roster: readonly unknown[]): Tree {
  return makeTree(t, {
    roster,
    files: { [SOURCES[0]]: makePrompt('hook-writer'), [SOURCES[1]]: makeProfile('hook-writer'), [SOURCES[2]]: SKILL },
  });
}

test('REQ-HRN-174 sync generates native hook-writer definitions and the check fails naming a missing definition or source', (t) => {
  const x = new Expectations();
  const tree = hookWriterTree(t, [entry('doc-reviewer', { profile: true }), entry('hook-writer', { profile: true })]);
  x.passes('sync', tree.sync());
  for (const rel of SURFACES) x.ok(tree.exists(rel), `sync must generate ${rel}`);
  x.passes('the check after sync', tree.check());

  // Each generated definition deleted in turn, then each source deleted in turn; the tree is restored between controls.
  for (const rel of [...SURFACES, ...SOURCES]) {
    const original = tree.read(rel);
    if (original === undefined) {
      x.ok(false, `${rel} deleted: premise: the fixture tree holds ${rel}`);
      continue;
    }
    tree.remove(rel);
    const run = tree.check();
    tree.write(rel, original);
    x.failsNaming(`${rel} deleted`, run, [wholePath(rel)]);
  }
  x.passes('the check after every artifact is restored', tree.check());
  x.assertNone();
});

test('REQ-HRN-174 this repository holds the hook-writer sources, its roster entry and its native definitions', () => {
  const roster = readRoster(REPO_ROOT);
  const x = new Expectations();
  x.ok(
    roster.some((e) => e.name === 'hook-writer'),
    `${ROSTER_REL} must hold a hook-writer entry`,
  );
  for (const rel of [...SOURCES, ...SURFACES]) x.ok(readRepoFile(REPO_ROOT, rel) !== undefined, `${rel} must exist`);
  x.assertNone();
});
