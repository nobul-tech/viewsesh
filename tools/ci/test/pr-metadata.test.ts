// Unit tests for `npm run ci:pr-metadata` (tools/ci/src/pr-metadata.ts):
// RFC-0015 REQ-PRC-001 to 004, RFC-0007 REQ-HRN-104, RFC-0008 REQ-BLD-052 and REQ-BLD-055.

import assert from 'node:assert/strict';
import { type SpawnSyncReturns, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { cleanEnv, commitFiles, fixtureRepo, head, newBranch, REPO_ROOT, tempDir } from './git-fixture.ts';

const CLI = path.join(REPO_ROOT, 'tools', 'ci', 'src', 'pr-metadata.ts');
const BOT_AUTHORS = path.join(REPO_ROOT, '.github', 'bot-authors.json');
const SESSION_A = '893905db-e5cc-48d2-b2c4-38739ec640ff';
const SESSION_B = '27fe3bd6-f0ad-48d9-97df-1d0642db717a';

const VALID_BODY = `## Summary

Implements the PR metadata gate checks for RFC-0015.

Depends on: none
Agent-Session: ${SESSION_A}

## Test changes

None

## Review after

None

## Evidence

Unit tests pass locally via node --test.
`;

const FULL_VALID_BODY = `## Summary

Implements the PR metadata gate checks for RFC-0015.

Depends on: none
Agent-Session: ${SESSION_A}

## Requirements

- RFC-0015 REQ-PRC-001..004

## Tests

- node --test tools/ci/test/pr-metadata.test.ts

## Test changes

None

## Review after

None

## Evidence

Unit tests pass locally via node --test.

## AI assistance

Harness: agy/1.5.28
Model: gemini-4
Scope: Implements the PR metadata gate checks for RFC-0015.
`;

function runMeta(args: string[], extraEnv: Record<string, string> = {}): SpawnSyncReturns<string> {
  const env = cleanEnv();
  delete env.GITHUB_EVENT_PATH;
  delete env.GITHUB_ACTOR;
  Object.assign(env, extraEnv);
  return spawnSync(process.execPath, [CLI, ...args], { cwd: REPO_ROOT, env, encoding: 'utf8' });
}

function writeTmp(t: TestContext, name: string, content: string): string {
  const file = path.join(tempDir(t, 'viewsesh-pr-meta-'), name);
  fs.writeFileSync(file, content, 'utf8');
  return file;
}

function combined(r: SpawnSyncReturns<string>): string {
  return `${r.stdout ?? ''}\n${r.stderr ?? ''}`;
}

function agentCommitMsg(subject: string, sessionId: string): string {
  return `${subject}\n\nAssisted-by: agy:gemini-4\nAgent-Session: ${sessionId}\nAgent-Attestation: v=1; harness=agy/1.5.28; model=gemini-4; env=local; os=darwin-arm64; role=session`;
}

function repoWithRange(t: TestContext, commits: { file: string; message: string }[]): { dir: string; range: string } {
  const dir = fixtureRepo(t, { 'README.md': 'base\n' });
  const base = head(dir);
  newBranch(dir, 'feature/test');
  for (const c of commits) commitFiles(dir, { [c.file]: `${c.message}\n` }, c.message);
  return { dir, range: `${base}..${head(dir)}` };
}

test('REQ-PRC-004 --base-only passes when base branch is main and fails on non-main including bot PRs', (t) => {
  const ok = runMeta(['--base-only', '--base=main']);
  assert.equal(ok.status, 0, combined(ok));

  const badEvent = writeTmp(t, 'event.json', JSON.stringify({ pull_request: { base: { ref: 'feature/other' }, user: { login: 'dependabot[bot]' } } }));
  const bad = runMeta(['--base-only', '--event', badEvent, '--bot-authors', BOT_AUTHORS]);
  assert.equal(bad.status, 1, combined(bad));
  const out = combined(bad);
  assert.match(out, /REQ-PRC-004/);
  assert.match(out, /feature\/other/);
  assert.match(out, /retarget.*main/i);
  assert.match(out, /Depends on:/);
});

test('REQ-BLD-052 --title-only validates Conventional Commits subjects and rejects invalid titles with remediation', () => {
  for (const title of ['feat(ci): add pr metadata check', 'feat(ci,md-lint): multi-scope title', 'fix!: reject non-main base', 'chore(deps-dev): bump biome']) {
    const r = runMeta(['--title-only', '--title', title]);
    assert.equal(r.status, 0, `${title}: ${combined(r)}`);
  }

  for (const title of ['Add PR metadata check', 'FEAT: uppercase type', 'feat:', 'unknown(ci): bad type']) {
    const r = runMeta(['--title-only', `--title=${title}`]);
    assert.equal(r.status, 1, `${title}: ${combined(r)}`);
    const out = combined(r);
    assert.match(out, /REQ-BLD-052/);
    assert.match(out, /Conventional Commits/i);
  }
});

test('REQ-PRC-001 accepts Depends on: none and comma-separated #N (state) entries including Markdown framing', (t) => {
  const cases = [
    FULL_VALID_BODY,
    FULL_VALID_BODY.replace('Depends on: none', 'Depends on: #55 (merged), #58 (open), #61 (draft)'),
    FULL_VALID_BODY.replace('Depends on: none', '- **Depends on:** #55 (merged)'),
  ];
  for (const body of cases) {
    const bodyFile = writeTmp(t, 'body.md', body);
    const r = runMeta(['--base', 'main', '--title', 'feat(ci): ok', '--body-file', bodyFile, '--author', 'nobul-jose']);
    assert.equal(r.status, 0, combined(r));
  }
});

test('REQ-PRC-001 rejects missing, empty, HTML-commented, or malformed Depends on: with remediation', (t) => {
  const badBodies = [
    VALID_BODY.replace('Depends on: none\n', ''),
    VALID_BODY.replace('Depends on: none', 'Depends on:   '),
    VALID_BODY.replace('Depends on: none', '<!-- Depends on: none -->'),
    VALID_BODY.replace('Depends on: none', 'Depends on: #0'),
    VALID_BODY.replace('Depends on: none', 'Depends on: bad'),
    VALID_BODY.replace('Depends on: none', 'Depends on: #55 ()'),
    VALID_BODY.replace('Depends on: none', 'Depends on: #55 (   )'),
    VALID_BODY.replace('Depends on: none', 'Depends on: #55 (unclosed'),
    VALID_BODY.replace('Depends on: none', 'Depends on: #55 extra'),
    VALID_BODY.replace('Depends on: none', 'Depends on: none, #55'),
  ];
  for (const body of badBodies) {
    const bodyFile = writeTmp(t, 'bad-deps.md', body);
    const r = runMeta(['--base', 'main', '--title', 'feat(ci): ok', '--body-file', bodyFile, '--author', 'nobul-jose']);
    assert.equal(r.status, 1, combined(r));
    const out = combined(r);
    assert.match(out, /REQ-PRC-001/);
    assert.match(out, /Depends on:/);
  }
});

test('REQ-PRC-002 accepts valid opaque Agent-Session matching a commit trailer in single and multi-session PRs', (t) => {
  const { dir, range } = repoWithRange(t, [
    { file: 'a.txt', message: agentCommitMsg('feat: first', SESSION_A) },
    { file: 'b.txt', message: agentCommitMsg('feat: second', SESSION_B) },
  ]);
  const bodyFile = writeTmp(t, 'multi.md', FULL_VALID_BODY.replace(SESSION_A, SESSION_B));
  const r = runMeta(['--root', dir, '--range', range, '--base', 'main', '--title', 'feat(ci): ok', '--body-file', bodyFile, '--author', 'nobul-jose']);
  assert.equal(r.status, 0, combined(r));
});

test('REQ-PRC-002 rejects missing, short, disallowed, or unmatched Agent-Session tokens with remediation', (t) => {
  const { dir, range } = repoWithRange(t, [{ file: 'a.txt', message: agentCommitMsg('feat: work', SESSION_A) }]);
  const badValues = [null, '40ff', '/Users/fixture-user/session-1234', 'user@example.com', `${SESSION_A} extra prose`, '99999999-0000-0000-0000-000000000000'];
  for (const val of badValues) {
    const body = val === null ? VALID_BODY.replace(`Agent-Session: ${SESSION_A}\n`, '') : VALID_BODY.replace(SESSION_A, val);
    const bodyFile = writeTmp(t, 'bad-sess.md', body);
    const r = runMeta(['--root', dir, '--range', range, '--base', 'main', '--title', 'feat(ci): ok', '--body-file', bodyFile, '--author', 'nobul-jose']);
    assert.equal(r.status, 1, `val=${String(val)}: ${combined(r)}`);
    const out = combined(r);
    assert.match(out, /REQ-PRC-002/);
    assert.match(out, /Agent-Session:/);
  }
});

test('REQ-HRN-104 --provenance-only enforces RFC-0007 provenance grammar (UUID or >=16 chars, optional note, optional state, rejects 8-char prefixes)', (t) => {
  const okCases = [
    `Depends on: #55 (merged), #57 (merged)\nAgent-Session: ${SESSION_A} (mission 40ff-11-rfc7-8-merge)\n`,
    '- **Depends on:** #55 #58\n* **Agent-Session:** opaque-session-id-16ch\n',
    `Depends on: none\nAgent-Session: ${SESSION_A}\n`,
  ];
  for (const body of okCases) {
    const bodyFile = writeTmp(t, 'prov-ok.md', body);
    const r = runMeta(['--provenance-only', '--body-file', bodyFile, '--author', 'nobul-jose']);
    assert.equal(r.status, 0, combined(r));
  }
  for (const body of [
    `Depends on: none\nAgent-Session: 893905db\n`,
    `Depends on: none\nAgent-Session: short1234567890\n`,
    `Depends on: bad\nAgent-Session: ${SESSION_A}\n`,
  ]) {
    const bodyFile = writeTmp(t, 'prov-bad.md', body);
    const r = runMeta(['--provenance-only', '--body-file', bodyFile, '--author', 'nobul-jose']);
    assert.equal(r.status, 1, combined(r));
    assert.match(combined(r), /REQ-HRN-104/);
  }
});

test('REQ-PRC-001 REQ-PRC-002 REQ-PRC-003 treats GitHub pull_request.body: null as empty body (exit 1 with findings, not exit 2)', (t) => {
  const nullBodyEvent = writeTmp(
    t,
    'null-body.json',
    JSON.stringify({ pull_request: { base: { ref: 'main' }, title: 'feat(ci): empty pr', body: null, user: { login: 'nobul-jose' } } }),
  );
  const r = runMeta(['--event', nullBodyEvent, '--bot-authors', BOT_AUTHORS]);
  assert.equal(r.status, 1, combined(r));
  assert.match(combined(r), /REQ-PRC-001/);
  assert.match(combined(r), /REQ-PRC-002/);
  assert.match(combined(r), /REQ-PRC-003/);
});

test('REQ-PRC-002 exempts human-only PRs with zero Agent-Attestation commits from Agent-Session', (t) => {
  const { dir, range } = repoWithRange(t, [{ file: 'h.txt', message: 'feat: human change\n\nSigned-off-by: Dev <dev@example.org>' }]);
  const bodyFile = writeTmp(t, 'human.md', FULL_VALID_BODY.replace(`Agent-Session: ${SESSION_A}\n`, ''));
  const r = runMeta(['--root', dir, '--range', range, '--base', 'main', '--title', 'feat: human change', '--body-file', bodyFile, '--author', 'nobul-jose']);
  assert.equal(r.status, 0, combined(r));
});

test('REQ-PRC-003 validates Summary, Test changes, Review after, and Evidence sections', (t) => {
  const { dir, range } = repoWithRange(t, [{ file: 'a.txt', message: agentCommitMsg('feat: add gate', SESSION_A) }]);
  const okBody = writeTmp(t, 'ok.md', FULL_VALID_BODY);
  const ok = runMeta([
    '--root',
    dir,
    '--range',
    range,
    '--base',
    'main',
    '--title',
    'feat(ci): add gate',
    '--body-file',
    okBody,
    '--author',
    'nobul-jose',
    '--bot-authors',
    BOT_AUTHORS,
  ]);
  assert.equal(ok.status, 0, combined(ok));

  const badBodies: [string, RegExp][] = [
    [
      '## Summary\n\nDepends on: none\nAgent-Session: ' + SESSION_A + '\n\n## Test changes\n\nNone\n\n## Review after\n\nNone\n\n## Evidence\n\nTests pass.\n',
      /Summary/,
    ],
    [VALID_BODY.replace('Implements the PR metadata gate checks for RFC-0015.', 'None'), /Summary/],
    [VALID_BODY.replace('Unit tests pass locally via node --test.', 'None'), /Evidence/],
    [VALID_BODY.replace('## Test changes\n\nNone\n', ''), /Test changes/],
    [VALID_BODY.replace('## Review after\n\nNone\n', '## Review after\n\n<!-- placeholder -->\n'), /Review after/],
  ];
  for (const [body, expectedSection] of badBodies) {
    const bodyFile = writeTmp(t, 'bad-sec.md', body);
    const r = runMeta(['--root', dir, '--range', range, '--base', 'main', '--title', 'feat: ok', '--body-file', bodyFile, '--author', 'nobul-jose']);
    assert.equal(r.status, 1, combined(r));
    const out = combined(r);
    assert.match(out, /REQ-PRC-003/);
    assert.match(out, expectedSection);
  }
});

test('REQ-BLD-055 exempts allow-listed bot PRs via pull_request.user.login and ignores GITHUB_ACTOR', (t) => {
  const botEvent = writeTmp(
    t,
    'bot-event.json',
    JSON.stringify({
      pull_request: {
        base: { ref: 'main' },
        title: 'chore(deps): bump biome from 2.0.0 to 2.0.1',
        body: 'Bumps biome.',
        user: { login: 'dependabot[bot]' },
      },
    }),
  );
  const botOk = runMeta(['--event', botEvent, '--bot-authors', BOT_AUTHORS]);
  assert.equal(botOk.status, 0, combined(botOk));

  const releaseEvent = writeTmp(
    t,
    'release-event.json',
    JSON.stringify({
      pull_request: {
        base: { ref: 'main' },
        title: 'chore(main): release 0.1.0',
        body: 'Release notes.',
        user: { login: 'viewsesh-bot[bot]' },
      },
    }),
  );
  const relOk = runMeta(['--event', releaseEvent, '--bot-authors', BOT_AUTHORS]);
  assert.equal(relOk.status, 0, combined(relOk));

  const humanEvent = writeTmp(
    t,
    'human-event.json',
    JSON.stringify({
      pull_request: {
        base: { ref: 'main' },
        title: 'feat(ci): human pr',
        body: 'Missing all metadata and sections.',
        user: { login: 'nobul-jose' },
      },
    }),
  );
  const spoofed = runMeta(['--event', humanEvent, '--bot-authors', BOT_AUTHORS], { GITHUB_ACTOR: 'dependabot[bot]' });
  assert.equal(spoofed.status, 1, combined(spoofed));
  assert.match(combined(spoofed), /REQ-PRC-001/);
});

test('REQ-PRC-004 CLI supports --help (exit 0) and rejects invalid or conflicting flags (exit 2)', () => {
  const help = runMeta(['--help']);
  assert.equal(help.status, 0, combined(help));
  assert.match(help.stdout, /Usage:/);

  const badFlag = runMeta(['--nope']);
  assert.equal(badFlag.status, 2, combined(badFlag));

  const conflict = runMeta(['--base-only', '--title-only', '--base', 'main', '--title', 'feat: x']);
  assert.equal(conflict.status, 2, combined(conflict));
});

test('REQ-PRC-001 default mode accepts unified RFC-0007 REQ-HRN-104 Depends on: forms and rejects malformed values with v1.1 remediation', (t) => {
  const okCases = [
    FULL_VALID_BODY,
    FULL_VALID_BODY.replace('Depends on: none', 'Depends on: #55'),
    FULL_VALID_BODY.replace('Depends on: none', 'Depends on: #55 (merged), #58 (open), #61 (draft)'),
    FULL_VALID_BODY.replace('Depends on: none', 'Depends on: #55 #58'),
    FULL_VALID_BODY.replace('Depends on: none', 'Depends on: #55 (merged) #58 (open)'),
    FULL_VALID_BODY.replace('Depends on: none', '- **Depends on:** #55 (merged)'),
    FULL_VALID_BODY.replace('Depends on: none', 'Depends on: #55 (closed)'),
  ];
  for (const body of okCases) {
    const bodyFile = writeTmp(t, 'v11-deps-ok.md', body);
    const r = runMeta(['--base', 'main', '--title', 'feat(ci): ok', '--body-file', bodyFile, '--author', 'nobul-jose']);
    assert.equal(r.status, 0, `${body}\n${combined(r)}`);
  }

  const badCases = [
    VALID_BODY.replace('Depends on: none\n', ''),
    VALID_BODY.replace('Depends on: none', 'Depends on:   '),
    VALID_BODY.replace('Depends on: none', '<!-- Depends on: none -->'),
    VALID_BODY.replace('Depends on: none', 'Depends on: #0'),
    VALID_BODY.replace('Depends on: none', 'Depends on: bad'),
    VALID_BODY.replace('Depends on: none', 'Depends on: #55 ()'),
    VALID_BODY.replace('Depends on: none', 'Depends on: #55 (   )'),
    VALID_BODY.replace('Depends on: none', 'Depends on: #55 (unclosed'),
    VALID_BODY.replace('Depends on: none', 'Depends on: #55 extra'),
    VALID_BODY.replace('Depends on: none', 'Depends on: none, #55'),
    VALID_BODY.replace('Depends on: none', 'Depends on: #55,'),
  ];
  for (const body of badCases) {
    const bodyFile = writeTmp(t, 'v11-deps-bad.md', body);
    const r = runMeta(['--base', 'main', '--title', 'feat(ci): ok', '--body-file', bodyFile, '--author', 'nobul-jose']);
    assert.equal(r.status, 1, combined(r));
    const out = combined(r);
    assert.match(out, /REQ-PRC-001/);
    assert.match(out, /Depends on: none/);
    assert.match(out, /Action:/);
    assert.doesNotMatch(out, /comma-separated "#<number> \(merged\|open\|draft\)"/);
  }
});

test('REQ-PRC-002 default mode accepts UUID and >=16-char opaque Agent-Session tokens with optional parenthetical mission notes in single and multi-session PRs', (t) => {
  const opaqueId = 'opaque-session-id-16ch';
  const single = repoWithRange(t, [{ file: 'a.txt', message: agentCommitMsg('feat: single', SESSION_A) }]);
  const singleBody = writeTmp(t, 'v11-sess-single.md', FULL_VALID_BODY.replace(SESSION_A, `${SESSION_A} (mission 40ff-11-rfc7-8-merge)`));
  const singleRes = runMeta([
    '--root',
    single.dir,
    '--range',
    single.range,
    '--base',
    'main',
    '--title',
    'feat(ci): ok',
    '--body-file',
    singleBody,
    '--author',
    'nobul-jose',
  ]);
  assert.equal(singleRes.status, 0, combined(singleRes));

  const opaque = repoWithRange(t, [{ file: 'o.txt', message: agentCommitMsg('feat: opaque', opaqueId) }]);
  for (const line of [`Agent-Session: ${opaqueId}`, `* **Agent-Session:** ${opaqueId} (mission subagent-run)`]) {
    const bodyFile = writeTmp(t, 'v11-sess-opaque.md', FULL_VALID_BODY.replace(`Agent-Session: ${SESSION_A}`, line));
    const r = runMeta([
      '--root',
      opaque.dir,
      '--range',
      opaque.range,
      '--base',
      'main',
      '--title',
      'feat(ci): ok',
      '--body-file',
      bodyFile,
      '--author',
      'nobul-jose',
    ]);
    assert.equal(r.status, 0, `${line}: ${combined(r)}`);
  }

  const multi = repoWithRange(t, [
    { file: 'a.txt', message: agentCommitMsg('feat: first', SESSION_A) },
    { file: 'b.txt', message: agentCommitMsg('feat: second', SESSION_B) },
  ]);
  const multiBody = writeTmp(t, 'v11-sess-multi.md', FULL_VALID_BODY.replace(SESSION_A, `${SESSION_B} (mission 40ff-11-rfc7-8-merge)`));
  const multiRes = runMeta([
    '--root',
    multi.dir,
    '--range',
    multi.range,
    '--base',
    'main',
    '--title',
    'feat(ci): ok',
    '--body-file',
    multiBody,
    '--author',
    'nobul-jose',
  ]);
  assert.equal(multiRes.status, 0, combined(multiRes));
});

test('REQ-PRC-002 default mode rejects truncated 4- to 15-char prefixes, empty, disallowed characters, unparenthesized prose, malformed notes, and unmatched tokens with specific defects', (t) => {
  const { dir, range } = repoWithRange(t, [{ file: 'a.txt', message: agentCommitMsg('feat: work', SESSION_A) }]);
  const cases: [string | null, RegExp, boolean][] = [
    [null, /missing Agent-Session/i, true],
    ['   ', /empty Agent-Session/i, true],
    ['40ff', /shorter than 16 characters/i, true],
    ['893905db', /shorter than 16 characters/i, false],
    ['short1234567890', /shorter than 16 characters/i, false],
    ['/Users/fixture-user/session-1234', /disallowed characters/i, true],
    ['user@example.com', /disallowed characters/i, true],
    [`${SESSION_A} extra prose`, /parenthetical|trailing/i, true],
    [`${SESSION_A} ()`, /parenthetical|trailing/i, true],
    [`${SESSION_A} (   )`, /parenthetical|trailing/i, true],
    [`${SESSION_A} (unclosed`, /parenthetical|trailing/i, true],
    [`${SESSION_A} (note) extra`, /parenthetical|trailing/i, true],
    ['99999999-0000-0000-0000-000000000000', /matches no commit Agent-Session trailer/i, true],
    ['99999999-0000-0000-0000-000000000000 (mission other)', /matches no commit Agent-Session trailer/i, true],
  ];

  for (const [val, defectRe, useRange] of cases) {
    const body = val === null ? VALID_BODY.replace(`Agent-Session: ${SESSION_A}\n`, '') : VALID_BODY.replace(SESSION_A, val);
    const bodyFile = writeTmp(t, 'v11-sess-bad.md', body);
    const args = useRange
      ? ['--root', dir, '--range', range, '--base', 'main', '--title', 'feat(ci): ok', '--body-file', bodyFile, '--author', 'nobul-jose']
      : ['--base', 'main', '--title', 'feat(ci): ok', '--body-file', bodyFile, '--author', 'nobul-jose'];
    const r = runMeta(args);
    assert.equal(r.status, 1, `val=${String(val)}: ${combined(r)}`);
    const out = combined(r);
    assert.match(out, /REQ-PRC-002/, `val=${String(val)}: ${out}`);
    assert.match(out, defectRe, `val=${String(val)}: ${out}`);
    assert.match(out, /Action:/, `val=${String(val)}: ${out}`);
    assert.match(out, /Agent-Session:/, `val=${String(val)}: ${out}`);
  }
});

test('REQ-HRN-104 --provenance-only rejects empty or whitespace-only parenthetical notes, disallowed session characters, and unparenthesized prose', (t) => {
  const badBodies = [
    `Depends on: #55 (   )\nAgent-Session: ${SESSION_A}\n`,
    `Depends on: #55 ()\nAgent-Session: ${SESSION_A}\n`,
    `Depends on: #55 (unclosed\nAgent-Session: ${SESSION_A}\n`,
    `Depends on: #0\nAgent-Session: ${SESSION_A}\n`,
    `Depends on: none, #55\nAgent-Session: ${SESSION_A}\n`,
    `Depends on: none\nAgent-Session: ${SESSION_A} (   )\n`,
    `Depends on: none\nAgent-Session: ${SESSION_A} ()\n`,
    `Depends on: none\nAgent-Session: ${SESSION_A} extra prose\n`,
    `Depends on: none\nAgent-Session: user@example.com\n`,
    `Depends on: none\nAgent-Session: /Users/fixture-user/session-1234\n`,
  ];
  for (const body of badBodies) {
    const bodyFile = writeTmp(t, 'v11-prov-bad.md', body);
    const r = runMeta(['--provenance-only', '--body-file', bodyFile, '--author', 'nobul-jose']);
    assert.equal(r.status, 1, `${body}\n${combined(r)}`);
    const out = combined(r);
    assert.match(out, /REQ-HRN-104/);
    assert.match(out, /Action:/);
  }
});

// REQ-DLV-008 & REQ-DLV-009: ## Requirements, ## Tests, ## AI assistance, and commit-trailer cross-check (RFC-0016 v1.6, D8efc-004).

function bodyWithDlv008(overrides: { requirements?: string; tests?: string; ai?: string; session?: string } = {}): string {
  const sessionLine = overrides.session === '' ? '' : `Agent-Session: ${overrides.session ?? SESSION_A}\n`;
  return [
    '## Summary',
    '',
    'Implements synthetic REQ-DLV-008 and REQ-DLV-009 checks.',
    '',
    'Depends on: none',
    sessionLine.trimEnd(),
    '',
    '## Requirements',
    '',
    overrides.requirements ?? '- RFC-0016 REQ-DLV-008, REQ-DLV-009',
    '',
    '## Tests',
    '',
    overrides.tests ?? '- node --test tools/ci/test/pr-metadata.test.ts',
    '',
    '## Test changes',
    '',
    'None',
    '',
    '## Review after',
    '',
    'None',
    '',
    '## Evidence',
    '',
    'Local tests pass.',
    '',
    '## AI assistance',
    '',
    overrides.ai ?? 'Harness: antigravity-app/2.42.0\nModel: synthetic-model-medium\nScope: Implemented metadata cross-checks.',
    '',
  ].join('\n');
}

function syntheticAgentCommit(subject: string, sessionId: string, harness = 'antigravity-app/2.42.0', model = 'synthetic-model-medium'): string {
  const baseHarness = harness.split('/')[0];
  return `${subject}\n\nAssisted-by: ${baseHarness}:${model}\nAgent-Session: ${sessionId}\nAgent-Attestation: v=1; harness=${harness}; model=${model}; env=local; os=darwin-arm64; role=session`;
}

test('REQ-DLV-008 ci:pr-metadata requires non-placeholder Requirements, Tests, and structured AI assistance on non-bot agent PRs, allows None on human PRs, and exempts bots', (t) => {
  const agentRepo = repoWithRange(t, [{ file: 'a.txt', message: syntheticAgentCommit('feat: agent work', SESSION_A) }]);

  // Valid agent PR passes
  const okFile = writeTmp(t, 'dlv008-ok.md', bodyWithDlv008());
  const ok = runMeta([
    '--root',
    agentRepo.dir,
    '--range',
    agentRepo.range,
    '--base',
    'main',
    '--title',
    'feat(ci): valid dlv008',
    '--body-file',
    okFile,
    '--author',
    'nobul-jose',
    '--bot-authors',
    BOT_AUTHORS,
  ]);
  assert.equal(ok.status, 0, combined(ok));

  // Missing or placeholder Requirements / Tests / AI assistance (including None on agent PR) fails exit 1
  const badBodies: [string, string, RegExp][] = [
    ['placeholder Requirements', bodyWithDlv008({ requirements: 'TBD' }), /Requirements/i],
    ['placeholder Tests', bodyWithDlv008({ tests: '- None' }), /Tests/i],
    ['None AI assistance on agent PR', bodyWithDlv008({ ai: 'None' }), /AI assistance/i],
    ['missing Model in AI assistance', bodyWithDlv008({ ai: 'Harness: antigravity-app/2.42.0\nScope: Added checks.' }), /AI assistance|Model/i],
    ['missing Requirements heading', VALID_BODY, /Requirements/i],
  ];
  for (const [label, text, expectedRe] of badBodies) {
    const f = writeTmp(t, 'dlv008-bad.md', text);
    const r = runMeta([
      '--root',
      agentRepo.dir,
      '--range',
      agentRepo.range,
      '--base',
      'main',
      '--title',
      'feat(ci): bad dlv008',
      '--body-file',
      f,
      '--author',
      'nobul-jose',
      '--bot-authors',
      BOT_AUTHORS,
    ]);
    assert.equal(r.status, 1, `${label}: ${combined(r)}`);
    assert.match(combined(r), /REQ-DLV-008/, `${label}: ${combined(r)}`);
    assert.match(combined(r), expectedRe, `${label}: ${combined(r)}`);
  }

  // Human PR with zero Agent-Attestation commits passes with ## AI assistance: None
  const humanRepo = repoWithRange(t, [{ file: 'h.txt', message: 'fix: human commit\n\nSigned-off-by: Pat Doe <pat.doe@example.com>' }]);
  const humanFile = writeTmp(t, 'dlv008-human.md', bodyWithDlv008({ session: '', ai: 'None' }));
  const humanRes = runMeta([
    '--root',
    humanRepo.dir,
    '--range',
    humanRepo.range,
    '--base',
    'main',
    '--title',
    'fix: human pr',
    '--body-file',
    humanFile,
    '--author',
    'nobul-jose',
    '--bot-authors',
    BOT_AUTHORS,
  ]);
  assert.equal(humanRes.status, 0, combined(humanRes));

  // Allow-listed bot PR remains exempt
  const botEvent = writeTmp(
    t,
    'dlv008-bot.json',
    JSON.stringify({
      pull_request: {
        base: { ref: 'main' },
        title: 'chore(deps): bump synthetic',
        body: 'Bot bump without sections.',
        user: { login: 'dependabot[bot]' },
      },
    }),
  );
  const botRes = runMeta(['--event', botEvent, '--bot-authors', BOT_AUTHORS]);
  assert.equal(botRes.status, 0, combined(botRes));
});

test('REQ-DLV-009 ci:pr-metadata cross-checks AI assistance Harness and Model against commit trailers when --range is given and skips when --range is omitted', (t) => {
  const { dir, range } = repoWithRange(t, [
    { file: 'a.txt', message: syntheticAgentCommit('feat: first', SESSION_A, 'antigravity-app/2.42.0', 'synthetic-model-medium') },
    { file: 'b.txt', message: syntheticAgentCommit('feat: second', SESSION_B, 'codex/0.119.0', 'synthetic-model-high') },
  ]);

  // Exact + base-name prefix harness match and lowercase model set equality pass
  const matchFile = writeTmp(
    t,
    'dlv009-match.md',
    bodyWithDlv008({
      ai: [
        '- **Harness:** `antigravity-app`, `codex/0.119.0`',
        '- **Model:** `SYNTHETIC-MODEL-HIGH`, `synthetic-model-medium`',
        '- **Scope:** Cross-checked two commits.',
      ].join('\n'),
    }),
  );
  const matchRes = runMeta([
    '--root',
    dir,
    '--range',
    range,
    '--base',
    'main',
    '--title',
    'feat(ci): matching trailers',
    '--body-file',
    matchFile,
    '--author',
    'nobul-jose',
  ]);
  assert.equal(matchRes.status, 0, combined(matchRes));

  // Divergent Model fails exit 1 naming Model, wrong value, and actual trailer value
  const wrongModelFile = writeTmp(
    t,
    'dlv009-wrong-model.md',
    bodyWithDlv008({
      ai: 'Harness: antigravity-app/2.42.0, codex/0.119.0\nModel: synthetic-wrong-model\nScope: Cross-checked two commits.',
    }),
  );
  const wrongModelRes = runMeta([
    '--root',
    dir,
    '--range',
    range,
    '--base',
    'main',
    '--title',
    'feat(ci): mismatched model',
    '--body-file',
    wrongModelFile,
    '--author',
    'nobul-jose',
  ]);
  assert.equal(wrongModelRes.status, 1, combined(wrongModelRes));
  const wrongModelOut = combined(wrongModelRes);
  assert.match(wrongModelOut, /REQ-DLV-009/);
  assert.match(wrongModelOut, /Model:/);
  assert.match(wrongModelOut, /synthetic-wrong-model/);
  assert.match(wrongModelOut, /synthetic-model-medium/);

  // Divergent Harness fails exit 1 naming Harness, wrong value, and actual trailer value
  const wrongHarnessFile = writeTmp(
    t,
    'dlv009-wrong-harness.md',
    bodyWithDlv008({
      ai: 'Harness: claude-code\nModel: synthetic-model-medium, synthetic-model-high\nScope: Cross-checked two commits.',
    }),
  );
  const wrongHarnessRes = runMeta([
    '--root',
    dir,
    '--range',
    range,
    '--base',
    'main',
    '--title',
    'feat(ci): mismatched harness',
    '--body-file',
    wrongHarnessFile,
    '--author',
    'nobul-jose',
  ]);
  assert.equal(wrongHarnessRes.status, 1, combined(wrongHarnessRes));
  const wrongHarnessOut = combined(wrongHarnessRes);
  assert.match(wrongHarnessOut, /REQ-DLV-009/);
  assert.match(wrongHarnessOut, /Harness:/);
  assert.match(wrongHarnessOut, /claude-code/);
  assert.match(wrongHarnessOut, /antigravity-app/);

  // Omitting --range skips commit-trailer cross-check cleanly
  const noRangeRes = runMeta(['--base', 'main', '--title', 'feat(ci): no range', '--body-file', wrongModelFile, '--author', 'nobul-jose']);
  assert.equal(noRangeRes.status, 0, combined(noRangeRes));
});

// REQ-DLV-065, REQ-GOV-090, REQ-GOV-092: governance-diff integration, conditional ## Decision rollout, and <mergeBase> bot-authors enforcement in ci:pr-metadata.

const META_GITATTRIBUTES = [
  'docs/engineering/active-decisions.md linguist-generated=true',
  'docs/engineering/governance-index.json linguist-generated=true',
  'docs/engineering/rfc-index.json linguist-generated=true',
  'docs/engineering/rfc-summary.md linguist-generated=true',
  'docs/traceability.md linguist-generated=true',
  '',
].join('\n');

const META_BOT_AUTHORS = JSON.stringify(
  {
    version: 1,
    bots: [
      {
        role: 'dependabot',
        login: 'dependabot[bot]',
        author_name: 'dependabot[bot]',
        author_email: '49699333+dependabot[bot]@users.noreply.github.com',
      },
      {
        role: 'release',
        login: 'viewsesh-bot[bot]',
        author_name: 'viewsesh-bot[bot]',
        author_email: '368325104+viewsesh-bot[bot]@users.noreply.github.com',
        merge_app: true,
      },
    ],
  },
  null,
  2,
);

const META_BASE_DECISIONS = [
  '| D7141-076 | RFC-0000 is accepted by the commander. | 2026-12-08 | commander | founding prompt | | |',
  '| D8efc-001 | Require rationale and all-or-nothing superseded_by on subsequent rows. | 2026-12-25 | commander | governance review | Captures decision intent inline for every subsequent governance ruling. | |',
  '| D1062-002 | Accept RFC-0001 for implementation. | 2026-12-28 | commander | commander ruling | Authorizes the sample governance specification for implementation. | |',
];

function metaPrinciples(extra = ''): string {
  const lines = [
    '# viewsesh design principles',
    '',
    'Standalone constitution for every change.',
    '',
    'v1.0 (2026-12-28, M1062-005) records standalone principles (`D1062-002`).',
    '',
    '## Principles',
    '',
  ];
  for (let n = 1; n <= 25; n += 1) {
    lines.push(`- **P${n} Principle ${n}.** Standalone repository invariant ${n}.${n === 1 && extra ? ` ${extra}` : ''}`);
  }
  lines.push('');
  return lines.join('\n');
}

function metaDecisions(rows: readonly string[] = META_BASE_DECISIONS): string {
  return [
    '# viewsesh decision log',
    '',
    'v1.0 (2026-12-28, M1062-005) establishes baseline decisions.',
    '',
    '| ID | Decision | Date | By | Source | rationale | superseded_by |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...rows,
    '',
  ].join('\n');
}

async function createMetaGovRepo(t: TestContext): Promise<{ dir: string; baseSha: string; sync: () => void; git: (args: string[]) => string }> {
  const { runGovernanceSync } = await import('../../governance/src/governance-sync.ts');
  const { runTrace } = await import('../../governance/src/trace.ts');
  const { runDocRefs } = await import('../../repo-check/src/doc-refs.ts');
  const dir = tempDir(t, 'viewsesh-pr-meta-gov-');
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k) && k !== 'NODE_TEST_CONTEXT'));
  const git = (args: string[]): string => {
    const r = spawnSync(
      'git',
      ['-c', 'user.name=viewsesh-test', '-c', 'user.email=info@nobul.tech', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=.git/no-hooks', ...args],
      { cwd: dir, env, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 },
    );
    assert.equal(r.status, 0, `git ${args.join(' ')} failed: ${r.stderr}`);
    return r.stdout.trim();
  };
  const write = (files: Record<string, string>) => {
    for (const [rel, content] of Object.entries(files)) {
      const abs = path.join(dir, ...rel.split('/'));
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, content, 'utf8');
    }
  };
  const sync = () => {
    const s = runGovernanceSync({ root: dir });
    assert.equal(s.exitCode, 0, s.stderr);
    const tr = runTrace({ root: dir, write: true });
    assert.equal(tr.exitCode, 0, tr.stderr);
  };

  git(['init', '-q', '-b', 'main']);
  write({
    'package.json': `${JSON.stringify({ name: '@viewsesh/meta-gov-fixture', version: '0.0.0', private: true, type: 'module', workspaces: ['tools/*'] }, null, 2)}\n`,
    '.gitattributes': META_GITATTRIBUTES,
    '.github/bot-authors.json': META_BOT_AUTHORS,
    'README.md': '# Fixture\n\nFollow P1 and P25.\n',
    'docs/design-principles.md': metaPrinciples(),
    'docs/decisions.md': metaDecisions(),
    'docs/features.json': `${JSON.stringify(
      {
        version: 1,
        features: [
          { id: 'F-GOV-001', title: 'Core process', requirements: ['REQ-GOV-001'], status: 'passing', tests: ['tools/sample/test/sample.test.ts'] },
          { id: 'F-TST-001', title: 'Sample feature', requirements: ['REQ-TST-001'], status: 'failing', tests: [], note: 'Tracked in #101.' },
        ],
      },
      null,
      2,
    )}\n`,
    'rfcs/README.md': [
      '# RFCs',
      '',
      '| RFC | Title | Status |',
      '| --- | --- | --- |',
      '| [0000](0000-rfc-process.md) | RFC-lite process | Accepted |',
      '| [0001](0001-sample.md) | Sample spec | Accepted |',
      '',
      '## Requirement ID ranges',
      '',
      '| Range | RFC |',
      '| --- | --- |',
      '| `REQ-GOV-001` to `049` | 0000 |',
      '| `REQ-TST-001` to `099` | 0001 |',
      '',
    ].join('\n'),
    'rfcs/0000-rfc-process.md': [
      '---',
      'rfc: "0000"',
      'status: Accepted',
      'accepted_date: "2026-12-08"',
      'accepted_by: D7141-076',
      'created: "2026-12-08"',
      'version: "1.0"',
      'target: v0.0',
      'description: "RFC process specification for synthetic metadata tests."',
      'authors:',
      '  - "fixture author"',
      'requires: []',
      'supersedes: []',
      'superseded_by: []',
      '---',
      '',
      '# RFC-0000: RFC-lite process',
      '',
      'Versions:',
      '',
      '- v1.0 (2026-12-08) initial fixture.',
      '',
      '## Summary',
      '',
      'RFC process summary.',
      '',
      '## Requirements',
      '',
      '| ID | Requirement (EARS) | Target |',
      '| --- | --- | --- |',
      '| REQ-GOV-001 | Merge shall not auto-accept RFCs (`D7141-076`). [example] | v0.0 |',
      '',
    ].join('\n'),
    'rfcs/0001-sample.md': [
      '---',
      'rfc: "0001"',
      'status: Accepted',
      'accepted_date: "2026-12-28"',
      'accepted_by: D1062-002',
      'created: "2026-12-27"',
      'version: "1.0"',
      'target: v0.0',
      'description: "Sample specification for synthetic metadata tests."',
      'authors:',
      '  - "fixture author"',
      'requires:',
      '  - "0000"',
      'supersedes: []',
      'superseded_by: []',
      '---',
      '',
      '# RFC-0001: Sample spec',
      '',
      'Versions:',
      '',
      '- v1.0 (2026-12-28) initial fixture.',
      '',
      '## Summary',
      '',
      'Sample summary.',
      '',
      '## Requirements',
      '',
      '| ID | Requirement (EARS) | Target |',
      '| --- | --- | --- |',
      '| REQ-TST-001 | Sample tool shall validate inputs (`D1062-002`). [example] | v0.0 |',
      '',
    ].join('\n'),
    'tools/sample/test/sample.test.ts': "import { test } from 'node:test';\ntest('REQ-GOV-001 sample', () => {});\n",
  });
  sync();
  git(['add', '-A']);
  git(['commit', '-q', '--no-verify', '-m', 'chore: base metadata governance repo']);
  const refsRes = runDocRefs({ root: dir, all: true });
  assert.equal(refsRes.exitCode, 0, `base meta fixture audit:refs must be clean:\n${refsRes.stderr}`);
  return { dir, baseSha: git(['rev-parse', 'HEAD']), sync, git };
}

