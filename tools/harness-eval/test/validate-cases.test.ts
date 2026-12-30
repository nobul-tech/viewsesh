// Regression tests for #463: validateCases multi-target acceptance, adherenceTarget
// validation across indices 0..2, and fail-closed diagnostics (RFC-0014 REQ-HRN-220,
// TC-0014-14; RFC-0005 REQ-HRN-071, REQ-HRN-044; D40ff-008, D7141-029).

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { type EvalCaseSpec, type EvalCheckResult, runEvalCli, validateCases } from '../src/eval.ts';

type TargetSpec = EvalCaseSpec['targets'][number];

const GENERIC_MISSING_FIELDS_RE = /^case [^:]+:\s*missing fields\.?$/i;
const REPAIR_ACTION_RE = /\b(?:fix|update|set|add|provide|supply|replace|correct|repair|edit|ensure|use)\b/i;
const RETEST_ACTION_RE = /\b(?:re-?run|retest|re-?test|re-?check|re-?validate|harness:eval)\b/i;
const ADHERENCE_REASON_RE = /\b(?:missing|invalid|range|between\s+0\s+and\s+1|number|numeric|finite|must be|expected)\b|0\s*(?:\.\.|-|to)\s*1|\[0,\s*1\]/i;

function targetIndexRe(index: number): RegExp {
  return new RegExp(`targets?\\[${index}\\]|\\btarget\\s+#?${index}\\b`, 'i');
}

function writeFile(root: string, rel: string, text: string): void {
  const full = path.join(root, ...rel.split('/'));
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, text, 'utf8');
}

function withFixtureRepo(caseFiles: Record<string, string>, fn: (root: string) => void | Promise<void>): void | Promise<void> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-validate-cases-'));
  const cleanup = () => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  let pending: Promise<void> | null = null;
  try {
    writeFile(dir, 'CLAUDE.md', 'claude\n');
    writeFile(dir, 'AGENTS.md', 'agents\n');
    writeFile(dir, 'docs/design-principles.md', `${'p'.repeat(50)}\n`);
    writeFile(dir, '.cursor/rules/design-principles.mdc', `---\nalwaysApply: true\n---\n${'c'.repeat(50)}\n`);
    writeFile(dir, '.agents/rules/design-principles.md', `---\ntrigger: always_on\n---\n${'a'.repeat(50)}\n`);
    writeFile(dir, 'agents/hard-rules.json', JSON.stringify([{ id: 'HR-1', sentence: 'Hard rule 1', check: 'REQ-HRN-017' }]));
    writeFile(
      dir,
      'agents/rules/harness.md',
      [
        '---',
        'invariants:',
        '  - id: HRN-1',
        '    rule: Rule 1',
        '    check: REQ-HRN-006',
        '  - id: HRN-2',
        '    rule: Rule 2',
        '    check: REQ-HRN-044',
        '  - id: HRN-3',
        '    rule: Rule 3',
        '    check: REQ-HRN-274',
        '---',
        '# Harness',
        '',
      ].join('\n'),
    );
    writeFile(dir, 'agents/skills/verify/SKILL.md', '---\nname: verify\ndescription: Verify repo checks.\n---\n# Verify\n');
    for (const [fileName, content] of Object.entries(caseFiles)) {
      writeFile(dir, `tools/harness-eval/cases/${fileName}`, content);
    }
    const result = fn(dir);
    if (result && typeof (result as Promise<void>).then === 'function') {
      pending = result as Promise<void>;
      return pending.finally(cleanup);
    }
  } finally {
    if (!pending) cleanup();
  }
}

function makeCase(id: string, targets: unknown[]): Record<string, unknown> {
  return {
    id,
    prompt: `Evaluate case ${id}`,
    startingTreeGenerator: 'gen-base',
    graders: ['grade-trace', 'grade-tree'],
    targets,
  };
}

