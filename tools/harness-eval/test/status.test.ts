import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { runSessionContext } from '../../agent-hooks/src/session-context.ts';
import type { HarnessId } from '../src/scheduled.ts';
import {
  checkOverdueHarnesses,
  ensureHarnessReviewIssue,
  formatOfflineStatusReport,
  type GitHubComment,
  type GitHubIssue,
  HARNESS_EVAL_LABEL,
  type HarnessRunSummary,
  type IssuesClient,
  runStatusIssues,
  STATUS_ISSUE_TITLE,
  syncStatusSnapshot,
  upsertStatusComment,
} from '../src/status.ts';

function fakeClient(initIssues: GitHubIssue[] = [], initComments: Record<number, GitHubComment[]> = {}) {
  const issues = initIssues.map((i) => ({ ...i, labels: [...i.labels] }));
  const comments = new Map<number, GitHubComment[]>(Object.entries(initComments).map(([k, v]) => [Number(k), v.map((c) => ({ ...c }))]));
  let [ni, nc] = [Math.max(0, ...issues.map((i) => i.number)) + 1, Math.max(0, ...[...comments.values()].flat().map((c) => c.id)) + 1];
  const client: IssuesClient = {
    listIssues: (s) => issues.filter((i) => s === 'all' || i.state === 'open'),
    listComments: (n) => [...(comments.get(n) ?? [])],
    createIssue: (title, body, labels) => {
      const issue: GitHubIssue = { number: ni++, title, body, state: 'open', labels: [...labels], createdAt: '2026-12-13T10:00:00Z' };
      issues.push(issue);
      return issue;
    },
    createComment: (n, body) => {
      const c: GitHubComment = { id: nc++, body, updatedAt: '2026-12-13T10:00:00Z' };
      comments.set(n, [...(comments.get(n) ?? []), c]);
      return c;
    },
    updateComment: (id, body) => {
      for (const list of comments.values()) {
        const hit = list.find((c) => c.id === id);
        if (hit) return Object.assign(hit, { body, updatedAt: '2026-12-13T10:05:00Z' });
      }
      throw new Error(`comment ${id} not found`);
    },
  };
  return { client, issues, comments };
}

const I = (
  number: number,
  title: string,
  body: string,
  labels = [HARNESS_EVAL_LABEL],
  state: 'open' | 'closed' = 'open',
  createdAt = '2026-12-01T00:00:00Z',
): GitHubIssue => ({ number, title, body, state, labels, createdAt });
const C = (id: number, body: string): GitHubComment => ({ id, body, updatedAt: '2026-12-13T05:17:00Z' });
const F = (kind: string, harness: HarnessId, model: string, x: Record<string, unknown> = {}) => ({
  kind,
  harness,
  harnessVersion: '1.5.28',
  model,
  commit: 'abcdef1',
  runId: 'run-1',
  ...x,
});
const R = (harness: HarnessId, model: string, cost: number | null, tokens: number): HarnessRunSummary => ({
  harness,
  harnessVersion: '1.5.28',
  model,
  date: '2026-12-13T05:17:00Z',
  commit: 'abcdef1',
  runId: 'ci-1',
  livePassed: 5,
  liveFailed: 0,
  trials: 3,
  regressions: [],
  belowTarget: [],
  costUsdTotal: cost,
  costUsdMean: cost === null ? null : cost / 3,
  totalTokensTotal: tokens,
  totalTokensMean: tokens / 3,
});
const NOW = new Date('2026-12-13T10:00:00Z');

test('REQ-HRN-238: --issues validates artifact schema, strips sentinel free text, and opens/comments on outcome issues', () => {
  const { client, issues, comments } = fakeClient();
  const sentinels = ['SECRET-RECORD-999', '/Users/fixture-user/.ssh/id_rsa', 'leak@private.example'];
  const raw = {
    schemaVersion: 1,
    writer: 'harness-status',
    generatedAt: '2026-12-13T10:00:00Z',
    extraSecret: sentinels[0],
    runs: [],
    findings: [
      F('probe-failed', 'antigravity', 'gemini-4-carbon-low', { note: sentinels[1] }),
      F('regression', 'claude-code', 'haiku', { subjectId: 'case-01' }),
      F('rule-shows-nothing', 'cursor', 'auto', { subjectId: 'HRN-1' }),
      F('below-target', 'cursor', 'auto', { subjectId: 'HRN-2', measured: 0.6, target: 1 }),
      F('auth-or-runner-error', 'antigravity', 'gemini-4-carbon-low'),
      F('cost-spike', 'antigravity', 'gemini-4-carbon-low'),
      F('below-target', 'claude-code', 'haiku', { subjectId: sentinels[2] }),
      F('toString', 'claude-code', 'haiku'),
      F('constructor', 'antigravity', 'gemini-4-carbon-low'),
    ],
  };
  const r1 = runStatusIssues(client, raw, NOW, { runOverdue: false, runReview: false });
  assert.deepEqual(
    r1.opened.map((i) => i.title),
    [
      'Harness evaluation: probe failed (antigravity)',
      'Harness evaluation: regression (claude-code, haiku)',
      'Harness evaluation: rule shows nothing (HRN-1)',
      'Harness evaluation: below target (HRN-2, cursor)',
      'Harness evaluation: auth or runner error (antigravity)',
      'Harness evaluation: cost spike (antigravity, gemini-4-carbon-low)',
    ],
  );
  for (const issue of r1.opened) {
    assert.ok(issue.labels.includes(HARNESS_EVAL_LABEL));
    assert.match(issue.body, /Evidence:[\s\S]*Action:[\s\S]*Owner:[\s\S]*Due date: \d{4}-\d{2}-\d{2}/);
  }
  assert.match(r1.opened[0].body, /Due date: 2026-12-20/);
  assert.match(r1.opened[2].body, /Due date: 2027-01-10/);
  assert.match(r1.opened[3].body, /Due date: 2026-12-27/);
  assert.match(r1.opened[4].body, /Due date: 2026-12-14/);
  const all = issues.map((i) => `${i.title}\n${i.body}`).join('\n');
  for (const s of sentinels) assert.equal(all.includes(s), false, s);
  const r2 = runStatusIssues(client, raw, NOW, { runOverdue: false, runReview: false });
  assert.deepEqual([r2.opened.length, r2.commented.length, (comments.get(r1.opened[0].number) ?? []).length], [0, 6, 1]);
});

test('REQ-HRN-241: status issue rewrites only its own writer comment and reports total/mean cost and tokens', () => {
  const kept = '<!-- viewsesh-harness-status:writer=harness-scheduled -->\nlocal comment untouched';
  const { client, comments } = fakeClient([I(10, STATUS_ISSUE_TITLE, 'Status')], { 10: [C(1, kept)] });
  const art = {
    schemaVersion: 1 as const,
    writer: 'harness-status',
    generatedAt: '2026-12-13T05:17:00Z',
    runs: [R('claude-code', 'haiku', 0.12, 1500), R('antigravity', 'gemini-4-carbon-low', null, 9000)],
    findings: [],
  };
  const c1 = upsertStatusComment(client, art);
  const list1 = comments.get(10) ?? [];
  assert.deepEqual([c1.statusIssueNumber, list1.length, list1[0]?.body], [10, 2, kept]);
  assert.match(list1[1].body, /<!-- viewsesh-harness-status:writer=harness-status -->/);
  assert.match(list1[1].body, /0\.1200.*0\.0400/);
  assert.match(list1[1].body, /not reported.*9000.*3000/);
  assert.equal(upsertStatusComment(client, art).commentId, c1.commentId);
  assert.equal((comments.get(10) ?? []).length, 2);
});

