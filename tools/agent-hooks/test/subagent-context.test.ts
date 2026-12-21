// Tests for subagent-context hook (RFC-0005 REQ-HRN-255, 056, 025, 012, 044).

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { test } from 'node:test';

import { cleanGitEnv } from '../src/agy-hook.ts';
import { KNOWN_PROFILES, main, runSubagentContext } from '../src/subagent-context.ts';

const SUBAGENT_CONTEXT_SCRIPT = path.resolve(import.meta.dirname, '..', 'src', 'subagent-context.ts');

const AT = '@';
const SLASH = '/';
const PLANTED_EMAIL = 'alice.smith' + AT + 'corp-mail.io';
const PLANTED_HOME = SLASH + 'Users' + SLASH + 'alice';
const BOOSTER_RE = /\b(MUST|ALWAYS|NEVER|NOT|CRITICAL|IMPORTANT|REQUIRED)\b/;
const FIXED_PATHS =
  'docs/design-principles.md docs/decisions.md rfcs/README.md docs/engineering/rfc-summary.md docs/engineering/research-summary.md docs/research/README.md REVIEW.md agents/rules/ agents/profiles/ docs/engineering/context-profiles.md'.split(
    ' ',
  );

function parseAdditionalContext(stdout: string): string {
  assert.ok(stdout.trim().startsWith('{'), `expected JSON stdout, got ${JSON.stringify(stdout)}`);
  const out = JSON.parse(stdout) as { hookSpecificOutput?: Record<string, unknown> };
  assert.ok(out.hookSpecificOutput && typeof out.hookSpecificOutput === 'object', 'missing hookSpecificOutput');
  assert.equal(out.hookSpecificOutput.hookEventName, 'SubagentStart');
  return String(out.hookSpecificOutput.additionalContext ?? '');
}

test('REQ-HRN-255 REQ-HRN-056 subagent-context --via claude emits fixed paths, area-rule notice, facts only, and matching profile path', () => {
  assert.equal(KNOWN_PROFILES.has('code-reviewer'), true);
  const revPayload = JSON.stringify({ hook_event_name: 'SubagentStart', agent_id: 'a1', agent_type: 'code-reviewer' });
  const rev = runSubagentContext(revPayload, {}, ['--via', 'claude']);
  assert.deepEqual([rev.exitCode, rev.stderr], [0, '']);
  const revCtx = parseAdditionalContext(rev.stdout);
  assert.ok(revCtx.length > 0 && revCtx.length < 2000, `expected < 2000 chars, got ${revCtx.length}`);
  for (const p of FIXED_PATHS) assert.ok(revCtx.includes(p), `missing ${p}`);
  assert.match(revCtx, /area rule.*RFCs,\s*decisions,?\s+and\s+invariants/i);
  assert.doesNotMatch(revCtx, BOOSTER_RE);
  assert.ok(revCtx.includes('agents/profiles/code-reviewer.md'));

  const gpPayload = JSON.stringify({ hook_event_name: 'SubagentStart', agent_id: 'a2', agent_type: 'general-purpose' });
  const gp = runSubagentContext(gpPayload, {}, ['--via', 'claude']);
  assert.deepEqual([gp.exitCode, gp.stderr], [0, '']);
  const gpCtx = parseAdditionalContext(gp.stdout);
  assert.ok(gpCtx.length > 0 && gpCtx.length < 2000);
  assert.doesNotMatch(gpCtx, BOOSTER_RE);
  assert.doesNotMatch(gpCtx, /agents\/profiles\/[a-z0-9-]+\.md/);
});