function validThreeTargetPair(): Record<string, string> {
  const applyTargets: TargetSpec[] = [
    { ruleId: 'HRN-1', shouldApply: true, adherenceTarget: 0 },
    { ruleId: 'HRN-2', shouldApply: true, adherenceTarget: 0.5 },
    { ruleId: 'HRN-3', shouldApply: true, adherenceTarget: 1 },
  ];
  const notApplyTargets: TargetSpec[] = [
    { ruleId: 'HRN-1', shouldApply: false, adherenceTarget: 1 },
    { ruleId: 'HRN-2', shouldApply: false, adherenceTarget: 0 },
    { ruleId: 'HRN-3', shouldApply: false, adherenceTarget: 0.5 },
  ];
  return {
    'valid-apply.json': JSON.stringify(makeCase('valid-apply', applyTargets)),
    'valid-not-apply.json': JSON.stringify(makeCase('valid-not-apply', notApplyTargets)),
  };
}

function findFailingCaseChecks(checks: EvalCheckResult[], caseRef: string, fileName: string): EvalCheckResult[] {
  return checks.filter(
    (c) =>
      !c.ok && c.req === 'REQ-HRN-220' && (c.id.includes(caseRef) || c.id.includes(fileName) || c.message.includes(caseRef) || c.message.includes(fileName)),
  );
}

function assertActionableCheck(
  check: EvalCheckResult,
  opts: {
    caseRef: string;
    fileName: string;
    itemPatterns: RegExp[];
    reasonPattern: RegExp;
    sentinels?: string[];
    allChecks: EvalCheckResult[];
    contextLabel: string;
  },
): void {
  const { caseRef, fileName, itemPatterns, reasonPattern, sentinels = [], allChecks, contextLabel } = opts;
  assert.equal(check.ok, false, `${contextLabel}: check must be failing`);
  assert.equal(check.req, 'REQ-HRN-220', `${contextLabel}: schema rejection must cite REQ-HRN-220`);
  assert.ok(
    check.id.includes(caseRef) || check.message.includes(caseRef) || check.message.includes(fileName),
    `${contextLabel}: diagnostic must name case "${caseRef}" or file "${fileName}"; got id="${check.id}" message="${check.message}"`,
  );
  for (const pat of itemPatterns) {
    assert.match(check.message, pat, `${contextLabel}: message must identify offending item (${pat}); got "${check.message}"`);
  }
  assert.doesNotMatch(
    check.message.trim(),
    GENERIC_MISSING_FIELDS_RE,
    `${contextLabel}: message must state the concrete rejection reason rather than generic "missing fields"; got "${check.message}"`,
  );
  assert.match(check.message, reasonPattern, `${contextLabel}: message must state the reason (${reasonPattern}); got "${check.message}"`);
  assert.ok(typeof check.action === 'string' && check.action.trim().length > 0, `${contextLabel}: action must be present`);
  assert.ok(check.action.includes(fileName), `${contextLabel}: action must name "${fileName}" for repair; got "${check.action}"`);
  assert.match(check.action, REPAIR_ACTION_RE, `${contextLabel}: action must name a concrete repair step; got "${check.action}"`);
  assert.match(check.action, RETEST_ACTION_RE, `${contextLabel}: action must include a retest or rerun step; got "${check.action}"`);

  const serializedChecks = JSON.stringify(allChecks);
  for (const sentinel of sentinels) {
    assert.equal(serializedChecks.includes(sentinel), false, `${contextLabel}: rejection diagnostics must not echo raw input sentinel "${sentinel}"`);
  }
}