test('REQ-HRN-241: the status writer reports each run and finding it rejects, naming the harness, the field and the reason, and keeps the rejected value out of the comment', () => {
  type Rejected = { kind: string; harness: string; field: string; reason: string };
  type WithRejected = ReturnType<typeof runStatusIssues> & { rejected?: Rejected[] };
  const [grok, claude] = ['grok 2.0.15 (f5c6f2a85b5a, public 1.0.106) [unified]', '2.1.346 (Claude Code)'];
  const { client, comments } = fakeClient([I(10, STATUS_ISSUE_TITLE, 'Status')]);
  const art = {
    schemaVersion: 1 as const,
    writer: 'harness-scheduled',
    generatedAt: '2026-12-13T05:17:00Z',
    runs: [
      R('antigravity', 'gemini-4-carbon-low', null, 0),
      { ...R('cursor', 'auto', 0, 0), harnessVersion: grok },
      { ...R('claude-code', 'haiku', 0, 0), harnessVersion: claude },
    ],
    findings: [F('probe-failed', 'claude-code', 'haiku', { harnessVersion: claude }), F('probe-failed', 'antigravity', 'gemini-4-carbon-low')],
  };
  const r = runStatusIssues(client, art, NOW, { runOverdue: false, runReview: false }) as WithRejected;
  assert.ok(Array.isArray(r.rejected), 'runStatusIssues returns the runs and findings it rejected');
  const rejected = r.rejected ?? [];
  assert.deepEqual(
    rejected.map((x) => [x.kind, x.harness, x.field]),
    [
      ['run', 'cursor', 'harnessVersion'],
      ['run', 'claude-code', 'harnessVersion'],
      ['finding', 'claude-code', 'harnessVersion'],
    ],
  );
  for (const x of rejected) assert.ok(x.reason.length > 0 && !x.reason.includes('|'), `reason for ${x.harness}: ${x.reason}`);
  const body = (comments.get(10) ?? []).map((c) => c.body).join('\n');
  assert.match(body, /^- antigravity \|/m);
  for (const h of ['cursor', 'claude-code']) assert.match(body, new RegExp(`^Rejected run: ${h} \\| field=harnessVersion \\| reason=\\S`, 'm'));
  assert.match(body, /^Rejected finding: claude-code \| field=harnessVersion \| reason=\S/m);
  assert.equal(body.includes(grok) || body.includes('(Claude Code)'), false, 'the rejected value stays out of the comment');
  assert.deepEqual(
    r.opened.map((i) => i.title),
    ['Harness evaluation: probe failed (antigravity)'],
  );

  // A run whose every entry is rejected still gets a status comment that names each rejection.
  const lone = fakeClient([I(10, STATUS_ISSUE_TITLE, 'Status')]);
  const onlyBad = { ...art, runs: [art.runs[1]], findings: [] };
  const r2 = runStatusIssues(lone.client, onlyBad, NOW, { runOverdue: false, runReview: false }) as WithRejected;
  assert.deepEqual([r2.statusIssueNumber, (r2.rejected ?? []).length], [10, 1]);
  assert.match((lone.comments.get(10) ?? []).map((c) => c.body).join('\n'), /^Rejected run: cursor \| field=harnessVersion/m);
});

test('REQ-HRN-242 REQ-HRN-241: a run that publishes some harnesses, or rejects every entry, keeps the writer earlier rows for the others, so no false overdue issue opens', () => {
  const { client, comments, issues } = fakeClient([I(10, STATUS_ISSUE_TITLE, 'Status')]);
  const art = (runs: unknown[], generatedAt: string) => ({ schemaVersion: 1 as const, writer: 'harness-scheduled', generatedAt, runs, findings: [] });
  const day1 = [R('cursor', 'auto', 0.5, 10), R('antigravity', 'gemini-4-carbon-low', null, 20), R('claude-code', 'haiku', 0.1, 30)];
  runStatusIssues(client, art(day1, '2026-12-13T05:17:00Z'), NOW, { runOverdue: false, runReview: false });
  const body = () => (comments.get(10) ?? []).map((c) => c.body).join('\n');
  const rows = (h: string) =>
    body()
      .split('\n')
      .filter((l) => l.startsWith(`- ${h} |`));

  // Every entry rejected: the earlier rows stay and the rejection is added.
  const bad = { ...R('cursor', 'auto', 0, 0), harnessVersion: 'grok 2.0.15 (x)', date: '2026-12-13T06:00:00Z' };
  runStatusIssues(client, art([bad], '2026-12-13T06:00:00Z'), NOW, { runOverdue: false, runReview: false });
  for (const h of ['cursor', 'antigravity', 'claude-code']) assert.equal(rows(h).length, 1, `${h} row kept after a rejected-only run:\n${body()}`);
  assert.match(body(), /^Rejected run: cursor \| field=harnessVersion/m);
  const overdue = checkOverdueHarnesses(client, NOW);
  assert.deepEqual(
    [overdue.opened.length, issues.filter((i) => i.title.startsWith('Harness evaluation overdue')).length],
    [0, 0],
    'no overdue issue after a rejected-only run',
  );

  // One harness published: its row is replaced, the others are kept, each once.
  const later = { ...R('antigravity', 'gemini-4-carbon-low', null, 40), date: '2026-12-13T07:00:00Z' };
  runStatusIssues(client, art([later], '2026-12-13T07:00:00Z'), NOW, { runOverdue: false, runReview: false });
  assert.deepEqual(
    ['cursor', 'antigravity', 'claude-code'].map((h) => rows(h).length),
    [1, 1, 1],
  );
  assert.match(rows('antigravity')[0], /date=2026-12-13T07:00:00Z/);
  assert.match(rows('cursor')[0], /date=2026-12-13T05:17:00Z/);
  assert.equal(body().includes('Rejected run'), false, 'a rejection is reported by the run that made it, then replaced');
});

test('REQ-HRN-241: each rejection line names its action, owner and due period, and an entry that is not an object is reported as field=entry', () => {
  const { client, comments } = fakeClient([I(10, STATUS_ISSUE_TITLE, 'Status')]);
  const art = {
    schemaVersion: 1,
    writer: 'harness-scheduled',
    generatedAt: '2026-12-13T05:17:00Z',
    runs: [{ ...R('cursor', 'auto', 0, 0), harnessVersion: 'grok 2.0.15 (x)' }, 'not-an-object'],
    findings: [42],
  };
  const r = runStatusIssues(client, art, NOW, { runOverdue: false, runReview: false }) as ReturnType<typeof runStatusIssues> & {
    rejected?: Array<{ kind: string; harness: string; field: string }>;
  };
  assert.deepEqual(
    (r.rejected ?? []).map((x) => [x.kind, x.harness, x.field]),
    [
      ['run', 'cursor', 'harnessVersion'],
      ['run', 'unknown', 'entry'],
      ['finding', 'unknown', 'entry'],
    ],
  );
  const lines = (comments.get(10) ?? [])
    .map((c) => c.body)
    .join('\n')
    .split('\n')
    .filter((l) => l.startsWith('Rejected '));
  assert.equal(lines.length, 3);
  for (const l of lines) assert.match(l, /\| action=\S.* \| owner=session commander \| due=7 days$/, l);
});

test('REQ-HRN-242: overdue check opens or comments when last run > 8 days old or absent and skips <= 8 days', () => {
  const body =
    '<!-- viewsesh-harness-status:writer=harness-status -->\n- claude-code | date=2026-12-05T10:00:00Z | commit=aaaa111 | version=2.1.340 | model=haiku\n- cursor | date=2026-12-04T09:00:00Z | commit=aaaa111 | version=1.2.3 | model=auto\n';
  const { client, comments } = fakeClient([I(10, STATUS_ISSUE_TITLE, 'Status')], { 10: [C(1, body)] });
  const first = checkOverdueHarnesses(client, NOW);
  assert.deepEqual(first.skipped, ['claude-code']);
  assert.deepEqual(
    first.opened.map((i) => i.title),
    ['Harness evaluation overdue: cursor', 'Harness evaluation overdue: antigravity'],
  );
  assert.match(first.opened[0].body, /Due date: 2026-12-14/);
  const second = checkOverdueHarnesses(client, NOW);
  assert.deepEqual([second.opened.length, second.commented.length, (comments.get(first.opened[0].number) ?? []).length], [0, 2, 1]);
});

