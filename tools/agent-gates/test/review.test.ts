// Unit and integration tests for @viewsesh/agent-gates (RFC-0005 REQ-HRN-262, 263, 264; D40ff-008, D7141-029).

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { type GitHubIssue, main, type ReviewDeps, reviewGates, summarizeTestFirstLog, validateGateModes, type WorkflowRunRecord } from '../src/review.ts';

const CLEAN_ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
const GIT_ID = ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false'];
const noop = (): void => {};

function runGit(cwd: string, args: string[]): string {
  const r = spawnSync('git', ['-C', cwd, ...args], { env: CLEAN_ENV, encoding: 'utf8' });
  assert.equal(r.status, 0, `git ${args.join(' ')} failed: ${r.stderr}`);
  return r.stdout.trim();
}

function addCommit(dir: string, subject: string, idx: number): string {
  fs.writeFileSync(path.join(dir, `f-${idx}.txt`), `${subject}\n`, 'utf8');
  runGit(dir, ['add', '.']);
  runGit(dir, [...GIT_ID, 'commit', '-m', subject]);
  return runGit(dir, ['rev-parse', 'HEAD']);
}

function withTempRepo(fn: (dir: string, since: string) => void): void {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-agent-gates-'));
  try {
    runGit(dir, ['init', '-b', 'main']);
    fn(dir, addCommit(dir, 'chore: init', 0));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  }
}

function writeGateModes(dir: string, config: unknown): void {
  fs.mkdirSync(path.join(dir, 'agents'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'agents', 'gate-modes.json'), `${JSON.stringify(config, null, 2)}\n`, 'utf8');
}

function writeLog(dir: string, records: unknown[]): void {
  const logFile = path.join(path.resolve(dir, runGit(dir, ['rev-parse', '--git-dir'])), 'viewsesh', 'test-first.jsonl');
  fs.mkdirSync(path.dirname(logFile), { recursive: true });
  fs.writeFileSync(logFile, `${records.map((r) => JSON.stringify(r)).join('\n')}\n`, 'utf8');
}

function makeHarness(extra: Partial<ReviewDeps> = {}) {
  const opened: { title: string; body: string }[] = [];
  const commented: { issueNumber: number; body: string }[] = [];
  const state = { out: '', err: '', listCalls: 0 };
  const deps: ReviewDeps = {
    listOpenIssues: () => {
      state.listCalls += 1;
      return [];
    },
    createIssue: (_r, title, body) => opened.push({ title, body }) + 70,
    commentIssue: (_r, issueNumber, body) => {
      commented.push({ issueNumber, body });
    },
    stdout: (s) => {
      state.out += s;
    },
    stderr: (s) => {
      state.err += s;
    },
    ...extra,
  };
  return { deps, opened, commented, state };
}

test('validateGateModes: valid observe config and enforce gate without decision fields pass', () => {
  withTempRepo((dir, since) => {
    const valid = validateGateModes(dir, {
      'test-first': 'observe',
      mutation: 'observe',
      decisions: { 'test-first': { since, 'decide-after': { 'feature-prs': 10 } }, mutation: { since, 'decide-after': { 'nightly-runs': 14 } } },
    });
    assert.equal(valid.ok, true, valid.errors.join('; '));
    assert.equal(valid.errors.length, 0);

    const enforced = validateGateModes(dir, {
      'test-first': 'enforce',
      mutation: 'observe',
      decisions: { mutation: { since, 'decide-after': { 'nightly-runs': 14 } } },
    });
    assert.equal(enforced.ok, true, enforced.errors.join('; '));
  });
});

