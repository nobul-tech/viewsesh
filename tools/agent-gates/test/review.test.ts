// Unit and integration tests for @viewsesh/agent-gates (RFC-0005 REQ-HRN-263; legacy gate checks tracked in #254; D40ff-008, D7141-029).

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

// check-refs-allow: REQ-HRN-264 — legacy threshold test awaiting #254 REQ-HRN-081 decide-by and environment proof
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

// check-refs-allow: REQ-HRN-264 — legacy threshold test awaiting #254 REQ-HRN-081 decide-by and environment proof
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

test('REQ-ISS-015 reviewGates uses cursor pagination with REQ-HRN-071 truncation reporting and creates issues with --type Task, --label automated, REF-0041-05 milestone and cleaned temp --body-file', async () => {
  const repoRoot = path.resolve(import.meta.dirname, '..', '..', '..');
  const reviewSrc = fs.readFileSync(path.join(repoRoot, 'tools', 'agent-gates', 'src', 'review.ts'), 'utf8');
  assert.equal(reviewSrc.includes("'--limit', '200'"), false, 'review.ts must remove hardcoded --limit 200');

  type ReviewModExt = {
    loadActiveOperationalMilestone?: (root: string) => string;
  };
  const mod = (await import('../src/review.ts')) as unknown as ReviewModExt;
  const loadMilestone = mod.loadActiveOperationalMilestone;
  assert.equal(typeof loadMilestone, 'function', 'review.ts must export loadActiveOperationalMilestone');
  assert.equal((loadMilestone as (root: string) => string)(repoRoot), 'v0.0');

  const { lintIssue } = await import('../../repo-check/src/issue-lint.ts');

  // 1) Multi-page cursor pagination + --type Task --label automated --milestone <REF-0041-05> --body-file + finally cleanup.
  withTempRepo((dir, since) => {
    addCommit(dir, 'feat: first due', 1);
    addCommit(dir, 'feat: second due', 2);
    writeGateModes(dir, {
      'test-first': 'observe',
      mutation: 'enforce',
      decisions: { 'test-first': { since, 'decide-after': { 'feature-prs': 2 } } },
    });
    const refRel = path.join('docs', 'engineering', 'rfcs', '0041-github-issue-governance-reference.md');
    const customRef = fs
      .readFileSync(path.join(repoRoot, refRel), 'utf8')
      .replace('"activeOperationalMilestone": "v0.0"', '"activeOperationalMilestone": "v0.1"');
    fs.mkdirSync(path.join(dir, 'docs', 'engineering', 'rfcs'), { recursive: true });
    fs.writeFileSync(path.join(dir, refRel), customRef, 'utf8');

    const calls: string[][] = [];
    let bodyFilePath = '';
    let capturedBody = '';
    let stderrText = '';

    const extDeps = {
      now: () => new Date('2026-12-13T00:00:00Z'),
      stderr: (s: string) => {
        stderrText += s;
      },
      execGh: (_root: string, args: string[]) => {
        calls.push(args);
        if (args[0] === 'api' && args[1] === 'graphql') {
          const cur = args.find((a) => a.startsWith('endCursor='));
          if (cur === undefined) {
            return {
              status: 0,
              stdout: JSON.stringify({
                data: {
                  repository: {
                    issues: {
                      totalCount: 2,
                      pageInfo: { hasNextPage: true, endCursor: 'GATE_P2' },
                      nodes: [{ number: 10, title: 'Unrelated open issue', state: 'OPEN', createdAt: '2026-12-01T00:00:00Z' }],
                    },
                  },
                },
              }),
              stderr: '',
            };
          }
          assert.equal(cur, 'endCursor=GATE_P2');
          return {
            status: 0,
            stdout: JSON.stringify({
              data: {
                repository: {
                  issues: {
                    totalCount: 2,
                    pageInfo: { hasNextPage: false, endCursor: null },
                    nodes: [{ number: 11, title: 'Another unrelated issue', state: 'OPEN', createdAt: '2026-12-02T00:00:00Z' }],
                  },
                },
              },
            }),
            stderr: '',
          };
        }
        if (args[0] === 'issue' && args[1] === 'create') {
          const bfIdx = args.indexOf('--body-file');
          assert.ok(bfIdx >= 0 && args[bfIdx + 1], `create must use --body-file; got ${JSON.stringify(args)}`);
          bodyFilePath = args[bfIdx + 1];
          assert.equal(fs.existsSync(bodyFilePath), true, 'temp body file must exist during gh invocation');
          capturedBody = fs.readFileSync(bodyFilePath, 'utf8');
          return { status: 0, stdout: 'https://github.com/nobul-tech/viewsesh/issues/321\n', stderr: '' };
        }
        throw new Error(`unexpected gh args: ${args.join(' ')}`);
      },
    } as ReviewDeps;

    const res = reviewGates({ root: dir, issues: true }, extDeps);
    assert.equal(res.ok, true, res.errors.join('; '));
    assert.equal(res.evaluations[0].issueAction, 'opened');
    assert.equal(res.evaluations[0].issueNumber, 321);
    assert.equal(stderrText, '');
    assert.equal(
      calls.some((c) => c.includes('--limit')),
      false,
      'must not use --limit 200',
    );
    const createCall = calls.find((c) => c[0] === 'issue' && c[1] === 'create');
    assert.ok(createCall !== undefined);
    const flagVal = (flag: string): string | undefined => {
      const idx = createCall.indexOf(flag);
      return idx >= 0 ? createCall[idx + 1] : undefined;
    };
    assert.equal(flagVal('--type'), 'Task');
    assert.equal(flagVal('--label'), 'automated');
    assert.equal(flagVal('--milestone'), 'v0.1');
    assert.equal(flagVal('--title'), 'Gate decision due: test-first');
    assert.equal(createCall.includes('--body'), false, 'must pass --body-file instead of inline --body');
    assert.equal(fs.existsSync(bodyFilePath), false, 'temp body file must be removed in finally');

    // Cross-validate emitted body against issue-lint Profile 5 (REQ-ISS-010(2)).
    const lr = lintIssue({
      mode: 'actions',
      root: repoRoot,
      authorLogin: 'github-actions[bot]',
      authorAssociation: 'NONE',
      type: 'Task',
      milestone: 'v0.1',
      labels: ['automated'],
      title: 'Gate decision due: test-first',
      body: capturedBody,
      issueNumber: 901,
      action: 'opened',
    });
    assert.equal(lr.profile, 5, JSON.stringify(lr.findings));
    assert.equal(lr.status, 'pass', JSON.stringify(lr.findings));

    // 2) Existing open issue on page 2 comments via temp --body-file + cleans up even on error; REQ-HRN-071 truncation warns on maxIssuePages.
    let truncStderr = '';
    let commentBodyFile = '';
    const truncDeps = {
      now: () => new Date('2026-12-13T00:00:00Z'),
      maxIssuePages: 2,
      stderr: (s: string) => {
        truncStderr += s;
      },
      execGh: (_root: string, args: string[]) => {
        if (args[0] === 'api' && args[1] === 'graphql') {
          const cur = args.find((a) => a.startsWith('endCursor='));
          return {
            status: 0,
            stdout: JSON.stringify({
              data: {
                repository: {
                  issues: {
                    totalCount: 250,
                    pageInfo: { hasNextPage: true, endCursor: cur === undefined ? 'P2' : 'P3' },
                    nodes:
                      cur === undefined
                        ? [{ number: 1, title: 'Other', state: 'OPEN', createdAt: '2026-12-01T00:00:00Z' }]
                        : [{ number: 88, title: 'Gate decision due: test-first', state: 'OPEN', createdAt: '2026-12-10T00:00:00Z' }],
                  },
                },
              },
            }),
            stderr: '',
          };
        }
        if (args[0] === 'issue' && args[1] === 'comment') {
          const bfIdx = args.indexOf('--body-file');
          assert.ok(bfIdx >= 0 && args[bfIdx + 1], `comment must use --body-file; got ${JSON.stringify(args)}`);
          commentBodyFile = args[bfIdx + 1];
          assert.equal(fs.existsSync(commentBodyFile), true);
          return { status: 0, stdout: '', stderr: '' };
        }
        throw new Error(`unexpected gh args: ${args.join(' ')}`);
      },
    } as ReviewDeps;
    const res2 = reviewGates({ root: dir, issues: true }, truncDeps);
    assert.equal(res2.ok, true);
    assert.equal(res2.evaluations[0].issueAction, 'commented');
    assert.equal(res2.evaluations[0].issueNumber, 88);
    assert.equal(fs.existsSync(commentBodyFile), false, 'comment temp body file must be cleaned up in finally');
    assert.match(truncStderr, /REQ-HRN-071/);
    assert.match(truncStderr, /2\/250/);
  });
});

