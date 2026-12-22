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

// REQ-DLV-008 & REQ-DLV-009: ## Requirements, ## Tests, ## AI assistance, and commit-trailer cross-check (RFC-0016 v1.6, D8326-018).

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