test('REQ-DLV-065 environment: ci:pr-metadata --range requires Decision rollout when docs/decisions.md changes including bots, accepts None-with-reason and substantive entries, and allows omission when untouched', async (t) => {
  const { dir, baseSha, sync, git } = await createMetaGovRepo(t);
  const newRow =
    '| D1062-090 | Record conditional decision rollout check. | 2026-12-28 | commander | governance test | Verifies conditional Decision rollout enforcement in ci:pr-metadata. | |';

  // Branch editing docs/decisions.md with fresh synced indexes.
  git(['checkout', '-q', '-B', 'feature/dec-edit', baseSha]);
  fs.writeFileSync(path.join(dir, 'docs/decisions.md'), metaDecisions([...META_BASE_DECISIONS, newRow]), 'utf8');
  sync();
  git(['add', '-A']);
  git(['commit', '-q', '--no-verify', '-m', agentCommitMsg('docs: add D1062-090', SESSION_A)]);
  const decHead = git(['rev-parse', 'HEAD']);

  // Missing ## Decision rollout (even with near-match heading) fails exit 1 without echoing raw PR sentinel.
  const missingFile = writeTmp(t, 'dlv065-missing.md', `${FULL_VALID_BODY}\n### Decision Rollout (synthetic-private-meta-sentinel)\n\nNone\n`);
  const missingRes = runMeta([
    '--root',
    dir,
    '--range',
    `${baseSha}..${decHead}`,
    '--base',
    'main',
    '--title',
    'docs: add decision',
    '--body-file',
    missingFile,
    '--author',
    'nobul-jose',
  ]);
  assert.equal(missingRes.status, 1, `missing Decision rollout must exit 1:\n${combined(missingRes)}`);
  assert.match(combined(missingRes), /Decision rollout/);
  assert.doesNotMatch(combined(missingRes), /synthetic-private-meta-sentinel/, 'P11: must not echo raw PR text');

  // Allow-listed bot editing docs/decisions.md without Decision rollout also fails exit 1.
  const botMissingFile = writeTmp(t, 'dlv065-bot.md', 'Automated bot edit.\n');
  const botRes = runMeta([
    '--root',
    dir,
    '--range',
    `${baseSha}..${decHead}`,
    '--base',
    'main',
    '--title',
    'chore: bot decision edit',
    '--body-file',
    botMissingFile,
    '--author',
    'dependabot[bot]',
  ]);
  assert.equal(botRes.status, 1, `allow-listed bot editing docs/decisions.md must exit 1:\n${combined(botRes)}`);

  // None — <reason> passes exit 0.
  const noneReasonFile = writeTmp(
    t,
    'dlv065-none.md',
    `${FULL_VALID_BODY}\n## Decision rollout\n\nNone \u2014 records synthetic governance policy with zero pending code obligations.\n`,
  );
  const noneRes = runMeta([
    '--root',
    dir,
    '--range',
    `${baseSha}..${decHead}`,
    '--base',
    'main',
    '--title',
    'docs: add decision with none-reason',
    '--body-file',
    noneReasonFile,
    '--author',
    'nobul-jose',
  ]);
  assert.equal(noneRes.status, 0, `None with reason must exit 0:\n${combined(noneRes)}`);

  // Substantive Decision rollout passes exit 0.
  const substFile = writeTmp(
    t,
    'dlv065-subst.md',
    `${FULL_VALID_BODY}\n## Decision rollout\n\n- D1062-090 -> tools/ci/src/pr-metadata.ts, F-TST-001, owner: ci maintainer, v0.0, #424\n`,
  );
  const substRes = runMeta([
    '--root',
    dir,
    '--range',
    `${baseSha}..${decHead}`,
    '--base',
    'main',
    '--title',
    'docs: add decision with substantive rollout',
    '--body-file',
    substFile,
    '--author',
    'nobul-jose',
  ]);
  assert.equal(substRes.status, 0, `substantive Decision rollout must exit 0:\n${combined(substRes)}`);

  // Untouched docs/decisions.md allows missing ## Decision rollout (exit 0).
  git(['checkout', '-q', '-B', 'feature/readme-only', baseSha]);
  fs.writeFileSync(path.join(dir, 'README.md'), '# Fixture\n\nFollow P1 and P25 in README.\n', 'utf8');
  git(['add', 'README.md']);
  git(['commit', '-q', '--no-verify', '-m', agentCommitMsg('docs: edit readme only', SESSION_A)]);
  const readmeHead = git(['rev-parse', 'HEAD']);
  const noRolloutFile = writeTmp(t, 'dlv065-untouched.md', FULL_VALID_BODY);
  const untouchedRes = runMeta([
    '--root',
    dir,
    '--range',
    `${baseSha}..${readmeHead}`,
    '--base',
    'main',
    '--title',
    'docs: edit readme',
    '--body-file',
    noRolloutFile,
    '--author',
    'nobul-jose',
  ]);
  assert.equal(untouchedRes.status, 0, `untouched docs/decisions.md must exit 0 without Decision rollout:\n${combined(untouchedRes)}`);
});