test('REQ-HRN-243: writes status.json with per-harness last runs and open harness-eval, gate, and REQ-BLD-239 issues', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-status-'));
  try {
    const { client } = fakeClient(
      [
        I(10, STATUS_ISSUE_TITLE, 'Status'),
        I(11, 'Harness evaluation: probe failed (cursor)', 'Outcome: probe-failed\nOwner: session commander\nDue date: 2026-12-20'),
        I(12, 'Gate decision due: test-first', 'Owner: session commander\nDue date: 2026-12-19', ['harness']),
        I(13, 'Platform check failed on windows (REQ-BLD-239)', 'Owner: session commander\nDue date: 2026-12-18', ['platform-failure']),
        I(14, 'Unrelated UI polish', 'Other', ['ui']),
      ],
      {
        10: [
          C(
            1,
            '<!-- viewsesh-harness-status:writer=harness-status -->\n- claude-code | date=2026-12-13T05:17:00Z | commit=aaaa111 | version=2.1.340 | model=haiku\n',
          ),
          C(
            2,
            '<!-- viewsesh-harness-status:writer=harness-scheduled -->\n- cursor | date=2026-12-12T10:17:00Z | commit=bbbb222 | version=1.2.3 | model=auto\n- antigravity | date=2026-12-12T10:17:00Z | commit=bbbb222 | version=1.5.28 | model=gemini-4-carbon-low\n',
          ),
        ],
      },
    );
    const snap = syncStatusSnapshot(client, tmp, NOW);
    const statusPath = path.join(tmp, 'viewsesh', 'harness-eval', 'status.json');
    assert.ok(fs.existsSync(statusPath));
    assert.deepEqual(JSON.parse(fs.readFileSync(statusPath, 'utf8')), snap);
    assert.deepEqual(
      [snap.harnesses['claude-code'].commit, snap.harnesses.cursor.model, snap.harnesses.antigravity.harnessVersion],
      ['aaaa111', 'auto', '1.5.28'],
    );
    assert.deepEqual(
      snap.openIssues.map((i) => i.number),
      [11, 12, 13],
    );
    assert.equal(snap.openIssues[0].dueDate, '2026-12-20');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('offline status formatter: formatOfflineStatusReport reads status.json offline, marks OVERDUE, flags >8d harnesses, and prints recovery command', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-offline-'));
  const statusPath = path.join(tmp, 'status.json');
  const e = (harness: HarnessId, lastRunDate: string) => ({ harness, lastRunDate, commit: 'aaaa111', harnessVersion: '1.0', model: 'm', writer: 'w' });
  try {
    assert.match(formatOfflineStatusReport(statusPath, NOW), /no status recorded[\s\S]*npm run harness:status/i);
    const snap = {
      schemaVersion: 1,
      updatedAt: '2026-12-13T08:00:00Z',
      harnesses: {
        'claude-code': e('claude-code', '2026-12-12T05:00:00Z'),
        cursor: e('cursor', '2026-12-04T05:00:00Z'),
        antigravity: e('antigravity', '2026-12-12T10:00:00Z'),
      },
      openIssues: [
        { number: 21, title: 'Harness evaluation: probe failed (cursor)', outcome: 'probe-failed', owner: 'session commander', dueDate: '2026-12-10' },
        { number: 22, title: 'Gate decision due: test-first', outcome: 'gate-decision', owner: 'session commander', dueDate: '2026-12-20' },
      ],
    };
    fs.writeFileSync(statusPath, JSON.stringify(snap));
    const fresh = formatOfflineStatusReport(statusPath, NOW);
    assert.match(fresh, /#21.*probe-failed.*session commander.*2026-12-10.*OVERDUE/);
    assert.match(fresh, /#22.*gate-decision.*session commander.*2026-12-20/);
    assert.doesNotMatch(fresh, /#22[^\n]*OVERDUE/);
    assert.match(fresh, /cursor.*(?:overdue|stale|>8)/i);
    assert.match(fresh, /2h|age/i);
    assert.doesNotMatch(fresh, /npm run harness:status/);
    fs.writeFileSync(statusPath, JSON.stringify({ ...snap, updatedAt: '2026-12-11T08:00:00Z' }));
    assert.match(formatOfflineStatusReport(statusPath, NOW), /npm run harness:status/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('REQ-HRN-249: opens Harness review due after 28 days or --models-changed, skipping <28 days or when already open', () => {
  const recent = fakeClient([
    I(10, STATUS_ISSUE_TITLE, 'Status'),
    I(20, 'Harness review due: 2026-11-16', 'Review', [HARNESS_EVAL_LABEL], 'closed', '2026-11-16T10:00:00Z'),
  ]);
  assert.equal(ensureHarnessReviewIssue(recent.client, NOW).action, 'skipped');
  const due28 = fakeClient([
    I(10, STATUS_ISSUE_TITLE, 'Status'),
    I(11, 'Harness evaluation: probe failed (cursor)', 'Outcome: probe-failed\nOwner: session commander\nDue date: 2026-12-10'),
    I(20, 'Harness review due: 2026-11-15', 'Review', [HARNESS_EVAL_LABEL], 'closed', '2026-11-15T10:00:00Z'),
  ]);
  const opened = ensureHarnessReviewIssue(due28.client, NOW);
  assert.equal(opened.action, 'opened');
  const rev = due28.issues.find((i) => i.number === opened.issueNumber)!;
  assert.equal(rev.title, 'Harness review due: 2026-12-13');
  assert.match(rev.body, /#10[\s\S]*#11.*2026-12-10.*OVERDUE/);
  assert.equal(ensureHarnessReviewIssue(due28.client, NOW, { modelsChanged: true }).action, 'skipped');
  assert.equal(ensureHarnessReviewIssue(recent.client, NOW, { modelsChanged: true }).action, 'opened');
});

test('REQ-HRN-208: --release <tag> opens Harness review due or comments on open review issue naming the tag', () => {
  const { client, issues, comments } = fakeClient([I(10, STATUS_ISSUE_TITLE, 'Status')]);
  const r1 = ensureHarnessReviewIssue(client, NOW, { releaseTag: 'v0.1.0' });
  assert.equal(r1.action, 'opened');
  const rev = issues.find((i) => i.number === r1.issueNumber)!;
  assert.equal(rev.title, 'Harness review due: 2026-12-13');
  assert.match(rev.body, /v0\.1\.0/);
  const r2 = ensureHarnessReviewIssue(client, NOW, { releaseTag: 'v0.1.1' });
  assert.deepEqual([r2.action, r2.issueNumber, issues.filter((i) => i.title.startsWith('Harness review due:')).length], ['commented', r1.issueNumber, 1]);
  assert.match((comments.get(r1.issueNumber!) ?? [])[0].body, /v0\.1\.1/);
});

test('REQ-HRN-151 records pins.yml last successful run in status.json and flags >48h overdue or absent uniformly across harnesses', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-pins-status-'));
  const cleanEnv = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
  try {
    assert.equal(spawnSync('git', ['-C', tmp, '-c', 'core.autocrlf=false', 'init'], { env: cleanEnv }).status, 0);
    const gitDir = path.join(tmp, '.git');
    const statusPath = path.join(gitDir, 'viewsesh', 'harness-eval', 'status.json');

    const { client: freshClient } = fakeClient([I(10, STATUS_ISSUE_TITLE, 'Status')]);
    freshClient.getPinsWorkflowStatus = () => ({ lastSuccessAt: '2026-12-11T10:00:00Z', workflowState: 'active' });
    const freshSnap = syncStatusSnapshot(freshClient, gitDir, NOW);
    assert.deepEqual(freshSnap.pinsWorkflow, { lastSuccessAt: '2026-12-11T10:00:00Z', workflowState: 'active' });
    assert.doesNotMatch(formatOfflineStatusReport(statusPath, NOW), /pins\.yml.*overdue/i);

    const { client: staleClient } = fakeClient([I(10, STATUS_ISSUE_TITLE, 'Status')]);
    staleClient.getPinsWorkflowStatus = () => ({ lastSuccessAt: '2026-12-11T09:59:59Z', workflowState: 'disabled_inactivity' });
    const staleSnap = syncStatusSnapshot(staleClient, gitDir, NOW);
    assert.deepEqual(staleSnap.pinsWorkflow, { lastSuccessAt: '2026-12-11T09:59:59Z', workflowState: 'disabled_inactivity' });
    const overdueReport = formatOfflineStatusReport(statusPath, NOW);
    assert.match(overdueReport, /pins\.yml.*overdue/i);
    assert.match(overdueReport, /session commander/i);
    assert.match(overdueReport, /2026-12-20|7d/);
    assert.match(overdueReport, /gh workflow enable pins\.yml/);
    assert.match(overdueReport, /gh workflow run pins\.yml/);

    const { client: hookClient } = fakeClient([I(10, STATUS_ISSUE_TITLE, 'Status')]);
    hookClient.getPinsWorkflowStatus = () => ({ lastSuccessAt: '2026-01-01T00:00:00Z', workflowState: 'disabled_inactivity' });
    syncStatusSnapshot(hookClient, gitDir, NOW);
    for (const via of ['claude', 'cursor', 'agy'] as const) {
      const payload = JSON.stringify({ cwd: tmp, conversationId: `sess-${via}` });
      const res = runSessionContext(payload, {}, ['--via', via]);
      assert.equal(res.exitCode, 0);
      assert.match(res.stdout, /pins\.yml.*overdue/i);
      assert.match(res.stdout, /gh workflow enable pins\.yml/);
      assert.match(res.stdout, /gh workflow run pins\.yml/);
    }

    const { client: absentClient } = fakeClient([I(10, STATUS_ISSUE_TITLE, 'Status')]);
    absentClient.getPinsWorkflowStatus = () => ({ lastSuccessAt: null, workflowState: null });
    syncStatusSnapshot(absentClient, gitDir, NOW);
    const absentReport = formatOfflineStatusReport(statusPath, NOW);
    assert.match(absentReport, /pins\.yml.*overdue/i);
    assert.match(absentReport, /gh workflow enable pins\.yml/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('REQ-ISS-015 createGhClient uses cursor pagination with REQ-HRN-071 truncation reporting and creates issues with -f type=Task and typed -F milestone from REF-0041-05', async () => {
  const repoRoot = path.resolve(import.meta.dirname, '..', '..', '..');
  const statusSrc = fs.readFileSync(path.join(repoRoot, 'tools', 'harness-eval', 'src', 'status.ts'), 'utf8');
  assert.equal(statusSrc.includes("'--limit', '200'"), false, 'status.ts must remove hardcoded --limit 200');

  type GhExec = (args: readonly string[], cwd: string) => { status: number | null; stdout: string; stderr: string; error?: Error };
  type StatusExt = {
    loadActiveOperationalMilestone?: (root: string) => string;
    createGhClient: (cwd: string, opts?: { execGh?: GhExec; stderr?: (s: string) => void; maxPages?: number }) => IssuesClient;
  };

  const mod = (await import('../src/status.ts')) as unknown as StatusExt;
  const loadMilestone = mod.loadActiveOperationalMilestone;
  assert.equal(typeof loadMilestone, 'function', 'status.ts must export loadActiveOperationalMilestone');
  assert.equal((loadMilestone as (root: string) => string)(repoRoot), 'v0.0');

  // Verify custom REF-0041-05 milestone resolution in an isolated fixture root.
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-status-ref-'));
  try {
    const refRel = path.join('docs', 'engineering', 'rfcs', '0041-github-issue-governance-reference.md');
    const customRef = fs
      .readFileSync(path.join(repoRoot, refRel), 'utf8')
      .replace('"activeOperationalMilestone": "v0.0"', '"activeOperationalMilestone": "v0.1"');
    fs.mkdirSync(path.join(tmpRoot, 'docs', 'engineering', 'rfcs'), { recursive: true });
    fs.writeFileSync(path.join(tmpRoot, refRel), customRef, 'utf8');
    assert.equal((loadMilestone as (root: string) => string)(tmpRoot), 'v0.1');

    // 1) Multi-page cursor pagination across 2 pages (zero --limit 200, zero PRs) + REST milestone lookup + typed -F milestone=<num> and raw -f type=Task.
    const calls: Array<readonly string[]> = [];
    let errText = '';
    const client = mod.createGhClient(tmpRoot, {
      stderr: (s) => {
        errText += s;
      },
      execGh: (args) => {
        calls.push(args);
        if (args[0] === 'api' && args[1] === 'graphql') {
          const cursorArg = args.find((a) => a.startsWith('endCursor='));
          if (cursorArg === undefined) {
            return {
              status: 0,
              stdout: JSON.stringify({
                data: {
                  repository: {
                    issues: {
                      totalCount: 2,
                      pageInfo: { hasNextPage: true, endCursor: 'CUR_P2' },
                      nodes: [
                        {
                          number: 147,
                          title: STATUS_ISSUE_TITLE,
                          body: 'Automated status (REQ-HRN-241).',
                          state: 'OPEN',
                          labels: { pageInfo: { hasNextPage: false }, nodes: [{ name: HARNESS_EVAL_LABEL }] },
                          createdAt: '2026-12-01T00:00:00Z',
                        },
                      ],
                    },
                  },
                },
              }),
              stderr: '',
            };
          }
          assert.equal(cursorArg, 'endCursor=CUR_P2');
          return {
            status: 0,
            stdout: JSON.stringify({
              data: {
                repository: {
                  issues: {
                    totalCount: 2,
                    pageInfo: { hasNextPage: false, endCursor: null },
                    nodes: [
                      {
                        number: 250,
                        title: 'Harness evaluation: probe failed (cursor)',
                        body: 'Outcome: probe-failed\nEvidence: x\nAction: y\nOwner: session commander\nDue date: 2026-12-20\n',
                        state: 'OPEN',
                        labels: { pageInfo: { hasNextPage: false }, nodes: [{ name: HARNESS_EVAL_LABEL }] },
                        createdAt: '2026-12-13T00:00:00Z',
                      },
                    ],
                  },
                },
              },
            }),
            stderr: '',
          };
        }
        if (args[0] === 'api' && args[1].startsWith('repos/{owner}/{repo}/milestones')) {
          return {
            status: 0,
            stdout: JSON.stringify([
              [
                { number: 3, title: 'v0.0' },
                { number: 7, title: 'v0.1' },
              ],
            ]),
            stderr: '',
          };
        }
        if (args[0] === 'api' && args[1] === 'repos/{owner}/{repo}/issues' && args.includes('POST')) {
          return {
            status: 0,
            stdout: JSON.stringify({ number: 512, created_at: '2026-12-29T00:00:00Z' }),
            stderr: '',
          };
        }
        throw new Error(`unexpected gh args: ${args.join(' ')}`);
      },
    });

    const listed = client.listIssues('open');
    assert.deepEqual(
      listed.map((i) => i.number),
      [147, 250],
    );
    assert.equal(errText, '');
    assert.equal(
      calls.some((c) => c.includes('--limit')),
      false,
      'must not use --limit 200',
    );

    const created = client.createIssue(
      'Harness evaluation: probe failed (antigravity)',
      'Outcome: probe-failed\nEvidence: harness=antigravity\nAction: fix-forward\nOwner: session commander\nDue date: 2027-01-05\n',
      [HARNESS_EVAL_LABEL],
    );
    assert.equal(created.number, 512);
    const postCall = calls.find((c) => c[1] === 'repos/{owner}/{repo}/issues' && c.includes('POST'));
    assert.ok(postCall !== undefined, `expected POST repos/{owner}/{repo}/issues; got ${JSON.stringify(calls)}`);
    const hasFlagPair = (arr: readonly string[], flag: string, val: string): boolean => arr.some((a, idx) => a === flag && arr[idx + 1] === val);
    assert.equal(hasFlagPair(postCall, '-f', 'type=Task'), true, `expected raw -f type=Task; got ${JSON.stringify(postCall)}`);
    assert.equal(hasFlagPair(postCall, '-F', 'milestone=7'), true, `expected typed integer -F milestone=7; got ${JSON.stringify(postCall)}`);
    assert.equal(hasFlagPair(postCall, '-f', `labels[]=${HARNESS_EVAL_LABEL}`), true, `expected harness-eval label; got ${JSON.stringify(postCall)}`);

    // 2) REQ-HRN-071 truncation warning when hasNextPage remains true at maxPages cap.
    let truncErr = '';
    const truncClient = mod.createGhClient(tmpRoot, {
      maxPages: 2,
      stderr: (s) => {
        truncErr += s;
      },
      execGh: (args) => {
        if (args[0] === 'api' && args[1] === 'graphql') {
          return {
            status: 0,
            stdout: JSON.stringify({
              data: {
                repository: {
                  issues: {
                    totalCount: 250,
                    pageInfo: { hasNextPage: true, endCursor: 'NEXT' },
                    nodes: [
                      {
                        number: 1,
                        title: STATUS_ISSUE_TITLE,
                        body: 'Automated status (REQ-HRN-241).',
                        state: 'OPEN',
                        labels: { pageInfo: { hasNextPage: false }, nodes: [{ name: HARNESS_EVAL_LABEL }] },
                        createdAt: '2026-12-01T00:00:00Z',
                      },
                    ],
                  },
                },
              },
            }),
            stderr: '',
          };
        }
        throw new Error(`unexpected args: ${args.join(' ')}`);
      },
    });
    const partial = truncClient.listIssues('open');
    assert.equal(partial.length, 2);
    assert.match(truncErr, /REQ-HRN-071/);
    assert.match(truncErr, /2\/250/);

    // 3) Cross-validate status.ts emitted alerts (outcome, overdue, review, singleton) against issue-lint Profile 5.
    const { lintIssue } = await import('../../repo-check/src/issue-lint.ts');
    const fc = fakeClient();
    runStatusIssues(
      fc.client,
      {
        schemaVersion: 1,
        writer: 'harness-status',
        generatedAt: '2026-12-13T10:00:00Z',
        runs: [R('claude-code', 'haiku', 0.1, 1000)],
        findings: [F('probe-failed', 'antigravity', 'gemini-4-carbon-low')],
      },
      NOW,
      { runOverdue: true, runReview: true },
    );
    assert.ok(fc.issues.length >= 3, 'expected singleton status, outcome, overdue, and review issues');
    for (const iss of fc.issues) {
      const lr = lintIssue({
        mode: 'actions',
        root: repoRoot,
        authorLogin: 'github-actions[bot]',
        authorAssociation: 'NONE',
        type: 'Task',
        milestone: 'v0.0',
        labels: iss.labels,
        title: iss.title,
        body: iss.body,
        issueNumber: 900 + iss.number,
        action: 'opened',
      });
      assert.equal(lr.profile, 5, `${iss.title}: expected Profile 5, got ${lr.profile} (${JSON.stringify(lr.findings)})`);
      assert.equal(lr.status, 'pass', `${iss.title}: expected pass, got ${JSON.stringify(lr.findings)}`);
    }
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true, maxRetries: 5 });
  }
});

test('REQ-ISS-015: createGhClient default gh wiring executes cross-platform fake gh with compact GraphQL, --paginate --slurp milestones/comments, and -f type=Task -F milestone', async (t) => {
  const repoRoot = path.resolve(import.meta.dirname, '..', '..', '..');
  const mod = (await import('../src/status.ts')) as { createGhClient: (cwd: string) => IssuesClient };

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-status-default-gh-'));
  t.after(() => fs.rmSync(tmpRoot, { recursive: true, force: true, maxRetries: 5 }));

  const refRel = path.join('docs', 'engineering', 'rfcs', '0041-github-issue-governance-reference.md');
  const customRef = fs
    .readFileSync(path.join(repoRoot, refRel), 'utf8')
    .replace('"activeOperationalMilestone": "v0.0"', '"activeOperationalMilestone": "v0.1"');
  fs.mkdirSync(path.join(tmpRoot, 'docs', 'engineering', 'rfcs'), { recursive: true });
  fs.writeFileSync(path.join(tmpRoot, refRel), customRef, 'utf8');

  const stubBin = path.join(tmpRoot, 'bin');
  fs.mkdirSync(stubBin, { recursive: true });
  const stubJs = path.join(stubBin, 'fake-gh.mjs');
  const logFile = path.join(tmpRoot, 'gh-calls.jsonl');

  // P11-scrubbed response shapes recorded from `gh 2.108.0`:
  // - `gh api graphql -F owner={owner} -F name={repo} -F first=2 -f query=...`
  // - `gh api --paginate --slurp "repos/nobul-tech/viewsesh/milestones?state=open&per_page=1"` -> `[[{number,title,state,due_on}], ...]`
  // - `gh api --paginate --slurp "repos/nobul-tech/viewsesh/issues/425/comments?per_page=1"` -> `[[{id,body,user:{login},updated_at}], ...]`
  // - `gh api repos/{owner}/{repo}/issues -X POST -f title=... -f body=... -f type=Task -F milestone=7 -f labels[]=harness-eval`
  const page1 = {
    data: {
      repository: {
        issues: {
          totalCount: 2,
          pageInfo: { hasNextPage: true, endCursor: 'ST_P2' },
          nodes: [
            {
              number: 147,
              title: STATUS_ISSUE_TITLE,
              body: 'Automated status (REQ-HRN-241).',
              state: 'OPEN',
              createdAt: '2026-12-01T00:00:00Z',
              labels: { pageInfo: { hasNextPage: false }, nodes: [{ name: HARNESS_EVAL_LABEL }] },
            },
          ],
        },
      },
    },
  };
  const page2 = {
    data: {
      repository: {
        issues: {
          totalCount: 2,
          pageInfo: { hasNextPage: false, endCursor: null },
          nodes: [
            {
              number: 251,
              title: 'Harness evaluation: probe failed (cursor)',
              body: 'Outcome: probe-failed\nEvidence: x\nAction: y\nOwner: session commander\nDue date: 2026-12-20\n',
              state: 'OPEN',
              createdAt: '2026-12-13T00:00:00Z',
              labels: { pageInfo: { hasNextPage: false }, nodes: [{ name: HARNESS_EVAL_LABEL }] },
            },
          ],
        },
      },
    },
  };
  const milestonesReply = [[{ number: 1, title: 'v0.0', state: 'open', due_on: null }], [{ number: 7, title: 'v0.1', state: 'open', due_on: null }]];
  const commentsReply = [
    [{ id: 11, body: '<!-- viewsesh-harness-status:writer=ci -->\nUpdated: 2026-12-13T00:00:00Z\n', updated_at: '2026-12-13T00:00:00Z' }],
    [{ id: 12, body: '<!-- viewsesh-harness-status:writer=mac -->\nUpdated: 2026-12-13T01:00:00Z\n', updated_at: '2026-12-13T01:00:00Z' }],
  ];

  const fixturesFile = path.join(tmpRoot, 'fixtures.json');
  fs.writeFileSync(fixturesFile, JSON.stringify({ page1, page2, milestonesReply, commentsReply }), 'utf8');

  fs.writeFileSync(
    stubJs,
    [
      "import fs from 'node:fs';",
      'const args = process.argv.slice(2);',
      'fs.appendFileSync(process.env.FAKE_GH_LOG, JSON.stringify(args) + "\\n", "utf8");',
      'const fx = JSON.parse(fs.readFileSync(process.env.FAKE_GH_FIXTURES, "utf8"));',
      'if (args[0] === "api" && args[1] === "graphql") {',
      '  const hasP2 = args.some((a) => a === "endCursor=ST_P2");',
      '  process.stdout.write(JSON.stringify(hasP2 ? fx.page2 : fx.page1));',
      '} else if (args[0] === "api" && (args[1] ?? "").startsWith("repos/{owner}/{repo}/milestones")) {',
      '  process.stdout.write(JSON.stringify(fx.milestonesReply));',
      '} else if (args[0] === "api" && (args[1] ?? "").includes("/comments")) {',
      '  process.stdout.write(JSON.stringify(fx.commentsReply));',
      '} else if (args[0] === "api" && args[1] === "repos/{owner}/{repo}/issues" && args.includes("POST")) {',
      '  process.stdout.write(JSON.stringify({ number: 520, created_at: "2026-12-29T00:00:00Z" }));',
      '} else {',
      '  process.stderr.write("unexpected fake-gh args: " + JSON.stringify(args));',
      '  process.exit(1);',
      '}',
    ].join('\n'),
    'utf8',
  );
  fs.writeFileSync(path.join(stubBin, 'gh'), `#!/bin/sh\nexec "${process.execPath}" "${stubJs}" "$@"\n`, { mode: 0o755 });
  fs.writeFileSync(path.join(stubBin, 'gh.cmd'), `@echo off\r\n"${process.execPath}" "${stubJs}" %*\r\n`, 'utf8');

  const prevPath = process.env.PATH;
  const prevWinPath = process.env.Path;
  const prevLog = process.env.FAKE_GH_LOG;
  const prevFx = process.env.FAKE_GH_FIXTURES;
  const newPath = `${stubBin}${path.delimiter}${prevPath ?? ''}`;
  process.env.PATH = newPath;
  if (process.platform === 'win32') process.env.Path = newPath;
  process.env.FAKE_GH_LOG = logFile;
  process.env.FAKE_GH_FIXTURES = fixturesFile;

  try {
    // Exercise default spawnSync('gh', ...) wiring (NO execGh override).
    const client = mod.createGhClient(tmpRoot);
    const issues = client.listIssues('open');
    assert.deepEqual(
      issues.map((i) => i.number),
      [147, 251],
    );
    const comments = client.listComments(147);
    assert.deepEqual(
      comments.map((c) => c.id),
      [11, 12],
    );
    const created = client.createIssue(STATUS_ISSUE_TITLE, 'Automated status (REQ-HRN-241).', [HARNESS_EVAL_LABEL]);
    assert.equal(created.number, 520);
  } finally {
    if (prevPath === undefined) delete process.env.PATH;
    else process.env.PATH = prevPath;
    if (process.platform === 'win32') {
      if (prevWinPath === undefined) delete process.env.Path;
      else process.env.Path = prevWinPath;
    }
    if (prevLog === undefined) delete process.env.FAKE_GH_LOG;
    else process.env.FAKE_GH_LOG = prevLog;
    if (prevFx === undefined) delete process.env.FAKE_GH_FIXTURES;
    else process.env.FAKE_GH_FIXTURES = prevFx;
  }

  const recorded = fs
    .readFileSync(logFile, 'utf8')
    .trim()
    .split('\n')
    .map((l) => JSON.parse(l) as string[]);
  assert.equal(recorded.length, 5, `expected 2 graphql + 1 comments + 1 milestones + 1 issue POST calls; got ${JSON.stringify(recorded)}`);

  const hasPair = (arr: readonly string[], flag: string, val: string): boolean => arr.some((a, i) => a === flag && arr[i + 1] === val);
  for (const gqlCall of [recorded[0], recorded[1]]) {
    assert.equal(gqlCall[0], 'api');
    assert.equal(gqlCall[1], 'graphql');
    assert.equal(hasPair(gqlCall, '-F', 'owner={owner}'), true);
    assert.equal(hasPair(gqlCall, '-F', 'name={repo}'), true);
    assert.equal(hasPair(gqlCall, '-F', 'first=100'), true);
    const qArg = gqlCall.find((a) => a.startsWith('query=')) ?? '';
    assert.ok(qArg.includes('repository(owner: $owner, name: $name)'));
    assert.equal(qArg.includes('\n'), false, 'status.ts GraphQL query must be compact single-line for cross-platform safety');
  }
  assert.equal(hasPair(recorded[1], '-f', 'endCursor=ST_P2'), true);

  assert.deepEqual(recorded[2], ['api', 'repos/{owner}/{repo}/issues/147/comments', '--paginate', '--slurp']);
  assert.deepEqual(recorded[3], ['api', 'repos/{owner}/{repo}/milestones?state=open&per_page=100', '--paginate', '--slurp']);
  assert.equal(recorded[4][0], 'api');
  assert.equal(recorded[4][1], 'repos/{owner}/{repo}/issues');
  assert.equal(hasPair(recorded[4], '-X', 'POST'), true);
  assert.equal(hasPair(recorded[4], '-f', 'type=Task'), true);
  assert.equal(hasPair(recorded[4], '-F', 'milestone=7'), true);
  assert.equal(hasPair(recorded[4], '-f', `labels[]=${HARNESS_EVAL_LABEL}`), true);
});

test('REQ-ISS-015: createGhClient listIssues emits REQ-HRN-071 truncation stderr notice when GraphQL hasNextPage is true with null or empty endCursor', async (t) => {
  const mod = (await import('../src/status.ts')) as {
    createGhClient: (
      cwd: string,
      opts?: {
        maxPages?: number;
        stderr?: (s: string) => void;
        execGh?: (args: readonly string[]) => { status: number | null; stdout: string; stderr: string; error?: Error };
      },
    ) => IssuesClient;
  };
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-status-null-cursor-'));
  t.after(() => fs.rmSync(tmpRoot, { recursive: true, force: true, maxRetries: 5 }));

  const sampleNode = {
    number: 147,
    title: STATUS_ISSUE_TITLE,
    body: 'Automated status (REQ-HRN-241).',
    state: 'OPEN',
    labels: { pageInfo: { hasNextPage: false }, nodes: [{ name: HARNESS_EVAL_LABEL }] },
    createdAt: '2026-12-01T00:00:00Z',
  };

  for (const [label, endCursor] of [
    ['null endCursor', null],
    ['empty endCursor', ''],
  ] as const) {
    let errText = '';
    let gqlCalls = 0;
    const client = mod.createGhClient(tmpRoot, {
      stderr: (s) => {
        errText += s;
      },
      execGh: () => {
        gqlCalls += 1;
        return {
          status: 0,
          stdout: JSON.stringify({
            data: {
              repository: {
                issues: {
                  totalCount: 150,
                  pageInfo: { hasNextPage: true, endCursor },
                  nodes: [sampleNode],
                },
              },
            },
          }),
          stderr: '',
        };
      },
    });
    const issues = client.listIssues('open');
    assert.equal(gqlCalls, 1, `${label}: must stop after page with missing cursor`);
    assert.equal(issues.length, 1, `${label}: must still return loaded issues`);
    assert.match(errText, /REQ-HRN-071/, `${label}: must emit REQ-HRN-071 truncation notice; got "${errText}"`);
    assert.match(errText, /1\/150|endCursor|cursor|truncat/i, `${label}: notice must explain truncation or missing cursor`);
    assert.match(errText, /Owner:\s*session commander/i, `${label}: notice must name session commander`);
    assert.match(errText, /Fix:/i, `${label}: notice must include Fix guidance`);
    assert.match(errText, /npm run harness:status/, `${label}: notice must include retest command`);
  }

  // Paired positive control: hasNextPage: false with null/empty endCursor emits zero stderr notices.
  for (const endCursor of [null, ''] as const) {
    let cleanErr = '';
    const cleanClient = mod.createGhClient(tmpRoot, {
      stderr: (s) => {
        cleanErr += s;
      },
      execGh: () => ({
        status: 0,
        stdout: JSON.stringify({
          data: {
            repository: {
              issues: {
                totalCount: 1,
                pageInfo: { hasNextPage: false, endCursor },
                nodes: [sampleNode],
              },
            },
          },
        }),
        stderr: '',
      }),
    });
    const issues = cleanClient.listIssues('open');
    assert.equal(issues.length, 1);
    assert.equal(cleanErr, '', `hasNextPage=false (endCursor=${JSON.stringify(endCursor)}) must emit empty stderr`);
  }
});

test('REQ-ISS-015: harness:status GraphQL listIssues reports truncated labels, missing conn, non-array nodes, malformed labels.nodes, and hasNextPage=false totalCount shortfalls', async (t) => {
  const mod = (await import('../src/status.ts')) as {
    createGhClient: (
      cwd: string,
      opts?: {
        maxPages?: number;
        stderr?: (s: string) => void;
        execGh?: (args: readonly string[]) => { status: number | null; stdout: string; stderr: string; error?: Error };
      },
    ) => IssuesClient;
  };
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-status-gql-shapes-'));
  t.after(() => fs.rmSync(tmpRoot, { recursive: true, force: true, maxRetries: 5 }));

  const nodesMarker = 'UNTRUSTED_STATUS_NODES_921';
  const nodesSecret = [nodesMarker, '_', 'gh', 'p_', '0123456789abcdef01234567'].join('');
  const labelMarker = 'UNTRUSTED_STATUS_LABEL_922';
  const labelSecret = [labelMarker, '_', 'gh', 'p_', '11223344556677889900abcd'].join('');
  const labelNodesMarker = 'UNTRUSTED_STATUS_LABEL_NODES_923';
  const labelNodesSecret = [labelNodesMarker, '_', 'gh', 'p_', '22334455667788990011bcde'].join('');

  const runList = (payload: unknown) => {
    let errText = '';
    const client = mod.createGhClient(tmpRoot, {
      stderr: (s) => {
        errText += s;
      },
      execGh: () => ({ status: 0, stdout: JSON.stringify(payload), stderr: '' }),
    });
    const issues = client.listIssues('open');
    return { issues, errText };
  };

  // Case 1 (paired positive & negative for status.ts truncated labels): labels.pageInfo.hasNextPage: true on #77 vs false control.
  const truncLabels = runList({
    data: {
      repository: {
        issues: {
          totalCount: 1,
          pageInfo: { hasNextPage: false, endCursor: null },
          nodes: [
            {
              number: 77,
              title: STATUS_ISSUE_TITLE,
              body: 'Automated status (REQ-HRN-241).',
              state: 'OPEN',
              labels: { pageInfo: { hasNextPage: true }, nodes: [{ name: HARNESS_EVAL_LABEL }] },
              createdAt: '2026-12-01T00:00:00Z',
            },
          ],
        },
      },
    },
  });
  assert.equal(truncLabels.issues.length, 1);
  assert.match(truncLabels.errText, /REQ-HRN-071/);
  assert.match(truncLabels.errText, /truncated labels on issue #77/);
  assert.match(truncLabels.errText, /Owner:\s*session commander/i);
  assert.match(truncLabels.errText, /npm run harness:status/);

  const labelsNotTrunc = runList({
    data: {
      repository: {
        issues: {
          totalCount: 1,
          pageInfo: { hasNextPage: false, endCursor: null },
          nodes: [
            {
              number: 77,
              title: STATUS_ISSUE_TITLE,
              body: 'Automated status (REQ-HRN-241).',
              state: 'OPEN',
              labels: { pageInfo: { hasNextPage: false }, nodes: [{ name: HARNESS_EVAL_LABEL }] },
              createdAt: '2026-12-01T00:00:00Z',
            },
          ],
        },
      },
    },
  });
  assert.equal(labelsNotTrunc.issues.length, 1);
  assert.equal(labelsNotTrunc.errText, '', 'labels.pageInfo.hasNextPage=false control must emit empty stderr');

  // Case 2: missing repository.issues (data: { repository: {} } and data: {}).
  for (const [label, payload] of [
    ['missing repository.issues', { data: { repository: {} } }],
    ['missing repository object', { data: {} }],
  ] as const) {
    const res = runList(payload);
    assert.equal(res.issues.length, 0);
    assert.match(res.errText, /REQ-HRN-071/, `${label}: must emit REQ-HRN-071 notice; got "${res.errText}"`);
    assert.match(res.errText, /repository\.issues/, `${label}: must name repository.issues; got "${res.errText}"`);
    assert.match(res.errText, /missing|non-array|non-object|malformed/i, `${label}: must state rejection reason; got "${res.errText}"`);
    assert.match(res.errText, /Owner:\s*session commander/i, `${label}: must name Owner: session commander`);
    assert.match(res.errText, /npm run harness:status/, `${label}: must include npm run harness:status retest`);
  }

  // Case 3: non-array repository.issues.nodes (null and plantedSecret).
  for (const [label, badNodes] of [
    ['null nodes', null],
    ['string nodes', nodesSecret],
  ] as const) {
    const res = runList({
      data: {
        repository: {
          issues: {
            totalCount: 0,
            pageInfo: { hasNextPage: false, endCursor: null },
            nodes: badNodes,
          },
        },
      },
    });
    assert.equal(res.issues.length, 0);
    assert.match(res.errText, /REQ-HRN-071/, `${label}: must emit REQ-HRN-071 notice; got "${res.errText}"`);
    assert.match(res.errText, /\bnodes\b/, `${label}: must name nodes; got "${res.errText}"`);
    assert.match(res.errText, /missing|non-array|non-object|malformed/i, `${label}: must state rejection reason; got "${res.errText}"`);
    assert.match(res.errText, /Owner:\s*session commander/i, `${label}: must name Owner: session commander`);
    assert.match(res.errText, /npm run harness:status/, `${label}: must include npm run harness:status retest`);
    assert.equal(res.errText.includes(nodesMarker), false, `${label}: zero-echo violated (marker)`);
    assert.equal(res.errText.includes(nodesSecret), false, `${label}: zero-echo violated (secret)`);
  }

  // Case 4: malformed n.labels (non-object) AND non-array n.labels.nodes verified individually.
  for (const [label, issueNum, badLabels, marker, secret] of [
    ['non-object labels', 78, labelSecret, labelMarker, labelSecret],
    ['non-array labels.nodes', 79, { pageInfo: { hasNextPage: false }, nodes: labelNodesSecret }, labelNodesMarker, labelNodesSecret],
  ] as const) {
    const res = runList({
      data: {
        repository: {
          issues: {
            totalCount: 1,
            pageInfo: { hasNextPage: false, endCursor: null },
            nodes: [
              {
                number: issueNum,
                title: STATUS_ISSUE_TITLE,
                body: 'Automated status (REQ-HRN-241).',
                state: 'OPEN',
                labels: badLabels,
                createdAt: '2026-12-01T00:00:00Z',
              },
            ],
          },
        },
      },
    });
    assert.equal(res.issues.length, 1);
    assert.match(res.errText, /REQ-HRN-071/, `${label}: must emit REQ-HRN-071 notice; got "${res.errText}"`);
    assert.match(res.errText, /\blabels\b/i, `${label}: must name labels; got "${res.errText}"`);
    assert.match(res.errText, /missing|non-array|non-object|malformed/i, `${label}: must state rejection reason; got "${res.errText}"`);
    assert.match(res.errText, new RegExp(`#${issueNum}\\b`), `${label}: must name #${issueNum}; got "${res.errText}"`);
    assert.match(res.errText, /Owner:\s*session commander/i, `${label}: must name Owner: session commander`);
    assert.match(res.errText, /npm run harness:status/, `${label}: must include npm run harness:status retest`);
    assert.equal(res.errText.includes(marker), false, `${label}: zero-echo violated (marker)`);
    assert.equal(res.errText.includes(secret), false, `${label}: zero-echo violated (secret)`);
  }

  // Case 5: hasNextPage: false with totalCount: 5 and only 1 node loaded -> REQ-HRN-071 shortfall notice.
  const shortfall = runList({
    data: {
      repository: {
        issues: {
          totalCount: 5,
          pageInfo: { hasNextPage: false, endCursor: null },
          nodes: [
            {
              number: 80,
              title: STATUS_ISSUE_TITLE,
              body: 'Automated status (REQ-HRN-241).',
              state: 'OPEN',
              labels: { pageInfo: { hasNextPage: false }, nodes: [{ name: HARNESS_EVAL_LABEL }] },
              createdAt: '2026-12-01T00:00:00Z',
            },
          ],
        },
      },
    },
  });
  assert.equal(shortfall.issues.length, 1);
  assert.match(shortfall.errText, /REQ-HRN-071/);
  assert.match(shortfall.errText, /\b1\/5\b/);
  assert.match(shortfall.errText, /hasNextPage=false/);
  assert.match(shortfall.errText, /Owner:\s*session commander/i);
  assert.match(shortfall.errText, /npm run harness:status/);

  // Paired positive clean control: totalCount: 1, hasNextPage: false, valid nodes + valid labels.nodes -> empty stderr.
  const clean = runList({
    data: {
      repository: {
        issues: {
          totalCount: 1,
          pageInfo: { hasNextPage: false, endCursor: null },
          nodes: [
            {
              number: 81,
              title: STATUS_ISSUE_TITLE,
              body: 'Automated status (REQ-HRN-241).',
              state: 'OPEN',
              labels: { pageInfo: { hasNextPage: false }, nodes: [{ name: HARNESS_EVAL_LABEL }] },
              createdAt: '2026-12-01T00:00:00Z',
            },
          ],
        },
      },
    },
  });
  assert.equal(clean.issues.length, 1);
  assert.equal(clean.errText, '', `clean GraphQL response must emit empty stderr; got "${clean.errText}"`);
});

test('REQ-ISS-015: harness:status GraphQL listIssues reports malformed or empty elements dropped from labels.nodes with zero raw echo', async (t) => {
  const mod = (await import('../src/status.ts')) as {
    createGhClient: (
      cwd: string,
      opts?: {
        maxPages?: number;
        stderr?: (s: string) => void;
        execGh?: (args: readonly string[]) => { status: number | null; stdout: string; stderr: string; error?: Error };
      },
    ) => IssuesClient;
  };
  const { scanP11 } = (await import('../../repo-check/src/p11.ts')) as {
    scanP11: (text: string) => Array<{ kind: string; message: string }>;
  };
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-status-label-nodes-'));
  t.after(() => fs.rmSync(tmpRoot, { recursive: true, force: true, maxRetries: 5 }));

  const labelElemMarker = 'UNTRUSTED_LABEL_ELEM_941';
  const plantedSecret = [labelElemMarker, '_', 'gh', 'p_', '3344556677889900aabbccdd'].join('');

  const runList = (payload: unknown) => {
    let errText = '';
    const client = mod.createGhClient(tmpRoot, {
      stderr: (s) => {
        errText += s;
      },
      execGh: () => ({ status: 0, stdout: JSON.stringify(payload), stderr: '' }),
    });
    const issues = client.listIssues('open');
    return { issues, errText };
  };

  // Negative case: 6 elements in labels.nodes (1 valid 'harness-eval' + 5 malformed/empty entries: null, '', '   ', { bad: plantedSecret }, 42).
  const bad = runList({
    data: {
      repository: {
        issues: {
          totalCount: 1,
          pageInfo: { hasNextPage: false, endCursor: null },
          nodes: [
            {
              number: 88,
              title: STATUS_ISSUE_TITLE,
              body: 'Automated status (REQ-HRN-241).',
              state: 'OPEN',
              labels: {
                pageInfo: { hasNextPage: false },
                nodes: [{ name: HARNESS_EVAL_LABEL }, null, { name: '' }, { name: '   ' }, { bad: plantedSecret }, 42],
              },
              createdAt: '2026-12-01T00:00:00Z',
            },
          ],
        },
      },
    },
  });

  assert.equal(bad.issues.length, 1, 'issue #88 must still be returned');
  assert.deepEqual(bad.issues[0]?.labels, [HARNESS_EVAL_LABEL], 'only valid non-blank label names may be retained');
  const noticeLines = bad.errText
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l !== '');
  assert.equal(noticeLines.length, 1, `expected a single dedicated REQ-HRN-071 stderr notice; got ${JSON.stringify(noticeLines)}`);
  const notice = noticeLines[0];
  assert.match(notice, /REQ-HRN-071/, `notice must cite REQ-HRN-071; got "${notice}"`);
  assert.match(notice, /#88\b/, `notice must name issue #88; got "${notice}"`);
  assert.match(notice, /\b5\b/, `notice must report dropped count 5; got "${notice}"`);
  assert.match(notice, /\blabels\b/i, `notice must name labels; got "${notice}"`);
  assert.match(notice, /\b(?:malformed|empty|dropped|skipped)\b/i, `notice must state malformed/empty/dropped/skipped reason; got "${notice}"`);
  assert.match(notice, /Owner:\s*session commander/i, `notice must name Owner: session commander; got "${notice}"`);
  assert.match(notice, /Fix:/i, `notice must include Fix guidance; got "${notice}"`);
  assert.match(notice, /npm run harness:status/, `notice must include npm run harness:status retest; got "${notice}"`);
  assert.equal(notice.includes(labelElemMarker), false, 'zero-echo violated for label element marker');
  assert.equal(notice.includes(plantedSecret), false, 'zero-echo violated for planted secret');
  assert.deepEqual(scanP11(notice), [], `notice must be P11-clean; got "${notice}"`);

  // Paired positive clean control: issue #89 with valid labels.nodes retains ['harness-eval'] and emits empty stderr.
  const clean = runList({
    data: {
      repository: {
        issues: {
          totalCount: 1,
          pageInfo: { hasNextPage: false, endCursor: null },
          nodes: [
            {
              number: 89,
              title: STATUS_ISSUE_TITLE,
              body: 'Automated status (REQ-HRN-241).',
              state: 'OPEN',
              labels: {
                pageInfo: { hasNextPage: false },
                nodes: [{ name: HARNESS_EVAL_LABEL }],
              },
              createdAt: '2026-12-01T00:00:00Z',
            },
          ],
        },
      },
    },
  });
  assert.equal(clean.issues.length, 1);
  assert.deepEqual(clean.issues[0]?.labels, [HARNESS_EVAL_LABEL]);
  assert.equal(clean.errText, '', `clean labels.nodes control must emit empty stderr; got "${clean.errText}"`);
});