test('validateGateModes: invalid mode, missing fields, unknown trigger, bad counts, and non-ancestor since fail with gate name and remediation', () => {
  withTempRepo((dir, since) => {
    runGit(dir, ['checkout', '-b', 'side']);
    const sideSha = addCommit(dir, 'feat: side commit', 1);
    runGit(dir, ['checkout', 'main']);
    const d = { 'test-first': { since, 'decide-after': { 'feature-prs': 10 } }, mutation: { since, 'decide-after': { 'nightly-runs': 14 } } };
    const base = { 'test-first': 'observe', mutation: 'observe', decisions: d };
    const cases: [string, string, unknown][] = [
      ['invalid mode', 'test-first', { ...base, 'test-first': 'warn' }],
      ['missing since', 'test-first', { ...base, decisions: { ...d, 'test-first': { 'decide-after': { 'feature-prs': 10 } } } }],
      ['missing decide-after', 'mutation', { ...base, decisions: { ...d, mutation: { since } } }],
      ['unknown trigger', 'mutation', { ...base, decisions: { ...d, mutation: { since, 'decide-after': { 'weekly-runs': 5 } } } }],
      ['zero count', 'test-first', { ...base, decisions: { ...d, 'test-first': { since, 'decide-after': { 'feature-prs': 0 } } } }],
      ['negative count', 'test-first', { ...base, decisions: { ...d, 'test-first': { since, 'decide-after': { 'feature-prs': -2 } } } }],
      ['non-integer count', 'mutation', { ...base, decisions: { ...d, mutation: { since, 'decide-after': { 'nightly-runs': 1.5 } } } }],
      ['non-ancestor since', 'test-first', { ...base, decisions: { ...d, 'test-first': { since: sideSha, 'decide-after': { 'feature-prs': 10 } } } }],
    ];
    for (const [label, gate, cfg] of cases) {
      const res = validateGateModes(dir, cfg);
      assert.equal(res.ok, false, `${label}: expected failure`);
      const text = res.errors.join('\n');
      assert.ok(text.includes(gate), `${label}: must name gate "${gate}", got: ${text}`);
      assert.match(text, /agents\/gate-modes\.json|set|add|use|update/i, `${label}: must include remediation, got: ${text}`);
    }
  });
});

test('REQ-HRN-263 counts feat commits and completed mutation-full runs after since, skips enforce gates, and prints without touching issues', () => {
  withTempRepo((dir, since) => {
    addCommit(dir, 'fix: ignore bugfix', 1);
    addCommit(dir, 'docs: ignore readme', 2);
    const [f1, f2, f3] = [addCommit(dir, 'feat: first', 3), addCommit(dir, 'feat(core): second', 4), addCommit(dir, 'feat(ui)!: third', 5)];
    writeGateModes(dir, {
      'test-first': 'observe',
      mutation: 'observe',
      decisions: { 'test-first': { since, 'decide-after': { 'feature-prs': 10 } }, mutation: { since, 'decide-after': { 'nightly-runs': 14 } } },
    });
    const future = new Date(Date.now() + 60_000).toISOString();
    const runs: WorkflowRunRecord[] = [
      { id: 101, name: 'mutation-full', status: 'completed', conclusion: 'success', head_branch: 'main', head_sha: f1, created_at: future },
      { id: 102, name: 'mutation-full', status: 'completed', conclusion: 'failure', head_branch: 'main', head_sha: f2, created_at: future },
      { id: 103, name: 'mutation-full', status: 'in_progress', conclusion: null, head_branch: 'main', head_sha: f3, created_at: future },
      { id: 104, name: 'mutation-full', status: 'completed', conclusion: 'success', head_branch: 'feature/x', head_sha: f3, created_at: future },
      { id: 105, name: 'mutation-full', status: 'completed', conclusion: 'success', head_branch: 'main', head_sha: f1, created_at: '2020-01-01T00:00:00Z' },
      { id: 106, name: 'mutation-full', status: 'completed', conclusion: 'cancelled', head_branch: 'main', head_sha: f1, created_at: future },
      { id: 107, name: 'other-job', status: 'completed', conclusion: 'success', head_branch: 'main', head_sha: f1, created_at: future },
    ];
    const h = makeHarness({ listMutationRuns: () => runs });
    assert.equal(main(['--root', dir], h.deps), 0);
    assert.equal(h.state.listCalls + h.opened.length + h.commented.length, 0);
    assert.match(h.state.out, /test-first.*3\/10/);
    assert.match(h.state.out, /mutation.*2\/14/);

    writeGateModes(dir, { 'test-first': 'enforce', mutation: 'observe', decisions: { mutation: { since, 'decide-after': { 'nightly-runs': 14 } } } });
    const skipped = reviewGates({ root: dir }, h.deps);
    assert.equal(skipped.ok, true);
    const active = skipped.evaluations.map((e) => e.gate);
    assert.deepEqual(active, ['mutation']);
  });
});