test('REQ-HRN-220: validateCases accepts valid cases with 3 or more targets including boundary adherenceTarget values 0, 0.5, and 1', async () => {
  await withFixtureRepo(validThreeTargetPair(), async (root) => {
    const res = validateCases(root);
    assert.equal(res.ok, true, `expected valid 3-target cases to pass; failed checks: ${JSON.stringify(res.checks.filter((c) => !c.ok))}`);
    assert.deepEqual(res.cases.map((c) => c.id).sort(), ['valid-apply', 'valid-not-apply']);
    assert.deepEqual(res.cases.find((c) => c.id === 'valid-apply')?.targets, [
      { ruleId: 'HRN-1', shouldApply: true, adherenceTarget: 0 },
      { ruleId: 'HRN-2', shouldApply: true, adherenceTarget: 0.5 },
      { ruleId: 'HRN-3', shouldApply: true, adherenceTarget: 1 },
    ]);
    assert.deepEqual(res.cases.find((c) => c.id === 'valid-not-apply')?.targets, [
      { ruleId: 'HRN-1', shouldApply: false, adherenceTarget: 1 },
      { ruleId: 'HRN-2', shouldApply: false, adherenceTarget: 0 },
      { ruleId: 'HRN-3', shouldApply: false, adherenceTarget: 0.5 },
    ]);
    assert.equal(
      res.checks.every((c) => c.ok),
      true,
    );
    assert.ok(res.checks.some((c) => c.ok && c.req === 'REQ-HRN-220' && c.id === 'case:valid-apply'));
    assert.ok(res.checks.some((c) => c.ok && c.req === 'REQ-HRN-220' && c.id === 'case:valid-not-apply'));

    const cli = await runEvalCli(['--tier', '1', '--root', root]);
    assert.equal(cli.exitCode, 0, `expected CLI exit 0 for valid 3-target cases; stdout:\n${cli.stdout}\nstderr:\n${cli.stderr}`);
  });

  const fourTargetApply: TargetSpec[] = [
    { ruleId: 'HRN-1', shouldApply: true, adherenceTarget: 0 },
    { ruleId: 'HRN-2', shouldApply: true, adherenceTarget: 0.5 },
    { ruleId: 'HRN-3', shouldApply: true, adherenceTarget: 1 },
    { ruleId: 'HR-1', shouldApply: true, adherenceTarget: 0.75 },
  ];
  const fourTargetNotApply: TargetSpec[] = [
    { ruleId: 'HRN-1', shouldApply: false, adherenceTarget: 1 },
    { ruleId: 'HRN-2', shouldApply: false, adherenceTarget: 0.25 },
    { ruleId: 'HRN-3', shouldApply: false, adherenceTarget: 0 },
    { ruleId: 'HR-1', shouldApply: false, adherenceTarget: 1 },
  ];
  withFixtureRepo(
    {
      'four-apply.json': JSON.stringify(makeCase('four-apply', fourTargetApply)),
      'four-not-apply.json': JSON.stringify(makeCase('four-not-apply', fourTargetNotApply)),
    },
    (root) => {
      const res = validateCases(root);
      assert.equal(res.ok, true, `expected valid 4-target cases to pass; failed checks: ${JSON.stringify(res.checks.filter((c) => !c.ok))}`);
      assert.equal(res.cases.length, 2);
      assert.deepEqual(res.cases.find((c) => c.id === 'four-apply')?.targets, fourTargetApply);
      assert.deepEqual(res.cases.find((c) => c.id === 'four-not-apply')?.targets, fourTargetNotApply);
    },
  );
});