test('REQ-GOV-090 environment: ci:pr-metadata --range rejects split-endpoint invalid refs with exit 2, normalizes behind-main two-dot ranges, and blocks stale indexes or check:refs failures', async (t) => {
  const { dir, baseSha, sync, git } = await createMetaGovRepo(t);
  const validBodyFile = writeTmp(t, 'gov090-body.md', FULL_VALID_BODY);

  // 1. Split-endpoint invalid ref exits 2.
  const badRange = runMeta([
    '--root',
    dir,
    '--range',
    'main..--output=/tmp/evil',
    '--base',
    'main',
    '--title',
    'feat(ci): bad range',
    '--body-file',
    validBodyFile,
    '--author',
    'nobul-jose',
  ]);
  assert.equal(badRange.status, 2, `split-endpoint invalid range must exit 2:\n${combined(badRange)}`);

  // 2. Stale governance:sync index exits 1.
  git(['checkout', '-q', '-B', 'feature/stale-index', baseSha]);
  fs.writeFileSync(path.join(dir, 'docs/design-principles.md'), metaPrinciples().replace('**P1 Principle 1.**', '**P1 Updated principle title.**'), 'utf8');
  git(['add', 'docs/design-principles.md']);
  git(['commit', '-q', '--no-verify', '-m', agentCommitMsg('docs: stale principles edit', SESSION_A)]);
  const staleHead = git(['rev-parse', 'HEAD']);
  const staleRes = runMeta([
    '--root',
    dir,
    '--range',
    `${baseSha}..${staleHead}`,
    '--base',
    'main',
    '--title',
    'docs: stale index',
    '--body-file',
    validBodyFile,
    '--author',
    'nobul-jose',
  ]);
  assert.equal(staleRes.status, 1, `stale governance index must exit 1:\n${combined(staleRes)}`);

  // 3. Targeted check:refs --diff failure exits 1.
  git(['checkout', '-q', '-B', 'feature/bad-ref', baseSha]);
  fs.writeFileSync(path.join(dir, 'docs/design-principles.md'), metaPrinciples('Cites nonexistent REQ-FAKE-999.'), 'utf8');
  sync();
  git(['add', '-A']);
  git(['commit', '-q', '--no-verify', '-m', agentCommitMsg('docs: add broken ref', SESSION_A)]);
  const badRefHead = git(['rev-parse', 'HEAD']);
  const badRefRes = runMeta([
    '--root',
    dir,
    '--range',
    `${baseSha}..${badRefHead}`,
    '--base',
    'main',
    '--title',
    'docs: broken ref',
    '--body-file',
    validBodyFile,
    '--author',
    'nobul-jose',
  ]);
  assert.equal(badRefRes.status, 1, `check:refs --diff violation must exit 1:\n${combined(badRefRes)}`);

  // 4. Behind-main two-dot range where main added a decision after branch-off passes cleanly for non-governance branch.
  git(['checkout', '-q', '-B', 'feature/clean-behind', baseSha]);
  fs.writeFileSync(path.join(dir, 'README.md'), '# Fixture\n\nFollow P1 and P25 clearly.\n', 'utf8');
  git(['add', 'README.md']);
  git(['commit', '-q', '--no-verify', '-m', agentCommitMsg('docs: clean readme edit', SESSION_A)]);
  const cleanHead = git(['rev-parse', 'HEAD']);

  git(['checkout', '-q', 'main']);
  const mainRow =
    '| D1062-091 | Main-only decision after branch-off. | 2026-12-28 | commander | main commit | Confirms behind-main two-dot ranges normalize through merge-base. | |';
  fs.writeFileSync(path.join(dir, 'docs/decisions.md'), metaDecisions([...META_BASE_DECISIONS, mainRow]), 'utf8');
  sync();
  git(['add', '-A']);
  git(['commit', '-q', '--no-verify', '-m', 'docs: advance main']);
  const advancedMain = git(['rev-parse', 'HEAD']);

  git(['checkout', '-q', 'feature/clean-behind']);
  const behindRes = runMeta([
    '--root',
    dir,
    '--range',
    `${advancedMain}..${cleanHead}`,
    '--base',
    'main',
    '--title',
    'docs: behind main clean',
    '--body-file',
    validBodyFile,
    '--author',
    'nobul-jose',
  ]);
  assert.equal(behindRes.status, 0, `behind-main non-governance branch must exit 0:\n${combined(behindRes)}`);
});