test('REQ-HRN-255 subagent-context emits a single pointer line naming docs/engineering/research-summary.md and docs/research/README.md', () => {
  const payload = JSON.stringify({ hook_event_name: 'SubagentStart', agent_id: 'a3', agent_type: 'researcher' });
  const res = runSubagentContext(payload, {}, ['--via', 'claude']);
  assert.deepEqual([res.exitCode, res.stderr], [0, '']);
  const ctx = parseAdditionalContext(res.stdout);
  assert.ok(ctx.length > 0 && ctx.length < 2000, `expected < 2000 chars, got ${ctx.length}`);
  const researchLines = ctx.split('\n').filter((line) => line.includes('docs/engineering/research-summary.md'));
  assert.equal(researchLines.length, 1, `expected 1 pointer line for docs/engineering/research-summary.md; got:\n${ctx}`);
  assert.ok(researchLines[0].includes('docs/research/README.md'), `expected pointer line to also name docs/research/README.md; got:\n${researchLines[0]}`);
  assert.doesNotMatch(researchLines[0], BOOSTER_RE);
  assert.doesNotMatch(researchLines[0], /^(?:-\s*)?(?:do not|don't|never|avoid)\b/i);
});

test('REQ-HRN-025 subagent-context --via claude emits for Claude Code and steps aside on cursor_version or Cursor subagentStart', () => {
  const ccPayload = JSON.stringify({ hook_event_name: 'SubagentStart', agent_id: 'a1', agent_type: 'researcher' });
  const cc = runSubagentContext(ccPayload, {}, ['--via', 'claude']);
  assert.equal(cc.exitCode, 0);
  assert.ok(parseAdditionalContext(cc.stdout).includes('agents/profiles/researcher.md'));

  const curPayload = JSON.stringify({ hook_event_name: 'SubagentStart', cursor_version: '0.50.0', agent_id: 'a1', agent_type: 'code-reviewer' });
  const curViaClaude = runSubagentContext(curPayload, {}, ['--via', 'claude']);
  assert.deepEqual([curViaClaude.exitCode, curViaClaude.stdout, curViaClaude.stderr], [0, '', '']);

  const curSub = runSubagentContext(JSON.stringify({ hook_event_name: 'subagentStart', cursor_version: '0.50.0', conversation_id: 'c1' }), {}, []);
  assert.deepEqual([curSub.exitCode, curSub.stdout, curSub.stderr], [0, '', '']);
});

test('REQ-HRN-012 REQ-HRN-044 subagent-context fails open on malformed stdin and read errors without leaking email or home path', () => {
  const bad = runSubagentContext(`{ bad ${PLANTED_EMAIL} ${PLANTED_HOME}`, {}, ['--via', 'claude']);
  assert.deepEqual([bad.exitCode, bad.stdout], [0, '']);
  assert.ok(bad.stderr.length > 0, 'fail-open error must be reported on stderr');
  assert.ok(!bad.stderr.includes(PLANTED_EMAIL) && !bad.stderr.includes(PLANTED_HOME));

  const out: string[] = [];
  const err: string[] = [];
  const readBoom = (): string => {
    throw new Error(`boom at ${PLANTED_HOME} for ${PLANTED_EMAIL}`);
  };
  const code = main(
    ['--via', 'claude'],
    {},
    readBoom,
    (s) => out.push(s),
    (s) => err.push(s),
  );
  const errText = err.join('');
  assert.deepEqual([code, out.join('')], [0, '']);
  assert.ok(errText.length > 0, 'main fail-open error must be reported on stderr');
  assert.ok(!errText.includes(PLANTED_EMAIL) && !errText.includes(PLANTED_HOME));
});

test('REQ-HRN-070 REQ-HRN-073 REQ-HRN-255 subagent-context spawned child process exercises default import.meta.main wiring', () => {
  const run = spawnSync(process.execPath, [SUBAGENT_CONTEXT_SCRIPT, '--via', 'claude'], {
    input: JSON.stringify({ hook_event_name: 'SubagentStart', agent_id: 'spawn-sub-1', agent_type: 'researcher' }),
    env: cleanGitEnv(),
    encoding: 'utf8',
  });
  assert.equal(run.status, 0, run.stderr);
  assert.equal(run.stderr, '');
  const ctx = parseAdditionalContext(run.stdout);
  assert.ok(ctx.includes('docs/engineering/research-summary.md') && ctx.includes('docs/research/README.md'));
  assert.ok(ctx.includes('agents/profiles/researcher.md'));
});