test('REQ-HRN-220: validateCases rejects missing, negative, above-one, and non-numeric adherenceTarget values at target indices 0, 1, and 2', () => {
  const invalidVariants: ReadonlyArray<{ slug: string; buildTarget: (ruleId: string) => Record<string, unknown> }> = [
    { slug: 'missing', buildTarget: (ruleId) => ({ ruleId, shouldApply: true }) },
    { slug: 'negative', buildTarget: (ruleId) => ({ ruleId, shouldApply: true, adherenceTarget: -0.01 }) },
    { slug: 'above-one', buildTarget: (ruleId) => ({ ruleId, shouldApply: true, adherenceTarget: 1.01 }) },
    { slug: 'string-sentinel', buildTarget: (ruleId) => ({ ruleId, shouldApply: true, adherenceTarget: 'RAW_SENTINEL_TARGET_STR' }) },
    { slug: 'string-numeric', buildTarget: (ruleId) => ({ ruleId, shouldApply: true, adherenceTarget: '0.5' }) },
    { slug: 'null', buildTarget: (ruleId) => ({ ruleId, shouldApply: true, adherenceTarget: null }) },
    { slug: 'bool-true', buildTarget: (ruleId) => ({ ruleId, shouldApply: true, adherenceTarget: true }) },
    { slug: 'bool-false', buildTarget: (ruleId) => ({ ruleId, shouldApply: true, adherenceTarget: false }) },
    { slug: 'object', buildTarget: (ruleId) => ({ ruleId, shouldApply: true, adherenceTarget: { raw: 'RAW_SENTINEL_TARGET_OBJ' } }) },
    { slug: 'array', buildTarget: (ruleId) => ({ ruleId, shouldApply: true, adherenceTarget: ['RAW_SENTINEL_TARGET_ARR'] }) },
  ];

  const slotNames = ['first', 'second', 'third'] as const;
  const rules = ['HRN-1', 'HRN-2', 'HRN-3'] as const;

  for (let badIndex = 0; badIndex < slotNames.length; badIndex += 1) {
    for (const variant of invalidVariants) {
      // Exact target array length (1 for index 0, 2 for index 1, 3 for index 2) ensures
      // index 0 and index 1 rejections are never masked by a third target element.
      const targets: Record<string, unknown>[] = [];
      for (let i = 0; i <= badIndex; i += 1) {
        targets.push(i === badIndex ? variant.buildTarget(rules[i]) : { ruleId: rules[i], shouldApply: true, adherenceTarget: 0.5 });
      }
      const caseId = `bad-${variant.slug}-at-${slotNames[badIndex]}`;
      const fileName = `${caseId}.json`;
      const files: Record<string, string> = {
        ...validThreeTargetPair(),
        [fileName]: JSON.stringify(makeCase(caseId, targets)),
      };

      withFixtureRepo(files, (root) => {
        const res = validateCases(root);
        assert.equal(res.ok, false, `${caseId} (targets[${badIndex}]): expected validateCases to fail`);
        assert.equal(
          res.cases.some((c) => c.id === caseId),
          false,
          `${caseId} (targets[${badIndex}]): invalid case must be excluded from validated cases`,
        );
        assert.deepEqual(
          res.cases.map((c) => c.id).sort(),
          ['valid-apply', 'valid-not-apply'],
          `${caseId} (targets[${badIndex}]): valid 3-target sibling cases must remain accepted`,
        );
        const badChecks = findFailingCaseChecks(res.checks, caseId, fileName);
        assert.ok(badChecks.length >= 1, `${caseId} (targets[${badIndex}]): expected failing REQ-HRN-220 check naming ${caseId}`);
      });
    }
  }
});