test('REQ-ISS-015: reviewGates default gh wiring executes cross-platform fake gh with compact GraphQL pagination and temp --body-file create/comment cleanup', (t) => {
  const repoRoot = path.resolve(import.meta.dirname, '..', '..', '..');
  const refRel = path.join('docs', 'engineering', 'rfcs', '0041-github-issue-governance-reference.md');

  withTempRepo((dir, since) => {
    const customRef = fs
      .readFileSync(path.join(repoRoot, refRel), 'utf8')
      .replace('"activeOperationalMilestone": "v0.0"', '"activeOperationalMilestone": "v0.1"');
    fs.mkdirSync(path.join(dir, 'docs', 'engineering', 'rfcs'), { recursive: true });
    fs.writeFileSync(path.join(dir, refRel), customRef, 'utf8');

    addCommit(dir, 'feat(core): first', 1);
    addCommit(dir, 'feat(core): second', 2);
    writeGateModes(dir, {
      'test-first': 'observe',
      mutation: 'enforce',
      decisions: { 'test-first': { since, 'decide-after': { 'feature-prs': 2 } } },
    });

    const stubBin = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-review-default-gh-'));
    t.after(() => fs.rmSync(stubBin, { recursive: true, force: true, maxRetries: 5 }));
    const stubJs = path.join(stubBin, 'fake-gh.mjs');
    const logFile = path.join(stubBin, 'gh-calls.jsonl');
    const modeFile = path.join(stubBin, 'mode.txt');

    // P11-scrubbed GraphQL shape recorded from `gh 2.108.0`:
    // `gh api graphql -F owner={owner} -F name={repo} -F first=2 -f query=...`
    // plus `gh issue create --type Task --label automated --milestone v0.1 --title ... --body-file <tmp>`
    // and `gh issue comment 88 --body-file <tmp>`.
    fs.writeFileSync(
      stubJs,
      [
        "import fs from 'node:fs';",
        'const args = process.argv.slice(2);',
        'const mode = fs.readFileSync(process.env.FAKE_GH_MODE, "utf8").trim();',
        'const bfIdx = args.indexOf("--body-file");',
        'const bodyFile = bfIdx >= 0 ? args[bfIdx + 1] : null;',
        'const bodyExists = bodyFile ? fs.existsSync(bodyFile) : false;',
        'const bodyContent = bodyExists ? fs.readFileSync(bodyFile, "utf8") : "";',
        'fs.appendFileSync(process.env.FAKE_GH_LOG, JSON.stringify({ args, bodyFile, bodyExists, bodyContent }) + "\\n", "utf8");',
        'if (args[0] === "api" && args[1] === "graphql") {',
        '  const hasP2 = args.some((a) => a === "endCursor=RV_P2");',
        '  if (!hasP2) {',
        '    process.stdout.write(JSON.stringify({ data: { repository: { issues: { totalCount: 2, pageInfo: { hasNextPage: true, endCursor: "RV_P2" }, nodes: [{ number: 10, title: "Unrelated open issue", state: "OPEN", createdAt: "2026-12-01T00:00:00Z" }] } } } }));',
        '  } else if (mode === "comment") {',
        '    process.stdout.write(JSON.stringify({ data: { repository: { issues: { totalCount: 2, pageInfo: { hasNextPage: false, endCursor: null }, nodes: [{ number: 88, title: "Gate decision due: test-first", state: "OPEN", createdAt: "2026-12-10T00:00:00Z" }] } } } }));',
        '  } else {',
        '    process.stdout.write(JSON.stringify({ data: { repository: { issues: { totalCount: 2, pageInfo: { hasNextPage: false, endCursor: null }, nodes: [{ number: 11, title: "Other open issue", state: "OPEN", createdAt: "2026-12-02T00:00:00Z" }] } } } }));',
        '  }',
        '} else if (args[0] === "issue" && args[1] === "create") {',
        '  process.stdout.write("https://github.com/nobul-tech/viewsesh/issues/333\\n");',
        '} else if (args[0] === "issue" && args[1] === "comment") {',
        '  process.stdout.write("");',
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
    const prevMode = process.env.FAKE_GH_MODE;
    const newPath = `${stubBin}${path.delimiter}${prevPath ?? ''}`;
    process.env.PATH = newPath;
    if (process.platform === 'win32') process.env.Path = newPath;
    process.env.FAKE_GH_LOG = logFile;
    process.env.FAKE_GH_MODE = modeFile;

    type Rec = { args: string[]; bodyFile: string | null; bodyExists: boolean; bodyContent: string };
    const readCalls = (): Rec[] =>
      fs
        .readFileSync(logFile, 'utf8')
        .trim()
        .split('\n')
        .map((l) => JSON.parse(l) as Rec);

    try {
      // 1) Create path through default spawnSync('gh', ...) wiring (NO execGh / createIssue override).
      fs.writeFileSync(modeFile, 'create', 'utf8');
      fs.writeFileSync(logFile, '', 'utf8');
      const resCreate = reviewGates({ root: dir, issues: true }, { now: () => new Date('2026-12-13T00:00:00Z') });
      assert.equal(resCreate.ok, true, resCreate.errors.join('; '));
      assert.equal(resCreate.evaluations[0].issueAction, 'opened');
      assert.equal(resCreate.evaluations[0].issueNumber, 333);

      const createCalls = readCalls();
      assert.equal(createCalls.length, 3, `expected 2 graphql + 1 issue create; got ${JSON.stringify(createCalls)}`);
      const hasPair = (arr: readonly string[], flag: string, val: string): boolean => arr.some((a, i) => a === flag && arr[i + 1] === val);
      for (const gql of [createCalls[0].args, createCalls[1].args]) {
        assert.equal(gql[0], 'api');
        assert.equal(gql[1], 'graphql');
        assert.equal(hasPair(gql, '-F', 'owner={owner}'), true);
        assert.equal(hasPair(gql, '-F', 'name={repo}'), true);
        assert.equal(hasPair(gql, '-F', 'first=100'), true);
        const qArg = gql.find((a) => a.startsWith('query=')) ?? '';
        assert.ok(qArg.includes('repository(owner: $owner, name: $name)'));
        assert.equal(qArg.includes('\n'), false, 'review.ts GraphQL query must be compact single-line for cross-platform safety');
      }
      assert.equal(hasPair(createCalls[1].args, '-f', 'endCursor=RV_P2'), true);

      const createRec = createCalls[2];
      assert.equal(createRec.args[0], 'issue');
      assert.equal(createRec.args[1], 'create');
      assert.equal(hasPair(createRec.args, '--type', 'Task'), true);
      assert.equal(hasPair(createRec.args, '--label', 'automated'), true);
      assert.equal(hasPair(createRec.args, '--milestone', 'v0.1'), true);
      assert.equal(hasPair(createRec.args, '--title', 'Gate decision due: test-first'), true);
      assert.equal(createRec.bodyExists, true, 'temp body file must exist during gh issue create');
      assert.match(createRec.bodyContent, /- \*\*Count\*\*:/);
      assert.equal(createRec.bodyFile !== null && fs.existsSync(createRec.bodyFile), false, 'temp body file must be removed after gh issue create');

      // 2) Comment path through default spawnSync('gh', ...) wiring.
      fs.writeFileSync(modeFile, 'comment', 'utf8');
      fs.writeFileSync(logFile, '', 'utf8');
      const resComment = reviewGates({ root: dir, issues: true }, { now: () => new Date('2026-12-13T00:00:00Z') });
      assert.equal(resComment.ok, true, resComment.errors.join('; '));
      assert.equal(resComment.evaluations[0].issueAction, 'commented');
      assert.equal(resComment.evaluations[0].issueNumber, 88);

      const commentCalls = readCalls();
      assert.equal(commentCalls.length, 3);
      const commentRec = commentCalls[2];
      assert.equal(commentRec.args[0], 'issue');
      assert.equal(commentRec.args[1], 'comment');
      assert.equal(commentRec.args[2], '88');
      assert.equal(commentRec.bodyExists, true, 'temp body file must exist during gh issue comment');
      assert.match(commentRec.bodyContent, /- \*\*Count\*\*:/);
      assert.equal(commentRec.bodyFile !== null && fs.existsSync(commentRec.bodyFile), false, 'temp body file must be removed after gh issue comment');
    } finally {
      if (prevPath === undefined) delete process.env.PATH;
      else process.env.PATH = prevPath;
      if (process.platform === 'win32') {
        if (prevWinPath === undefined) delete process.env.Path;
        else process.env.Path = prevWinPath;
      }
      if (prevLog === undefined) delete process.env.FAKE_GH_LOG;
      else process.env.FAKE_GH_LOG = prevLog;
      if (prevMode === undefined) delete process.env.FAKE_GH_MODE;
      else process.env.FAKE_GH_MODE = prevMode;
    }
  });
});

test('REQ-ISS-015: reviewGates emits REQ-HRN-071 truncation stderr notice when GraphQL hasNextPage is true with null or empty endCursor', () => {
  const repoRoot = path.resolve(import.meta.dirname, '..', '..', '..');
  const refRel = path.join('docs', 'engineering', 'rfcs', '0041-github-issue-governance-reference.md');

  withTempRepo((dir, since) => {
    fs.mkdirSync(path.join(dir, 'docs', 'engineering', 'rfcs'), { recursive: true });
    fs.copyFileSync(path.join(repoRoot, refRel), path.join(dir, refRel));
    addCommit(dir, 'feat(core): first', 1);
    addCommit(dir, 'feat(core): second', 2);
    writeGateModes(dir, {
      'test-first': 'observe',
      mutation: 'enforce',
      decisions: { 'test-first': { since, 'decide-after': { 'feature-prs': 2 } } },
    });

    const openNode = { number: 88, title: 'Gate decision due: test-first', state: 'OPEN', createdAt: '2026-12-10T00:00:00Z' };

    for (const [label, endCursor] of [
      ['null endCursor', null],
      ['empty endCursor', ''],
    ] as const) {
      let errText = '';
      let gqlCalls = 0;
      const deps = {
        now: () => new Date('2026-12-13T00:00:00Z'),
        stderr: (s: string) => {
          errText += s;
        },
        execGh: (_root: string, args: string[]) => {
          if (args[0] === 'api' && args[1] === 'graphql') {
            gqlCalls += 1;
            return {
              status: 0,
              stdout: JSON.stringify({
                data: {
                  repository: {
                    issues: {
                      totalCount: 120,
                      pageInfo: { hasNextPage: true, endCursor },
                      nodes: [openNode],
                    },
                  },
                },
              }),
              stderr: '',
            };
          }
          if (args[0] === 'issue' && args[1] === 'comment') {
            return { status: 0, stdout: '', stderr: '' };
          }
          throw new Error(`unexpected gh args: ${args.join(' ')}`);
        },
      } as ReviewDeps;

      const res = reviewGates({ root: dir, issues: true }, deps);
      assert.equal(res.ok, true, `${label}: ${res.errors.join('; ')}`);
      assert.equal(gqlCalls, 1, `${label}: must stop after page with missing cursor`);
      assert.match(errText, /REQ-HRN-071/, `${label}: must emit REQ-HRN-071 truncation notice; got "${errText}"`);
      assert.match(errText, /1\/120|endCursor|cursor|truncat/i, `${label}: notice must explain truncation or missing cursor`);
      assert.match(errText, /Owner:\s*session commander/i, `${label}: notice must name session commander`);
      assert.match(errText, /Fix:/i, `${label}: notice must include Fix guidance`);
      assert.match(errText, /npm run gates:review/, `${label}: notice must include retest command`);
    }

    // Paired positive control: hasNextPage: false emits zero stderr notices.
    for (const endCursor of [null, ''] as const) {
      let cleanErr = '';
      const cleanDeps = {
        now: () => new Date('2026-12-13T00:00:00Z'),
        stderr: (s: string) => {
          cleanErr += s;
        },
        execGh: (_root: string, args: string[]) => {
          if (args[0] === 'api' && args[1] === 'graphql') {
            return {
              status: 0,
              stdout: JSON.stringify({
                data: {
                  repository: {
                    issues: {
                      totalCount: 1,
                      pageInfo: { hasNextPage: false, endCursor },
                      nodes: [openNode],
                    },
                  },
                },
              }),
              stderr: '',
            };
          }
          if (args[0] === 'issue' && args[1] === 'comment') {
            return { status: 0, stdout: '', stderr: '' };
          }
          throw new Error(`unexpected gh args: ${args.join(' ')}`);
        },
      } as ReviewDeps;
      const res = reviewGates({ root: dir, issues: true }, cleanDeps);
      assert.equal(res.ok, true);
      assert.equal(cleanErr, '', `hasNextPage=false (endCursor=${JSON.stringify(endCursor)}) must emit empty stderr`);
    }
  });
});

test('REQ-ISS-015: gates:review GraphQL defaultListOpenIssues reports missing conn, non-array nodes, and hasNextPage=false totalCount shortfalls', () => {
  const repoRoot = path.resolve(import.meta.dirname, '..', '..', '..');
  const refRel = path.join('docs', 'engineering', 'rfcs', '0041-github-issue-governance-reference.md');

  const nodesMarker = 'UNTRUSTED_GATES_NODES_931';
  const nodesSecret = [nodesMarker, '_', 'gh', 'p_', '0123456789abcdef01234567'].join('');

  withTempRepo((dir, since) => {
    fs.mkdirSync(path.join(dir, 'docs', 'engineering', 'rfcs'), { recursive: true });
    fs.copyFileSync(path.join(repoRoot, refRel), path.join(dir, refRel));
    addCommit(dir, 'feat(core): first', 1);
    addCommit(dir, 'feat(core): second', 2);
    writeGateModes(dir, {
      'test-first': 'observe',
      mutation: 'enforce',
      decisions: { 'test-first': { since, 'decide-after': { 'feature-prs': 2 } } },
    });

    const openNode = { number: 88, title: 'Gate decision due: test-first', state: 'OPEN', createdAt: '2026-12-10T00:00:00Z' };

    const runWithGraphql = (gqlPayload: unknown) => {
      let errText = '';
      const deps: ReviewDeps = {
        now: () => new Date('2026-12-13T00:00:00Z'),
        stderr: (s: string) => {
          errText += s;
        },
        execGh: (_root: string, args: string[]) => {
          if (args[0] === 'api' && args[1] === 'graphql') {
            return { status: 0, stdout: JSON.stringify(gqlPayload), stderr: '' };
          }
          if (args[0] === 'issue' && args[1] === 'create') {
            return { status: 0, stdout: 'https://github.com/nobul-tech/viewsesh/issues/399\n', stderr: '' };
          }
          if (args[0] === 'issue' && args[1] === 'comment') {
            return { status: 0, stdout: '', stderr: '' };
          }
          throw new Error(`unexpected gh args: ${args.join(' ')}`);
        },
      };
      const res = reviewGates({ root: dir, issues: true }, deps);
      return { res, errText };
    };

    // Case 1: missing repository.issues (data: { repository: {} } and data: {}).
    for (const [label, payload] of [
      ['missing repository.issues', { data: { repository: {} } }],
      ['missing repository object', { data: {} }],
    ] as const) {
      const { res, errText } = runWithGraphql(payload);
      assert.equal(res.ok, true, `${label}: ${res.errors.join('; ')}`);
      assert.match(errText, /REQ-HRN-071/, `${label}: must emit REQ-HRN-071 notice; got "${errText}"`);
      assert.match(errText, /repository\.issues/, `${label}: must name repository.issues; got "${errText}"`);
      assert.match(errText, /missing|non-array|non-object|malformed/i, `${label}: must state rejection reason; got "${errText}"`);
      assert.match(errText, /Owner:\s*session commander/i, `${label}: must name Owner: session commander`);
      assert.match(errText, /npm run gates:review/, `${label}: must include npm run gates:review retest`);
    }

    // Case 2: non-array repository.issues.nodes (null and plantedSecret).
    for (const [label, badNodes] of [
      ['null nodes', null],
      ['string nodes', nodesSecret],
    ] as const) {
      const { res, errText } = runWithGraphql({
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
      assert.equal(res.ok, true, `${label}: ${res.errors.join('; ')}`);
      assert.match(errText, /REQ-HRN-071/, `${label}: must emit REQ-HRN-071 notice; got "${errText}"`);
      assert.match(errText, /\bnodes\b/, `${label}: must name nodes; got "${errText}"`);
      assert.match(errText, /missing|non-array|non-object|malformed/i, `${label}: must state rejection reason; got "${errText}"`);
      assert.match(errText, /Owner:\s*session commander/i, `${label}: must name Owner: session commander`);
      assert.match(errText, /npm run gates:review/, `${label}: must include npm run gates:review retest`);
      assert.equal(errText.includes(nodesMarker), false, `${label}: zero-echo violated (marker)`);
      assert.equal(errText.includes(nodesSecret), false, `${label}: zero-echo violated (secret)`);
    }

    // Case 3: hasNextPage: false, totalCount: 4, nodes: [1 valid issue].
    const shortfall = runWithGraphql({
      data: {
        repository: {
          issues: {
            totalCount: 4,
            pageInfo: { hasNextPage: false, endCursor: null },
            nodes: [openNode],
          },
        },
      },
    });
    assert.equal(shortfall.res.ok, true, shortfall.res.errors.join('; '));
    assert.match(shortfall.errText, /REQ-HRN-071/);
    assert.match(shortfall.errText, /\b1\/4\b/);
    assert.match(shortfall.errText, /hasNextPage=false/);
    assert.match(shortfall.errText, /Owner:\s*session commander/i);
    assert.match(shortfall.errText, /npm run gates:review/);

    // Paired positive clean control: totalCount: 1, hasNextPage: false, valid nodes -> empty stderr.
    const clean = runWithGraphql({
      data: {
        repository: {
          issues: {
            totalCount: 1,
            pageInfo: { hasNextPage: false, endCursor: null },
            nodes: [openNode],
          },
        },
      },
    });
    assert.equal(clean.res.ok, true, clean.res.errors.join('; '));
    assert.equal(clean.errText, '', `clean GraphQL response must emit empty stderr; got "${clean.errText}"`);
  });
});