test('REQ-HRN-263 summarizes local test-first observe log metrics as counts only without leaking paths or emails', () => {
  withTempRepo((dir, since) => {
    const [sentinelPath, sentinelEmail] = ['/Users/fixture-user/private/src/a.ts', 'private-user@corp.invalid'];
    writeLog(dir, [
      { time: '2026-12-12T01:00:00Z', path: sentinelPath, mode: 'observe', decision: 'allow', bypassReason: null },
      { time: '2026-12-12T02:00:00Z', path: sentinelPath, mode: 'observe', decision: 'bypass', bypassReason: sentinelEmail },
      { time: '2026-12-12T03:00:00Z', path: sentinelPath, mode: 'enforce', decision: 'deny', bypassReason: null },
    ]);
    assert.deepEqual(summarizeTestFirstLog(dir), { total: 3, allow: 1, bypass: 1, deny: 1 });
    writeGateModes(dir, { 'test-first': 'observe', mutation: 'enforce', decisions: { 'test-first': { since, 'decide-after': { 'feature-prs': 10 } } } });
    const h = makeHarness({ stderr: noop });
    assert.equal(main(['--root', dir], h.deps), 0);
    assert.ok(!h.state.out.includes(sentinelPath) && !h.state.out.includes(sentinelEmail));
    assert.match(h.state.out, /total:3.*allow:1.*bypass:1.*deny:1/);
  });
});

test('REQ-HRN-264 --issues opens due issue with count, items, action, owner, and 7-day due date while skipping below-threshold gates', () => {
  withTempRepo((dir, since) => {
    const [f1, f2] = [addCommit(dir, 'feat: first due', 1), addCommit(dir, 'feat(cli): second due', 2)];
    writeGateModes(dir, {
      'test-first': 'observe',
      mutation: 'observe',
      decisions: { 'test-first': { since, 'decide-after': { 'feature-prs': 2 } }, mutation: { since, 'decide-after': { 'nightly-runs': 14 } } },
    });
    writeLog(dir, [{ path: '/Users/fixture-user/RAW_TRANSCRIPT_SENTINEL.jsonl', decision: 'allow', bypassReason: 'private-user@corp.invalid' }]);
    const h = makeHarness({ now: () => new Date('2026-12-13T00:00:00Z'), listMutationRuns: () => [] });
    assert.equal(main(['--root', dir, '--issues'], h.deps), 0);
    assert.equal(h.opened.length, 1);
    assert.equal(h.commented.length, 0);
    assert.equal(h.opened[0].title, 'Gate decision due: test-first');
    const body = h.opened[0].body;
    assert.match(body, /2 \/ 2/);
    assert.ok(body.includes(f1.slice(0, 12)) && body.includes(f2.slice(0, 12)));
    assert.ok(/docs\/decisions\.md/.test(body) && /agents\/gate-modes\.json/.test(body) && /session commander/i.test(body));
    assert.ok(body.includes('2026-12-20') && !body.includes('RAW_TRANSCRIPT_SENTINEL') && !body.includes('private-user@corp.invalid'));
  });
});

test('REQ-HRN-264 --issues comments on existing open issue using original 7-day due date and lists counted runs', () => {
  withTempRepo((dir, since) => {
    const f1 = addCommit(dir, 'feat: trigger threshold', 1);
    const future = new Date(Date.now() + 60_000).toISOString();
    writeGateModes(dir, { 'test-first': 'enforce', mutation: 'observe', decisions: { mutation: { since, 'decide-after': { 'nightly-runs': 1 } } } });
    const existing: GitHubIssue[] = [{ number: 42, title: 'Gate decision due: mutation', state: 'OPEN', createdAt: '2026-12-10T00:00:00Z' }];
    const run = { id: 9001, name: 'mutation-full', status: 'completed', conclusion: 'success', head_branch: 'main', head_sha: f1, created_at: future };
    const h = makeHarness({ now: () => new Date('2026-12-13T00:00:00Z'), listMutationRuns: () => [run], listOpenIssues: () => existing });
    assert.equal(main(['--root', dir, '--issues'], h.deps), 0);
    assert.equal(h.opened.length, 0);
    assert.equal(h.commented.length, 1);
    assert.equal(h.commented[0].issueNumber, 42);
    assert.ok(h.commented[0].body.includes('9001') && h.commented[0].body.includes('2026-12-17'));
  });
});