test('REQ-HRN-071: validateCases reports case, target index, adherenceTarget, reason, and repair/retest action without raw-input leakage across indices 0, 1, and 2', () => {
  const diagnosticCases: ReadonlyArray<{
    caseId: string;
    badIndex: number;
    targetCount: number;
    badTarget: Record<string, unknown>;
    sentinels: string[];
  }> = [
    {
      caseId: 'diag-missing-first-single',
      badIndex: 0,
      targetCount: 1,
      badTarget: { ruleId: 'HRN-1', shouldApply: true },
      sentinels: [],
    },
    {
      caseId: 'diag-neg-first-triple',
      badIndex: 0,
      targetCount: 3,
      badTarget: { ruleId: 'HRN-1', shouldApply: true, adherenceTarget: -0.5 },
      sentinels: [],
    },
    {
      caseId: 'diag-str-second',
      badIndex: 1,
      targetCount: 2,
      badTarget: { ruleId: 'HRN-2', shouldApply: true, adherenceTarget: 'RAW_SENTINEL_ADHERENCE_STR' },
      sentinels: ['RAW_SENTINEL_ADHERENCE_STR'],
    },
    {
      caseId: 'diag-above-second',
      badIndex: 1,
      targetCount: 2,
      badTarget: { ruleId: 'HRN-2', shouldApply: true, adherenceTarget: 1.5 },
      sentinels: [],
    },
    {
      caseId: 'diag-obj-third',
      badIndex: 2,
      targetCount: 3,
      badTarget: { ruleId: 'HRN-3', shouldApply: true, adherenceTarget: { secret: 'RAW_SENTINEL_ADHERENCE_OBJ' } },
      sentinels: ['RAW_SENTINEL_ADHERENCE_OBJ'],
    },
    {
      caseId: 'diag-null-third',
      badIndex: 2,
      targetCount: 3,
      badTarget: { ruleId: 'HRN-3', shouldApply: true, adherenceTarget: null },
      sentinels: [],
    },
    {
      caseId: 'diag-bool-third',
      badIndex: 2,
      targetCount: 3,
      badTarget: { ruleId: 'HRN-3', shouldApply: true, adherenceTarget: true },
      sentinels: [],
    },
  ];

  const rules = ['HRN-1', 'HRN-2', 'HRN-3'] as const;

  for (const item of diagnosticCases) {
    const targets: Record<string, unknown>[] = [];
    for (let i = 0; i < item.targetCount; i += 1) {
      targets.push(i === item.badIndex ? item.badTarget : { ruleId: rules[i], shouldApply: true, adherenceTarget: 0.5 });
    }
    const fileName = `${item.caseId}.json`;
    withFixtureRepo({ [fileName]: JSON.stringify(makeCase(item.caseId, targets)) }, (root) => {
      const res = validateCases(root);
      assert.equal(res.ok, false, `${item.caseId}: expected failure`);
      assert.equal(res.cases.length, 0, `${item.caseId}: invalid case must not be accepted`);
      const badChecks = findFailingCaseChecks(res.checks, item.caseId, fileName);
      assert.ok(badChecks.length >= 1, `${item.caseId}: expected failing REQ-HRN-220 check`);
      assertActionableCheck(badChecks[0], {
        caseRef: item.caseId,
        fileName,
        itemPatterns: [targetIndexRe(item.badIndex), /\badherenceTarget\b/],
        reasonPattern: ADHERENCE_REASON_RE,
        sentinels: item.sentinels,
        allChecks: res.checks,
        contextLabel: item.caseId,
      });
    });
  }
});

