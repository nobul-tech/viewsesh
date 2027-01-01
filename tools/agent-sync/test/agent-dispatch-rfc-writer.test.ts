// Repository test for RFC-0044 REQ-AGT-010 (D2f16-001, D40ff-008), TC-0044-01 case 10, first part: the rfc-reviewer
// prompt and skill each hold a dispatch reference and no type span that names rfc-writer. The research spans of the
// same requirement are in agent-dispatch-research.test.ts, so that the two parts can pass in separate changes.

import { test } from 'node:test';
import {
  antigravitySection,
  Expectations,
  frozenRfcReviewerSources,
  missingDispatchReference,
  REPO_ROOT,
  RFC_REVIEWER_PROMPT,
  RFC_REVIEWER_SKILL,
  readRepoFile,
  typeSpanFindings,
  withLineAt,
} from './agent-types-helpers.ts';

const findings = (rel: string, text: string): string[] => [...typeSpanFindings(rel, text, 'rfc-writer'), ...missingDispatchReference(rel, text)];

test('REQ-AGT-010 the rfc-reviewer prompt and skill each hold a dispatch reference and no type span that names rfc-writer', () => {
  const x = new Expectations();
  for (const rel of [RFC_REVIEWER_PROMPT, RFC_REVIEWER_SKILL]) {
    const text = readRepoFile(REPO_ROOT, rel);
    x.ok(text !== undefined, `${rel} must exist`);
    for (const finding of findings(rel, text ?? '')) x.ok(false, finding);
  }

  // Control 1: on the copies of the two files as at 410b444a the test names the prompt with line 18, the skill with
  // line 35, and the missing dispatch reference of each.
  const frozen = frozenRfcReviewerSources();
  const expected: readonly [string, number][] = [
    [RFC_REVIEWER_PROMPT, 18],
    [RFC_REVIEWER_SKILL, 35],
  ];
  for (const [rel, line] of expected) {
    const found = findings(rel, frozen[rel] ?? '');
    const want = [`${rel}:${line}: type span \`rfc-writer\` names rfc-writer`, `${rel}: holds no dispatch reference (a code span that starts with agent:)`];
    x.ok(JSON.stringify(found) === JSON.stringify(want), `(1) ${rel} as at 410b444a: expected ${JSON.stringify(want)}; found ${JSON.stringify(found)}`);
  }

  // Control 3: the skill with a line that holds the span `rfc-writer` inside its Antigravity section is named with that
  // line and span; the section exempts research spans only.
  const skill = readRepoFile(REPO_ROOT, RFC_REVIEWER_SKILL) ?? '';
  const section = antigravitySection(skill);
  x.ok(section !== undefined, `premise of control 3: ${RFC_REVIEWER_SKILL} holds the section "Antigravity pass-worker runtime notes"`);
  if (section !== undefined) {
    const at = section.first + 1;
    const found = findings(RFC_REVIEWER_SKILL, withLineAt(skill, at, 'Hand the edits to `rfc-writer`.'));
    const want = `${RFC_REVIEWER_SKILL}:${at}: type span \`rfc-writer\` names rfc-writer`;
    x.ok(found.includes(want), `(3) a span rfc-writer inside the Antigravity section: expected the finding "${want}"; found ${JSON.stringify(found)}`);
  }
  x.assertNone();
});