test('REQ-GOV-092 environment: ci:pr-metadata --range reads .github/bot-authors.json from mergeBase across all checks and rejects bot self-addition and bot governance edits', async (t) => {
  const { dir, baseSha, sync, git } = await createMetaGovRepo(t);
  const bareBotBody = writeTmp(t, 'gov092-bot-body.md', 'Automated dependency update without standard PR sections.\n');

  // 1. A4 self-exemption attack: unlisted rogue-bot[bot] adds itself to .github/bot-authors.json in head and submits bare body.
  git(['checkout', '-q', '-B', 'feature/rogue-bot', baseSha]);
  const tampered = JSON.parse(META_BOT_AUTHORS) as { version: number; bots: Array<Record<string, unknown>> };
  tampered.bots.push({
    role: 'dependabot',
    login: 'rogue-bot[bot]',
    author_name: 'rogue-bot[bot]',
    author_email: 'rogue-bot@example.com',
  });
  fs.writeFileSync(path.join(dir, '.github/bot-authors.json'), `${JSON.stringify(tampered, null, 2)}\n`, 'utf8');
  git(['add', '.github/bot-authors.json']);
  git(['commit', '-q', '--no-verify', '-m', 'chore: add rogue-bot[bot]']);
  const rogueHead = git(['rev-parse', 'HEAD']);
  const rogueRes = runMeta([
    '--root',
    dir,
    '--range',
    `${baseSha}..${rogueHead}`,
    '--base',
    'main',
    '--title',
    'chore: update bot authors',
    '--body-file',
    bareBotBody,
    '--author',
    'rogue-bot[bot]',
  ]);
  assert.equal(rogueRes.status, 1, `self-added bot must exit 1:\n${combined(rogueRes)}`);

  // 1b. Allow-listed dependabot[bot] editing .github/bot-authors.json also loses exemption and fails exit 1.
  const allowBotEditListRes = runMeta([
    '--root',
    dir,
    '--range',
    `${baseSha}..${rogueHead}`,
    '--base',
    'main',
    '--title',
    'chore: dependabot edits bot list',
    '--body-file',
    bareBotBody,
    '--author',
    'dependabot[bot]',
  ]);
  assert.equal(allowBotEditListRes.status, 1, `allow-listed bot editing .github/bot-authors.json must exit 1:\n${combined(allowBotEditListRes)}`);

  // 2. Allow-listed dependabot[bot] editing governance file (docs/design-principles.md) loses exemption and fails exit 1.
  git(['checkout', '-q', '-B', 'feature/bot-gov', baseSha]);
  fs.writeFileSync(path.join(dir, 'docs/design-principles.md'), metaPrinciples('Bot edited principles.'), 'utf8');
  sync();
  git(['add', '-A']);
  git(['commit', '-q', '--no-verify', '-m', 'chore: bot edits principles']);
  const botGovHead = git(['rev-parse', 'HEAD']);
  const botGovRes = runMeta([
    '--root',
    dir,
    '--range',
    `${baseSha}..${botGovHead}`,
    '--base',
    'main',
    '--title',
    'chore: bot governance edit',
    '--body-file',
    bareBotBody,
    '--author',
    'dependabot[bot]',
  ]);
  assert.equal(botGovRes.status, 1, `allow-listed bot editing governance file must exit 1:\n${combined(botGovRes)}`);

  // 3. Control: allow-listed dependabot[bot] editing non-governance file (README.md) stays exempt (exit 0).
  git(['checkout', '-q', '-B', 'feature/bot-nongov', baseSha]);
  fs.writeFileSync(path.join(dir, 'README.md'), '# Fixture\n\nBot updated README.\n', 'utf8');
  git(['add', 'README.md']);
  git(['commit', '-q', '--no-verify', '-m', 'chore(deps): bot readme bump']);
  const botNonGovHead = git(['rev-parse', 'HEAD']);
  const botNonGovRes = runMeta([
    '--root',
    dir,
    '--range',
    `${baseSha}..${botNonGovHead}`,
    '--base',
    'main',
    '--title',
    'chore(deps): bump readme',
    '--body-file',
    bareBotBody,
    '--author',
    'dependabot[bot]',
  ]);
  assert.equal(botNonGovRes.status, 0, `allow-listed bot editing non-governance file must stay exempt:\n${combined(botNonGovRes)}`);
});