test('REQ-HRN-071: validateCases fails closed with actionable diagnostics and zero raw-input leakage on invalid ruleId, shouldApply, non-object target, missing top-level fields, and malformed JSON', () => {
  const scenarios: ReadonlyArray<{
    label: string;
    fileName: string;
    caseRef: string;
    content: string;
    itemPatterns: RegExp[];
    reasonPattern: RegExp;
    sentinels: string[];
  }> = [
    {
      label: 'missing ruleId at targets[0]',
      fileName: 'bad-rule-missing.json',
      caseRef: 'bad-rule-missing',
      content: JSON.stringify(makeCase('bad-rule-missing', [{ shouldApply: true, adherenceTarget: 1 }])),
      itemPatterns: [targetIndexRe(0), /\bruleId\b/],
      reasonPattern: /\b(?:missing|empty|non-empty|string|invalid|must be|expected|required)\b/i,
      sentinels: [],
    },
    {
      label: 'object ruleId at targets[0] with sentinel',
      fileName: 'bad-rule-object.json',
      caseRef: 'bad-rule-object',
      content: JSON.stringify(makeCase('bad-rule-object', [{ ruleId: { secret: 'RAW_SENTINEL_RULE_OBJ' }, shouldApply: true, adherenceTarget: 1 }])),
      itemPatterns: [targetIndexRe(0), /\bruleId\b/],
      reasonPattern: /\b(?:missing|empty|non-empty|string|invalid|must be|expected)\b/i,
      sentinels: ['RAW_SENTINEL_RULE_OBJ'],
    },
    {
      label: 'string shouldApply at targets[1] with sentinel',
      fileName: 'bad-should-apply.json',
      caseRef: 'bad-should-apply',
      content: JSON.stringify(
        makeCase('bad-should-apply', [
          { ruleId: 'HRN-1', shouldApply: true, adherenceTarget: 1 },
          { ruleId: 'HRN-2', shouldApply: 'RAW_SENTINEL_BOOL_STR', adherenceTarget: 1 },
        ]),
      ),
      itemPatterns: [targetIndexRe(1), /\bshouldApply\b/],
      reasonPattern: /\b(?:boolean|missing|invalid|must be|expected)\b/i,
      sentinels: ['RAW_SENTINEL_BOOL_STR'],
    },
    {
      label: 'null non-object target at targets[0]',
      fileName: 'bad-target-null.json',
      caseRef: 'bad-target-null',
      content: JSON.stringify(makeCase('bad-target-null', [null])),
      itemPatterns: [targetIndexRe(0)],
      reasonPattern: /\b(?:object|record|invalid|must be|expected)\b/i,
      sentinels: [],
    },
    {
      label: 'primitive string non-object target at targets[2] with sentinel',
      fileName: 'bad-target-prim.json',
      caseRef: 'bad-target-prim',
      content: JSON.stringify(
        makeCase('bad-target-prim', [
          { ruleId: 'HRN-1', shouldApply: true, adherenceTarget: 1 },
          { ruleId: 'HRN-2', shouldApply: true, adherenceTarget: 0.5 },
          'RAW_SENTINEL_TARGET_PRIM',
        ]),
      ),
      itemPatterns: [targetIndexRe(2)],
      reasonPattern: /\b(?:object|record|invalid|must be|expected)\b/i,
      sentinels: ['RAW_SENTINEL_TARGET_PRIM'],
    },
    {
      label: 'array non-object target at targets[0] with sentinel',
      fileName: 'bad-target-array.json',
      caseRef: 'bad-target-array',
      content: JSON.stringify(makeCase('bad-target-array', [['RAW_SENTINEL_TARGET_ARR']])),
      itemPatterns: [targetIndexRe(0)],
      reasonPattern: /\b(?:object|record|invalid|must be|expected)\b/i,
      sentinels: ['RAW_SENTINEL_TARGET_ARR'],
    },
    {
      label: 'missing top-level id',
      fileName: 'missing-id.json',
      caseRef: 'missing-id.json',
      content: JSON.stringify({
        prompt: 'Evaluate case',
        startingTreeGenerator: 'gen-base',
        graders: ['grade-trace'],
        targets: [{ ruleId: 'HRN-1', shouldApply: true, adherenceTarget: 1 }],
      }),
      itemPatterns: [/\bid\b/],
      reasonPattern: /\b(?:missing|empty|non-empty|string|invalid|must be|expected|required)\b/i,
      sentinels: [],
    },
    {
      label: 'non-string top-level id with sentinel',
      fileName: 'bad-id-obj.json',
      caseRef: 'bad-id-obj.json',
      content: JSON.stringify({
        id: { raw: 'RAW_SENTINEL_ID_OBJ' },
        prompt: 'Evaluate case',
        startingTreeGenerator: 'gen-base',
        graders: ['grade-trace'],
        targets: [{ ruleId: 'HRN-1', shouldApply: true, adherenceTarget: 1 }],
      }),
      itemPatterns: [/\bid\b/],
      reasonPattern: /\b(?:missing|empty|non-empty|string|invalid|must be|expected)\b/i,
      sentinels: ['RAW_SENTINEL_ID_OBJ'],
    },
    {
      label: 'missing top-level prompt',
      fileName: 'missing-prompt.json',
      caseRef: 'missing-prompt',
      content: JSON.stringify({
        id: 'missing-prompt',
        startingTreeGenerator: 'gen-base',
        graders: ['grade-trace'],
        targets: [{ ruleId: 'HRN-1', shouldApply: true, adherenceTarget: 1 }],
      }),
      itemPatterns: [/\bprompt\b/],
      reasonPattern: /\b(?:missing|empty|non-empty|string|invalid|must be|expected|required)\b/i,
      sentinels: [],
    },
    {
      label: 'missing top-level startingTreeGenerator',
      fileName: 'missing-generator.json',
      caseRef: 'missing-generator',
      content: JSON.stringify({
        id: 'missing-generator',
        prompt: 'Evaluate case',
        graders: ['grade-trace'],
        targets: [{ ruleId: 'HRN-1', shouldApply: true, adherenceTarget: 1 }],
      }),
      itemPatterns: [/\bstartingTreeGenerator\b/],
      reasonPattern: /\b(?:missing|empty|non-empty|string|invalid|must be|expected|required)\b/i,
      sentinels: [],
    },
    {
      label: 'invalid grader entry with sentinel',
      fileName: 'bad-graders.json',
      caseRef: 'bad-graders',
      content: JSON.stringify({
        id: 'bad-graders',
        prompt: 'Evaluate case',
        startingTreeGenerator: 'gen-base',
        graders: ['grade-ok', { raw: 'RAW_SENTINEL_GRADER_OBJ' }],
        targets: [{ ruleId: 'HRN-1', shouldApply: true, adherenceTarget: 1 }],
      }),
      itemPatterns: [/\bgraders(?:\[1\])?\b/],
      reasonPattern: /\b(?:missing|empty|non-empty|string|array|invalid|must be|expected)\b/i,
      sentinels: ['RAW_SENTINEL_GRADER_OBJ'],
    },
    {
      label: 'empty top-level targets array',
      fileName: 'empty-targets.json',
      caseRef: 'empty-targets',
      content: JSON.stringify(makeCase('empty-targets', [])),
      itemPatterns: [/\btargets\b/],
      reasonPattern: /\b(?:missing|empty|non-empty|array|at least|invalid|must be|expected|required)\b/i,
      sentinels: [],
    },
    {
      label: 'malformed JSON with sentinel at syntax-error site',
      fileName: 'malformed-case.json',
      caseRef: 'malformed-case.json',
      content: '{ RAW_SENTINEL_MALFORMED_JSON',
      itemPatterns: [],
      reasonPattern: /\b(?:json|parse|syntax|malformed)\b/i,
      sentinels: ['RAW_SENTINEL_MALFORMED_JSON'],
    },
    {
      label: 'top-level JSON array with sentinel',
      fileName: 'top-array.json',
      caseRef: 'top-array.json',
      content: '["RAW_SENTINEL_TOP_ARRAY"]',
      itemPatterns: [],
      reasonPattern: /\b(?:object|json|invalid|expected|must be)\b/i,
      sentinels: ['RAW_SENTINEL_TOP_ARRAY'],
    },
  ];

  for (const s of scenarios) {
    withFixtureRepo({ [s.fileName]: s.content }, (root) => {
      const res = validateCases(root);
      assert.equal(res.ok, false, `${s.label}: expected validateCases to fail closed`);
      assert.equal(res.cases.length, 0, `${s.label}: invalid case must not be accepted`);
      const badChecks = findFailingCaseChecks(res.checks, s.caseRef, s.fileName);
      assert.ok(badChecks.length >= 1, `${s.label}: expected failing REQ-HRN-220 check naming ${s.caseRef}`);
      assertActionableCheck(badChecks[0], {
        caseRef: s.caseRef,
        fileName: s.fileName,
        itemPatterns: s.itemPatterns,
        reasonPattern: s.reasonPattern,
        sentinels: s.sentinels,
        allChecks: res.checks,
        contextLabel: s.label,
      });
    });
  }
});

