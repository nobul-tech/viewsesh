import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

function harnessPrinciple(file: string): string {
  const text = readFileSync(new URL(`../../../${file}`, import.meta.url), 'utf8');
  const principle = text.split(/^- \*\*/m).find((item) => /^P16\b/.test(item));
  assert.ok(principle, `${file} is missing P16`);
  // Generated rules rebase link destinations to the repository root.
  return principle
    .replace(/\]\([^)]+\)/g, ']')
    .replace(/\s+/g, ' ')
    .trim();
}

test('REQ-HRN-268 REQ-HRN-027 both generated rules carry the five v0.0 harnesses in P16', () => {
  const canonical = harnessPrinciple('docs/design-principles.md');
  for (const term of ['Claude Code', 'Cursor', 'Antigravity', 'Codex', 'v0.0', 'OpenCode']) {
    assert.ok(canonical.includes(term), `P16 is missing ${term}`);
  }
  for (const rule of ['.agents/rules/design-principles.md', '.cursor/rules/design-principles.mdc']) {
    assert.equal(harnessPrinciple(rule), canonical, `${rule} differs from canonical P16`);
  }
});