// REQ-GOV-090, REQ-GOV-091, REQ-DLV-065, REQ-HRN-071, P11: CLI stderr sanitization and changed decision ID / review rerun reporting.

function hasDisallowedCodePointMeta(line: string): boolean {
  for (let i = 0; i < line.length; ) {
    const cp = line.codePointAt(i);
    if (cp === undefined) break;
    if (
      (cp >= 0x0000 && cp <= 0x001f) ||
      (cp >= 0x007f && cp <= 0x009f) ||
      cp === 0x061c ||
      (cp >= 0x200b && cp <= 0x200f) ||
      (cp >= 0x2028 && cp <= 0x202e) ||
      (cp >= 0x2060 && cp <= 0x2069) ||
      cp === 0xfeff
    ) {
      return true;
    }
    i += cp > 0xffff ? 2 : 1;
  }
  return false;
}

function assertCleanMetaStderr(stderr: string, label: string, forbidden: readonly string[]): void {
  for (const token of forbidden) {
    assert.equal(stderr.includes(token), false, `${label}: stderr must not echo "${token}":\n${stderr}`);
  }
  assert.doesNotMatch(stderr, /\/(?:Users|home|private|var|tmp)\/|[A-Za-z]:\\/i, `${label}: stderr must not leak host path:\n${stderr}`);
  assert.doesNotMatch(stderr, /leak-user@example\.invalid/i, `${label}: stderr must not leak synthetic email:\n${stderr}`);
  for (const line of stderr.split('\n')) {
    assert.equal(hasDisallowedCodePointMeta(line), false, `${label}: stderr must not emit REQ-HRN-108 disallowed code points:\n${JSON.stringify(line)}`);
  }
}