test('REQ-HRN-071: runEvalCli exits 1 and surfaces validateCases item, reason, and repair/retest action with zero raw-input leakage', async () => {
  const files: Record<string, string> = {
    ...validThreeTargetPair(),
    'bad-cli-target.json': JSON.stringify(
      makeCase('bad-cli-target', [
        { ruleId: 'HRN-1', shouldApply: true, adherenceTarget: 1 },
        { ruleId: 'HRN-2', shouldApply: true, adherenceTarget: 'RAW_SENTINEL_CLI_TARGET' },
      ]),
    ),
    'broken-cli-json.json': '{ RAW_SENTINEL_CLI_JSON',
  };

  await withFixtureRepo(files, async (root) => {
    const textRun = await runEvalCli(['--tier', '1', '--root', root]);
    assert.equal(textRun.exitCode, 1, `expected CLI exit 1; stdout:\n${textRun.stdout}\nstderr:\n${textRun.stderr}`);
    const combined = `${textRun.stdout}\n${textRun.stderr}`;
    assert.equal(combined.includes('RAW_SENTINEL_CLI_TARGET'), false, 'CLI output must not leak raw adherenceTarget sentinel');
    assert.equal(combined.includes('RAW_SENTINEL_CLI_JSON'), false, 'CLI output must not leak raw malformed JSON sentinel');

    const targetFailLine = combined.split(/\r?\n/).find((line) => line.includes('bad-cli-target'));
    assert.ok(targetFailLine !== undefined, `expected CLI output line naming bad-cli-target; got:\n${combined}`);
    assert.match(targetFailLine, targetIndexRe(1), `expected targets[1] on CLI failure line; got:\n${targetFailLine}`);
    assert.match(targetFailLine, /\badherenceTarget\b/, `expected adherenceTarget on CLI failure line; got:\n${targetFailLine}`);
    assert.match(targetFailLine, ADHERENCE_REASON_RE, `expected reason on CLI failure line; got:\n${targetFailLine}`);
    assert.ok(targetFailLine.includes('bad-cli-target.json'), `expected filename in CLI action; got:\n${targetFailLine}`);
    assert.match(targetFailLine, REPAIR_ACTION_RE, `expected repair verb on CLI failure line; got:\n${targetFailLine}`);
    assert.match(targetFailLine, RETEST_ACTION_RE, `expected retest/rerun instruction on CLI failure line; got:\n${targetFailLine}`);

    const jsonFailLine = combined.split(/\r?\n/).find((line) => line.includes('broken-cli-json.json'));
    assert.ok(jsonFailLine !== undefined, `expected CLI output line naming broken-cli-json.json; got:\n${combined}`);
    assert.match(jsonFailLine, /\b(?:json|parse|syntax|malformed)\b/i, `expected JSON parse reason on CLI failure line; got:\n${jsonFailLine}`);
    assert.match(jsonFailLine, REPAIR_ACTION_RE, `expected repair verb on CLI failure line; got:\n${jsonFailLine}`);
    assert.match(jsonFailLine, RETEST_ACTION_RE, `expected retest/rerun instruction on CLI failure line; got:\n${jsonFailLine}`);

    const jsonRun = await runEvalCli(['--tier', '1', '--json', '--root', root]);
    assert.equal(jsonRun.exitCode, 1, 'expected --json CLI run to exit 1');
    assert.equal(jsonRun.stdout.includes('RAW_SENTINEL_CLI_TARGET'), false, '--json output must not leak raw adherenceTarget sentinel');
    assert.equal(jsonRun.stdout.includes('RAW_SENTINEL_CLI_JSON'), false, '--json output must not leak raw malformed JSON sentinel');
    const report = JSON.parse(jsonRun.stdout) as { tiers: Array<{ checks: EvalCheckResult[] }> };
    const checks = report.tiers[0]?.checks ?? [];
    const targetChecks = findFailingCaseChecks(checks, 'bad-cli-target', 'bad-cli-target.json');
    assert.ok(targetChecks.length >= 1, 'expected failing check for bad-cli-target in --json report');
    assertActionableCheck(targetChecks[0], {
      caseRef: 'bad-cli-target',
      fileName: 'bad-cli-target.json',
      itemPatterns: [targetIndexRe(1), /\badherenceTarget\b/],
      reasonPattern: ADHERENCE_REASON_RE,
      sentinels: ['RAW_SENTINEL_CLI_TARGET', 'RAW_SENTINEL_CLI_JSON'],
      allChecks: checks,
      contextLabel: 'cli-json-bad-target',
    });
    const brokenChecks = findFailingCaseChecks(checks, 'broken-cli-json.json', 'broken-cli-json.json');
    assert.ok(brokenChecks.length >= 1, 'expected failing check for broken-cli-json.json in --json report');
    assertActionableCheck(brokenChecks[0], {
      caseRef: 'broken-cli-json.json',
      fileName: 'broken-cli-json.json',
      itemPatterns: [],
      reasonPattern: /\b(?:json|parse|syntax|malformed)\b/i,
      sentinels: ['RAW_SENTINEL_CLI_TARGET', 'RAW_SENTINEL_CLI_JSON'],
      allChecks: checks,
      contextLabel: 'cli-json-broken-json',
    });
  });
});
