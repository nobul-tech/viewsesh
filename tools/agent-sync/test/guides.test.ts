import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

test('REQ-HRN-001 root guide includes the required sections, principles import and reading instructions', () => {
  const guide = readFileSync(new URL('../../../AGENTS.md', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
  const lines = guide.replace(/\n$/, '').split('\n');
  assert.ok(lines.length <= 150, `AGENTS.md has ${lines.length} lines. Shorten it to 150 or fewer and rerun this test.`);
  assert.ok(lines.includes('@docs/design-principles.md'), 'Restore the principles import in AGENTS.md');
  for (const heading of ['Process for every task', 'Commands', 'Hard rules']) {
    assert.ok(lines.includes(`## ${heading}`), `Restore the "${heading}" section in AGENTS.md`);
  }

  // A harness may show the import literally (#216). Check the guidance it receives.
  const instructions = guide.split(/\n\n+|\n- /);
  assert.ok(
    instructions.some((item) => /\bread\b/i.test(item) && /\bdesign[-\s]+principles\b/i.test(item)),
    'Tell agents to read the design principles in AGENTS.md',
  );
  assert.ok(/\bD2882-013\b/.test(guide), 'Cite the neutrality decision in AGENTS.md');
});