function makeMetaRfc(rfc: string, title: string, acceptedDate: string, acceptedBy: string): string {
  return [
    '---',
    `rfc: "${rfc}"`,
    'status: Accepted',
    `accepted_date: "${acceptedDate}"`,
    `accepted_by: ${acceptedBy}`,
    'created: "2026-12-27"',
    'version: "1.0"',
    'target: v0.0',
    `description: "${title} specification for synthetic metadata tests."`,
    'authors:',
    '  - "fixture author"',
    'requires:',
    '  - "0000"',
    'supersedes: []',
    'superseded_by: []',
    '---',
    '',
    `# RFC-${rfc}: ${title}`,
    '',
    'Versions:',
    '',
    '- v1.0 (2026-12-28) initial fixture.',
    '',
    '## Summary',
    '',
    'Synthetic summary.',
    '',
    '## Requirements',
    '',
    '| ID | Requirement (EARS) | Target |',
    '| --- | --- | --- |',
    '| REQ-NEW-001 | Synthetic check shall sanitize output (`D1062-002`). [example] | v0.0 |',
    '',
  ].join('\n');
}

test('REQ-GOV-090 REQ-GOV-091 environment: ci:pr-metadata --range sanitizes stderr for hostile decision.by, accepted_by, accepted_date, and malformed --bot-authors host path', async (t) => {
  const { dir, baseSha, git } = await createMetaGovRepo(t);
  const hostileEmail = 'leak-user@example.invalid';
  const hostilePath = '/Users/fixture-user/private';
  const hostileControls = '\u202E\u200B\u001B';

  // 1. Hostile decision.by via governance-diff -> ci:pr-metadata --range stderr.
  git(['checkout', '-q', '-B', 'feature/hostile-dec-by', baseSha]);
  const hostileByRow = `| D1062-092 | Accept RFC-0045 for implementation. | 2026-12-28 | hostile-by-token ${hostileEmail} ${hostilePath} ${hostileControls} | governance test | Verifies ci:pr-metadata stderr redacts hostile decision By fields cleanly. | |`;
  fs.writeFileSync(path.join(dir, 'docs/decisions.md'), metaDecisions([...META_BASE_DECISIONS, hostileByRow]), 'utf8');
  fs.writeFileSync(path.join(dir, 'rfcs/0045-hostile-by.md'), makeMetaRfc('0045', 'Hostile By spec', '2026-12-28', 'D1062-092'), 'utf8');
  git(['add', '-A']);
  git(['commit', '-q', '--no-verify', '-m', agentCommitMsg('docs: hostile decision by', SESSION_A)]);
  const hostileByHead = git(['rev-parse', 'HEAD']);
  const hostileByBody = writeTmp(
    t,
    'hostile-by-body.md',
    `${FULL_VALID_BODY}\n## Decision rollout\n\n- D1062-092 -> rfcs/0045-hostile-by.md, owner: ci maintainer, v0.0, #424\n`,
  );
  const hostileByRes = runMeta([
    '--root',
    dir,
    '--range',
    `${baseSha}..${hostileByHead}`,
    '--base',
    'main',
    '--title',
    'docs: hostile decision by',
    '--body-file',
    hostileByBody,
    '--author',
    'nobul-jose',
  ]);
  assert.equal(hostileByRes.status, 1, combined(hostileByRes));
  assert.equal(hostileByRes.stdout, '', combined(hostileByRes));
  assert.match(hostileByRes.stderr, /REQ-GOV-091/, combined(hostileByRes));
  assert.match(hostileByRes.stderr, /\bRFC-0045\b/, combined(hostileByRes));
  assert.match(hostileByRes.stderr, /Action:/, combined(hostileByRes));
  assertCleanMetaStderr(hostileByRes.stderr, 'hostile decision.by', ['hostile-by-token', hostileEmail, hostilePath, dir]);

  // 2. Hostile headMeta.acceptedBy via ci:pr-metadata --range stderr.
  git(['checkout', '-q', '-B', 'feature/hostile-accby', baseSha]);
  const hostileAccByVal = `"hostile-accby-token ${hostileEmail} ${hostilePath} ${hostileControls}"`;
  fs.writeFileSync(path.join(dir, 'rfcs/0045-hostile-accby.md'), makeMetaRfc('0045', 'Hostile accepted_by spec', '2026-12-28', hostileAccByVal), 'utf8');
  git(['add', '-A']);
  git(['commit', '-q', '--no-verify', '-m', agentCommitMsg('docs: hostile accepted_by', SESSION_A)]);
  const hostileAccByHead = git(['rev-parse', 'HEAD']);
  const validBodyFile = writeTmp(t, 'hostile-valid-body.md', FULL_VALID_BODY);
  const hostileAccByRes = runMeta([
    '--root',
    dir,
    '--range',
    `${baseSha}..${hostileAccByHead}`,
    '--base',
    'main',
    '--title',
    'docs: hostile accepted_by',
    '--body-file',
    validBodyFile,
    '--author',
    'nobul-jose',
  ]);
  assert.equal(hostileAccByRes.status, 1, combined(hostileAccByRes));
  assert.equal(hostileAccByRes.stdout, '', combined(hostileAccByRes));
  assert.match(hostileAccByRes.stderr, /REQ-GOV-091/, combined(hostileAccByRes));
  assert.match(hostileAccByRes.stderr, /\bRFC-0045\b/, combined(hostileAccByRes));
  assert.match(hostileAccByRes.stderr, /\baccepted_by\b/, combined(hostileAccByRes));
  assert.match(hostileAccByRes.stderr, /Action:/, combined(hostileAccByRes));
  assertCleanMetaStderr(hostileAccByRes.stderr, 'hostile headMeta.acceptedBy', ['hostile-accby-token', hostileEmail, hostilePath, dir]);

  // 3. Hostile headMeta.acceptedDate via ci:pr-metadata --range stderr.
  git(['checkout', '-q', '-B', 'feature/hostile-date', baseSha]);
  const rfc0001Path = path.join(dir, 'rfcs/0001-sample.md');
  const hostileDateVal = `2026-12-29 hostile-date-token ${hostileEmail} ${hostilePath} ${hostileControls}`;
  fs.writeFileSync(rfc0001Path, fs.readFileSync(rfc0001Path, 'utf8').replace('accepted_date: "2026-12-28"', `accepted_date: "${hostileDateVal}"`), 'utf8');
  git(['add', 'rfcs/0001-sample.md']);
  git(['commit', '-q', '--no-verify', '-m', agentCommitMsg('docs: hostile accepted_date', SESSION_A)]);
  const hostileDateHead = git(['rev-parse', 'HEAD']);
  const hostileDateRes = runMeta([
    '--root',
    dir,
    '--range',
    `${baseSha}..${hostileDateHead}`,
    '--base',
    'main',
    '--title',
    'docs: hostile accepted_date',
    '--body-file',
    validBodyFile,
    '--author',
    'nobul-jose',
  ]);
  assert.equal(hostileDateRes.status, 1, combined(hostileDateRes));
  assert.equal(hostileDateRes.stdout, '', combined(hostileDateRes));
  assert.match(hostileDateRes.stderr, /REQ-GOV-091/, combined(hostileDateRes));
  assert.match(hostileDateRes.stderr, /\bRFC-0001\b/, combined(hostileDateRes));
  assert.match(hostileDateRes.stderr, /\baccepted_date\b/, combined(hostileDateRes));
  assert.match(hostileDateRes.stderr, /Action:/, combined(hostileDateRes));
  assertCleanMetaStderr(hostileDateRes.stderr, 'hostile headMeta.acceptedDate', ['hostile-date-token', hostileEmail, hostilePath, dir]);

  // 4. Malformed --bot-authors file at an absolute host path must redact host path and hostile bytes on exit-3 stderr.
  git(['checkout', '-q', '-B', 'feature/clean-bot-check', baseSha]);
  fs.writeFileSync(path.join(dir, 'README.md'), '# Fixture\n\nFollow P1 and P25 clearly.\n', 'utf8');
  git(['add', 'README.md']);
  git(['commit', '-q', '--no-verify', '-m', agentCommitMsg('docs: readme update', SESSION_A)]);
  const cleanHead = git(['rev-parse', 'HEAD']);

  const badBotDir = tempDir(t, 'viewsesh-pr-meta-bot-host-');
  const badBotJson = path.join(badBotDir, 'malformed-bot-authors.json');
  fs.writeFileSync(badBotJson, `${hostileControls} ${hostileEmail} ${hostilePath} {not-json`, 'utf8');
  const badBotSchema = path.join(badBotDir, 'invalid-bot-schema.json');
  fs.writeFileSync(badBotSchema, '{"version": 1}\n', 'utf8');

  for (const [label, botPath] of [
    ['malformed JSON --bot-authors', badBotJson],
    ['invalid schema --bot-authors', badBotSchema],
  ] as const) {
    const botRes = runMeta([
      '--root',
      dir,
      '--range',
      `${baseSha}..${cleanHead}`,
      '--base',
      'main',
      '--title',
      'docs: check bot authors',
      '--body-file',
      validBodyFile,
      '--author',
      'nobul-jose',
      '--bot-authors',
      botPath,
    ]);
    assert.equal(botRes.status, 3, `${label}: expected exit 3:\n${combined(botRes)}`);
    assert.equal(botRes.stdout, '', `${label}: stdout must be empty on exit 3`);
    assert.match(botRes.stderr, /malformed bot allow-list/i, `${label}:\n${botRes.stderr}`);
    assertCleanMetaStderr(botRes.stderr, label, [badBotDir, botPath, hostileEmail, hostilePath, dir]);
  }
});

