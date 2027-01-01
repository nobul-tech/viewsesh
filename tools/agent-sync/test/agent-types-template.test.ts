// Tests for RFC-0044 REQ-AGT-003, 005 and 006 (D2f16-002, D2f16-004, D2f16-046, D40ff-008): the negative controls of
// TC-0044-01 in which the generator template is altered and sync is run, so the file on disk equals the generated text
// (case 03 control 3, case 05a control 3, case 05b control 2 and case 06 control 2). The check must fail on the text it
// generates, not only on a file that drifted from it.
//
// No repository file changes. A preload rewrites the named artifacts as they enter the generator's map of expected
// files (agent-types-helpers.ts, alteredTemplatePreload), which stands in for a template that emits the altered text.

import { test } from 'node:test';
import {
  type ArtifactEdit,
  alteredTemplatePreload,
  CARBON_SENTENCE,
  definitionPath,
  Expectations,
  entry,
  frontmatterLines,
  frontmatterValue,
  makeTree,
  NEON_SENTENCE,
  type Tree,
  word,
} from './agent-types-helpers.ts';

/**
 * Runs sync with the altered template, confirms the premise that the altered line reached the file on disk, then runs
 * the check with the same altered template and expects it to fail naming `needles` on one diagnostic line.
 */
function expectAlteredTemplateFails(
  x: Expectations,
  label: string,
  tree: Tree,
  edit: ArtifactEdit,
  premise: (text: string | undefined) => boolean,
  needles: readonly (string | RegExp)[],
): void {
  const preload = alteredTemplatePreload(tree, [edit]);
  x.passes(`${label}: sync with the altered template keeps running`, tree.sync(preload));
  x.ok(premise(tree.read(edit.rel)), `${label}: premise: sync with the altered template wrote the altered text to ${edit.rel}`);
  x.failsNaming(label, tree.check(preload), needles);
}

test('REQ-AGT-003 the check fails naming the file and tools when the generator itself emits a tools key in .claude/agents/ or a short list in .agents/agents/', (t) => {
  const x = new Expectations();
  // TC-0044-01 case 03 control 3: its two runs and a third for the Antigravity list, each on a fresh tree.
  const claudeRel = definitionPath('claude', 'doc-reviewer');
  expectAlteredTemplateFails(
    x,
    `(3) template altered to emit tools: [Read] in ${claudeRel}`,
    makeTree(t, { roster: [entry('doc-reviewer', { profile: true })] }),
    { rel: claudeRel, addLine: 'tools: [Read]' },
    (text) => frontmatterLines(text).includes('tools: [Read]'),
    [claudeRel, word('tools')],
  );
  const agyRel = definitionPath('antigravity', 'doc-reviewer');
  expectAlteredTemplateFails(
    x,
    `(3) template altered to emit tools: [read_file] in ${agyRel}`,
    makeTree(t, { roster: [entry('doc-reviewer', { profile: true })] }),
    { rel: agyRel, removeKey: 'tools', addLine: 'tools: [read_file]' },
    (text) =>
      frontmatterLines(text)
        .filter((l) => l.startsWith('tools:'))
        .join('|') === 'tools: [read_file]',
    [agyRel, word('tools')],
  );
  // The run above is also rejected for its missing write_file and edit_file. This run keeps both: the six names hold
  // write permission and still leave grep_search and run_workflow of the base set out (D2f16-046), so only the
  // base-set clause on the generated text can reject it.
  const sixNames = 'tools: [read_file, write_file, edit_file, run_command, send_message, invoke_subagent]';
  expectAlteredTemplateFails(
    x,
    `(3) template altered to emit ${sixNames} in ${agyRel}`,
    makeTree(t, { roster: [entry('doc-reviewer', { profile: true })] }),
    { rel: agyRel, removeKey: 'tools', addLine: sixNames },
    (text) =>
      frontmatterLines(text)
        .filter((l) => l.startsWith('tools:'))
        .join('|') === sixNames,
    [agyRel, word('tools')],
  );
  x.assertNone();
});

test('REQ-AGT-005 the check fails naming the file and inherit when the generator itself emits model: inherit for Claude Code', (t) => {
  const x = new Expectations();
  // TC-0044-01 case 05a control 3.
  const rel = definitionPath('claude', 'doc-reviewer');
  expectAlteredTemplateFails(
    x,
    `(3) template altered to emit model: inherit in ${rel}`,
    makeTree(t, { roster: [entry('doc-reviewer', { profile: true })] }),
    { rel, removeKey: 'model', addLine: 'model: inherit' },
    (text) => frontmatterValue(text, 'model') === 'inherit',
    [rel, word('inherit')],
  );
  x.assertNone();
});

test('REQ-AGT-005 the check fails naming the file and model when the generator itself emits a model key in .cursor/agents/', (t) => {
  const x = new Expectations();
  // TC-0044-01 case 05b control 2.
  const rel = definitionPath('cursor', 'doc-reviewer');
  expectAlteredTemplateFails(
    x,
    `(2) template altered to emit model: inherit in ${rel}`,
    makeTree(t, { roster: [entry('doc-reviewer', { profile: true })] }),
    { rel, removeKey: 'model', addLine: 'model: inherit' },
    (text) => frontmatterValue(text, 'model') === 'inherit',
    [rel, word('model')],
  );
  x.assertNone();
});

test('REQ-AGT-006 the check fails naming the file and the missing Carbon sentence when the generator itself emits the Neon sentence for rfc-reviewer', (t) => {
  const x = new Expectations();
  // TC-0044-01 case 06 control 2.
  const rel = definitionPath('antigravity', 'rfc-reviewer');
  expectAlteredTemplateFails(
    x,
    `(2) template altered to emit the Neon sentence in ${rel}`,
    makeTree(t, { roster: [entry('rfc-reviewer', { profile: true }), entry('doc-reviewer', { profile: true })] }),
    { rel, replace: [CARBON_SENTENCE, NEON_SENTENCE] },
    (text) => (frontmatterValue(text, 'description') ?? '').endsWith(NEON_SENTENCE),
    [rel, CARBON_SENTENCE],
  );
  x.assertNone();
});
