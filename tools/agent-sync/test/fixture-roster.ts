// Fixture roster for the generator tests that predate RFC-0044 (REQ-AGT-001): every sync now reads the one roster
// agents/agent-types.json and fails without it. A fixture tree that names no roster gets one that lists the roles the
// generator produced before the roster existed, each whose saved prompt the tree holds, with its profile where the tree
// holds one, so those tests keep the set of generated roles they were written against.

import fs from 'node:fs';
import path from 'node:path';

export const FIXTURE_ROSTER_REL = 'agents/agent-types.json';

/** The five roles the generator produced before the roster (RFC-0044 REF-0044-02, "Today"). */
export const LEGACY_ROLES = ['doc-reviewer', 'code-reviewer', 'compliance-verifier', 'rfc-reviewer', 'issue-writer'] as const;

/** The roster text for the roles of `roles` whose prompt `has` reports present, with each profile `has` reports. */
export function fixtureRosterText(has: (rel: string) => boolean, roles: readonly string[] = LEGACY_ROLES): string {
  const types = roles
    .filter((name) => has(`agents/prompts/${name}.md`))
    .map((name) => ({
      name,
      prompt: `agents/prompts/${name}.md`,
      ...(has(`agents/profiles/${name}.md`) ? { profile: `agents/profiles/${name}.md` } : {}),
    }));
  return `${JSON.stringify({ types }, null, 2)}\n`;
}

/** `files` with a fixture roster added, unless `files` already holds one. */
export function withFixtureRoster(files: Record<string, string>): Record<string, string> {
  if (FIXTURE_ROSTER_REL in files) return files;
  return { ...files, [FIXTURE_ROSTER_REL]: fixtureRosterText((rel) => rel in files) };
}

/** Writes a fixture roster into the tree at `dir`, unless it holds one, from the prompts and profiles on disk. */
export function writeFixtureRoster(dir: string): void {
  const file = path.join(dir, ...FIXTURE_ROSTER_REL.split('/'));
  if (fs.existsSync(file)) return;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(
    file,
    fixtureRosterText((rel) => fs.existsSync(path.join(dir, ...rel.split('/')))),
    'utf8',
  );
}