test('REQ-DLV-065 environment: ci:pr-metadata --range names added and modified decision IDs in stderr and directs review and pr:preflight rerun', async (t) => {
  const { dir, baseSha, sync, git } = await createMetaGovRepo(t);
  const reviewRerunRe = /re-?run(?:ning)?\b[^.\n]*\breview\b|\breview\s+re-?run\b/i;

  // 1. Newly added decision rows.
  const row96 =
    '| D1062-096 | Require Decision rollout diagnostics to name added decision IDs. | 2026-12-28 | commander | governance review | Ensures ci:pr-metadata stderr identifies every decision needing rollout accounting. | |';
  const row97 =
    '| D1062-097 | Require review rerun alongside pr:preflight in Decision rollout actions. | 2026-12-28 | commander | governance review | Ensures authors re-verify review verdicts after updating Decision rollout entries. | |';
  git(['checkout', '-q', '-B', 'feature/dlv065-added', baseSha]);
  fs.writeFileSync(path.join(dir, 'docs/decisions.md'), metaDecisions([...META_BASE_DECISIONS, row96, row97]), 'utf8');
  sync();
  git(['add', '-A']);
  git(['commit', '-q', '--no-verify', '-m', agentCommitMsg('docs: add D1062-096 and D1062-097', SESSION_A)]);
  const addedHead = git(['rev-parse', 'HEAD']);

  // Positive control: valid ## Decision rollout exits 0.
  const okBody = writeTmp(
    t,
    'dlv065-cli-ok.md',
    `${FULL_VALID_BODY}\n## Decision rollout\n\n- D1062-096, D1062-097 -> tools/ci/src/governance-diff.ts, owner: ci maintainer, v0.0, #424\n`,
  );
  const okRes = runMeta([
    '--root',
    dir,
    '--range',
    `${baseSha}..${addedHead}`,
    '--base',
    'main',
    '--title',
    'docs: add decisions',
    '--body-file',
    okBody,
    '--author',
    'nobul-jose',
  ]);
  assert.equal(okRes.status, 0, `positive control must pass:\n${combined(okRes)}`);

  // Negative control: missing ## Decision rollout (with hostile near-match text) names both IDs and directs review + pr:preflight rerun.
  const missingBody = writeTmp(t, 'dlv065-cli-missing.md', `${FULL_VALID_BODY}\n### Decision Rollout: leak-rollout-sentinel\n\nNone\n`);
  const addedRes = runMeta([
    '--root',
    dir,
    '--range',
    `${baseSha}..${addedHead}`,
    '--base',
    'main',
    '--title',
    'docs: add decisions',
    '--body-file',
    missingBody,
    '--author',
    'nobul-jose',
  ]);
  assert.equal(addedRes.status, 1, combined(addedRes));
  assert.equal(addedRes.stdout, '', combined(addedRes));
  assert.match(addedRes.stderr, /REQ-DLV-065/, addedRes.stderr);
  assert.ok(addedRes.stderr.includes('D1062-096'), `stderr must name D1062-096:\n${addedRes.stderr}`);
  assert.ok(addedRes.stderr.includes('D1062-097'), `stderr must name D1062-097:\n${addedRes.stderr}`);
  assert.match(addedRes.stderr, /## Decision rollout/, addedRes.stderr);
  assert.match(addedRes.stderr, reviewRerunRe, `stderr must direct re-running review:\n${addedRes.stderr}`);
  assert.match(addedRes.stderr, /npm run pr:preflight/, addedRes.stderr);
  assert.equal(addedRes.stderr.includes('leak-rollout-sentinel'), false, 'P11: must not echo raw near-match heading text');

  // 2. Modified existing decision row (superseded_by backfill) plus newly added row.
  git(['checkout', '-q', '-B', 'feature/dlv065-modified', addedHead]);
  const row96Superseded =
    '| D1062-096 | Require Decision rollout diagnostics to name added decision IDs. | 2026-12-28 | commander | governance review | Ensures ci:pr-metadata stderr identifies every decision needing rollout accounting. | D1062-098 |';
  const row98 =
    '| D1062-098 | Replace prior rollout guidance to cover both added and modified decision rows. | 2026-12-28 | commander | governance review | Ensures modified decision rows appear alongside new rows in ci:pr-metadata diagnostics. | |';
  fs.writeFileSync(path.join(dir, 'docs/decisions.md'), metaDecisions([...META_BASE_DECISIONS, row96Superseded, row97, row98]), 'utf8');
  sync();
  git(['add', '-A']);
  git(['commit', '-q', '--no-verify', '-m', agentCommitMsg('docs: supersede D1062-096 with D1062-098', SESSION_A)]);
  const modifiedHead = git(['rev-parse', 'HEAD']);

  const modRes = runMeta([
    '--root',
    dir,
    '--range',
    `${addedHead}..${modifiedHead}`,
    '--base',
    'main',
    '--title',
    'docs: update decisions',
    '--body-file',
    missingBody,
    '--author',
    'nobul-jose',
  ]);
  assert.equal(modRes.status, 1, combined(modRes));
  assert.match(modRes.stderr, /REQ-DLV-065/, modRes.stderr);
  assert.ok(modRes.stderr.includes('D1062-096'), `stderr must name modified D1062-096:\n${modRes.stderr}`);
  assert.ok(modRes.stderr.includes('D1062-098'), `stderr must name added D1062-098:\n${modRes.stderr}`);
  assert.match(modRes.stderr, /## Decision rollout/, modRes.stderr);
  assert.match(modRes.stderr, reviewRerunRe, `stderr must direct re-running review:\n${modRes.stderr}`);
  assert.match(modRes.stderr, /npm run pr:preflight/, modRes.stderr);
});
