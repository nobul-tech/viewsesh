// Unit and offline CLI environment tests for repo-wide and paginated GraphQL
// issue auditing (`npm run audit:issues`, RFC-0041 REQ-ISS-011, REQ-ISS-014;
// TC-0041-01, TC-0041-02).
//
// Uses an existence-guarded dynamic import so commit 1 fails strictly by
// AssertionError (REQ-BLD-043) and commit 2 passes without modifying this file.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { REPO_ROOT } from './fixture-repo.ts';

const MOD_PATH = path.join(REPO_ROOT, 'tools', 'repo-check', 'src', 'audit-issues.ts');
const REF_REL = 'docs/engineering/rfcs/0041-github-issue-governance-reference.md';

interface AuditFinding {
  ruleId: string;
  severity: 'error' | 'warning';
  line: number | null;
  found: string;
  fix: string;
  retest: string;
  issueNumber?: number;
}

interface AuditIssuesResult {
  schemaVersion: 1;
  status: 'pass' | 'fail';
  exitCode: number;
  findings: AuditFinding[];
}

interface GhExecResult {
  status: number | null;
  stdout: string;
  stderr: string;
  error?: Error;
}

interface AuditIssuesModule {
  runOfflineAudit(root: string): AuditIssuesResult;
  runNetworkAudit(opts: {
    repo: string;
    root: string;
    execGh?: (args: readonly string[]) => GhExecResult;
    nowMs?: number;
    openMaintenanceIssue?: boolean;
    maxGraphNodes?: number;
    maxGraphEdges?: number;
    maxPagesPerConn?: number;
    retryDelaysMs?: readonly number[];
  }): AuditIssuesResult;
  runCli(
    argv: readonly string[],
    deps?: {
      io?: { stdout?: (s: string) => void; stderr?: (s: string) => void };
      execGh?: (args: readonly string[]) => GhExecResult;
      resolveRepo?: (cwd: string) => string;
      nowMs?: number;
      cwd?: string;
    },
  ): number;
}

async function loadAuditIssues(): Promise<AuditIssuesModule> {
  assert.equal(fs.existsSync(MOD_PATH), true, `expected ${MOD_PATH} to exist`);
  const mod = (await import(pathToFileURL(MOD_PATH).href)) as Partial<AuditIssuesModule>;
  assert.equal(typeof mod.runOfflineAudit, 'function', 'audit-issues.ts must export runOfflineAudit');
  assert.equal(typeof mod.runNetworkAudit, 'function', 'audit-issues.ts must export runNetworkAudit');
  assert.equal(typeof mod.runCli, 'function', 'audit-issues.ts must export runCli');
  return mod as AuditIssuesModule;
}

function makeTempRoot(t: { after: (fn: () => void) => void }, plans: Record<string, string> = {}): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-audit-issues-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  fs.mkdirSync(path.join(dir, 'docs', 'engineering', 'rfcs'), { recursive: true });
  fs.mkdirSync(path.join(dir, '.github'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'rfcs'), { recursive: true });
  fs.copyFileSync(path.join(REPO_ROOT, ...REF_REL.split('/')), path.join(dir, ...REF_REL.split('/')));
  fs.copyFileSync(path.join(REPO_ROOT, '.github', 'settings.json'), path.join(dir, '.github', 'settings.json'));
  fs.copyFileSync(path.join(REPO_ROOT, 'rfcs', 'README.md'), path.join(dir, 'rfcs', 'README.md'));
  for (const [rel, content] of Object.entries(plans)) {
    const dst = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.writeFileSync(dst, content, 'utf8');
  }
  return dir;
}

function makeIssueNode(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  const num = typeof overrides.number === 'number' ? overrides.number : 1;
  return {
    id: `I_${num}`,
    number: num,
    title: `UNTRUSTED_RAW_TITLE_${num}`,
    state: 'OPEN',
    body: '',
    issueType: { name: 'Task' },
    milestone: { title: 'v0.0', dueOn: null },
    labels: { nodes: [] },
    parent: null,
    blockedBy: { totalCount: 0, pageInfo: { hasNextPage: false, endCursor: null }, nodes: [] },
    blocking: { totalCount: 0, pageInfo: { hasNextPage: false, endCursor: null }, nodes: [] },
    subIssues: { totalCount: 0, pageInfo: { hasNextPage: false, endCursor: null }, nodes: [] },
    comments: { totalCount: 0, pageInfo: { hasNextPage: false, endCursor: null }, nodes: [] },
    ...overrides,
  };
}

function gqlVar(args: readonly string[], key: string): string | undefined {
  for (let i = 0; i < args.length - 1; i += 1) {
    if ((args[i] === '-f' || args[i] === '-F') && args[i + 1].startsWith(`${key}=`)) {
      return args[i + 1].slice(key.length + 1);
    }
  }
  return undefined;
}

test('REQ-ISS-011: offline audit-issues validates REF-0041-02 and REF-0041-05 schemas, compiled regex linear bounds and built-in synthetic fixtures', async (t) => {
  const mod = await loadAuditIssues();

  // Clean offline pass against REPO_ROOT.
  const ok = mod.runOfflineAudit(REPO_ROOT);
  assert.equal(ok.schemaVersion, 1);
  assert.equal(ok.status, 'pass', JSON.stringify(ok.findings));
  assert.equal(ok.exitCode, 0);
  assert.deepEqual(ok.findings, []);

  // Fails cleanly on fixture root with broken REF-0041-05 JSON.
  const badRoot = makeTempRoot(t);
  const refPath = path.join(badRoot, ...REF_REL.split('/'));
  fs.writeFileSync(
    refPath,
    fs.readFileSync(refPath, 'utf8').replace('"schemaVersion": 1,\n  "issueSchemaCutover":', '"schemaVersion": 99,\n  "issueSchemaCutover":'),
    'utf8',
  );
  const bad = mod.runOfflineAudit(badRoot);
  assert.equal(bad.status, 'fail');
  assert.notEqual(bad.exitCode, 0);
  assert.ok(bad.findings.length >= 1);
  assert.match(bad.findings[0].retest, /npm run (?:check|audit:issues)/);
});

test('REQ-ISS-014: audit-issues --network checks all 11 GraphQL invariants, cursor pagination, REQ-HRN-071 truncation, retries, O(V+E) cycle cap, zero raw titles and --open-maintenance-issue', async (t) => {
  const mod = await loadAuditIssues();

  const nowMs = Date.parse('2026-12-29T12:00:00Z');
  const root = makeTempRoot(t, {
    'docs/plans/50-closed-plan.md': '# Closed plan\n',
    'docs/plans/completed/51-archived-plan.md': '# Archived\n',
    'docs/plans/52-active-plan.md': '# Active\n',
  });

  // Page 1 and Page 2 issues covering every one of the 11 REQ-ISS-014 invariants + nested cursor pagination.
  const page1Issues = [
    // #1: missing type + missing milestone
    makeIssueNode({ number: 1, issueType: null, milestone: null }),
    // #2: open issue blocked by closed #50 (via nested page 2 of blockedBy!)
    makeIssueNode({
      number: 2,
      blockedBy: {
        totalCount: 2,
        pageInfo: { hasNextPage: true, endCursor: 'CUR_BLK_1' },
        nodes: [{ number: 52, state: 'OPEN', milestone: { title: 'v0.0', dueOn: null } }],
      },
    }),
    // #10 -> #11 -> #12 -> #10 dependency cycle
    makeIssueNode({
      number: 10,
      blockedBy: {
        totalCount: 1,
        pageInfo: { hasNextPage: false, endCursor: null },
        nodes: [{ number: 11, state: 'OPEN', milestone: { title: 'v0.0', dueOn: null } }],
      },
    }),
    makeIssueNode({
      number: 11,
      blockedBy: {
        totalCount: 1,
        pageInfo: { hasNextPage: false, endCursor: null },
        nodes: [{ number: 12, state: 'OPEN', milestone: { title: 'v0.0', dueOn: null } }],
      },
    }),
    makeIssueNode({
      number: 12,
      blockedBy: {
        totalCount: 1,
        pageInfo: { hasNextPage: false, endCursor: null },
        nodes: [{ number: 10, state: 'OPEN', milestone: { title: 'v0.0', dueOn: null } }],
      },
    }),
    // #20: child blocked by its own parent #21 + milestone inversion (child v0.1 under parent v0.0)
    makeIssueNode({
      number: 20,
      milestone: { title: 'v0.1', dueOn: null },
      parent: { number: 21, state: 'OPEN', milestone: { title: 'v0.0', dueOn: null } },
      blockedBy: {
        totalCount: 1,
        pageInfo: { hasNextPage: false, endCursor: null },
        nodes: [{ number: 21, state: 'OPEN', milestone: { title: 'v0.0', dueOn: null } }],
      },
    }),
    makeIssueNode({
      number: 21,
      milestone: { title: 'v0.0', dueOn: null },
      subIssues: {
        totalCount: 1,
        pageInfo: { hasNextPage: false, endCursor: null },
        nodes: [{ number: 20, state: 'OPEN', milestone: { title: 'v0.1', dueOn: null } }],
      },
    }),
  ];

  const page2Issues = [
    // #30: closed parent with open child #31
    makeIssueNode({
      number: 30,
      state: 'CLOSED',
      subIssues: {
        totalCount: 1,
        pageInfo: { hasNextPage: false, endCursor: null },
        nodes: [{ number: 31, state: 'OPEN', milestone: { title: 'v0.0', dueOn: null } }],
      },
    }),
    makeIssueNode({
      number: 31,
      parent: { number: 30, state: 'CLOSED', milestone: { title: 'v0.0', dueOn: null } },
    }),
    // #40: non-null milestone.dueOn + blocker milestone inversion (v0.0 issue blocked by v0.2 issue #41)
    makeIssueNode({
      number: 40,
      milestone: { title: 'v0.0', dueOn: '2027-02-01T00:00:00Z' },
      blockedBy: {
        totalCount: 1,
        pageInfo: { hasNextPage: false, endCursor: null },
        nodes: [{ number: 41, state: 'OPEN', milestone: { title: 'v0.2', dueOn: null } }],
      },
    }),
    makeIssueNode({ number: 41, milestone: { title: 'v0.2', dueOn: null } }),
    // #50: closed issue with active plan docs/plans/50-closed-plan.md outside completed/
    makeIssueNode({ number: 50, state: 'CLOSED' }),
    // #52: open issue with valid plan docs/plans/52-active-plan.md plus nonexistent docs/plans/999-missing.md
    makeIssueNode({
      number: 52,
      body: 'See docs/plans/52-active-plan.md and docs/plans/999-missing.md for details.',
    }),
    // #60: retirable quarantined hold whose blocker #50 is CLOSED
    makeIssueNode({
      number: 60,
      labels: { nodes: [{ name: 'quarantined' }] },
      blockedBy: {
        totalCount: 1,
        pageInfo: { hasNextPage: false, endCursor: null },
        nodes: [{ number: 50, state: 'CLOSED', milestone: { title: 'v0.0', dueOn: null } }],
      },
    }),
    // #70: stray open --label rfi
    makeIssueNode({ number: 70, labels: { nodes: [{ name: 'rfi' }] } }),
    // #80: stale viewsesh-issue-lint status: fail comment (> 7 days old) + recent fail comment (<= 7 days, clean)
    makeIssueNode({
      number: 80,
      comments: {
        totalCount: 1,
        pageInfo: { hasNextPage: false, endCursor: null },
        nodes: [
          { id: 'C_80', updatedAt: '2026-12-20T00:00:00Z', author: { login: 'github-actions[bot]' }, body: '<!-- viewsesh-issue-lint -->\nstatus: fail\n' },
        ],
      },
    }),
    makeIssueNode({
      number: 81,
      comments: {
        totalCount: 1,
        pageInfo: { hasNextPage: false, endCursor: null },
        nodes: [
          { id: 'C_81', updatedAt: '2026-12-28T00:00:00Z', author: { login: 'github-actions[bot]' }, body: '<!-- viewsesh-issue-lint -->\nstatus: fail\n' },
        ],
      },
    }),
  ];

  const ghCalls: Array<readonly string[]> = [];
  let createdMaintenanceBody = '';
  const auditRes = mod.runNetworkAudit({
    repo: 'nobul-tech/viewsesh',
    root,
    nowMs,
    openMaintenanceIssue: true,
    retryDelaysMs: [1, 1],
    execGh: (args) => {
      ghCalls.push(args);
      if (args[0] === 'issue' && args[1] === 'create') {
        const bfIdx = args.indexOf('--body-file');
        assert.ok(bfIdx !== -1 && args[bfIdx + 1] !== undefined, 'maintenance issue must use --body-file');
        createdMaintenanceBody = fs.readFileSync(args[bfIdx + 1], 'utf8');
        return { status: 0, stdout: 'https://github.com/nobul-tech/viewsesh/issues/999\n', stderr: '' };
      }
      // Verify raw -f string flags for owner/name/cursor and -F strictly for integer first.
      const ownerArg = args.find((a) => a.startsWith('owner='));
      if (ownerArg !== undefined) {
        const idx = args.indexOf(ownerArg);
        assert.equal(args[idx - 1], '-f', 'owner must use raw -f flag');
      }
      const query = gqlVar(args, 'query') ?? '';
      const cursor = gqlVar(args, 'cursor');
      if (query.includes('blockedBy(') && query.includes('node(id:')) {
        assert.equal(cursor, 'CUR_BLK_1');
        return {
          status: 0,
          stdout: JSON.stringify({
            data: {
              node: {
                blockedBy: {
                  totalCount: 2,
                  pageInfo: { hasNextPage: false, endCursor: null },
                  nodes: [{ number: 50, state: 'CLOSED', milestone: { title: 'v0.0', dueOn: null } }],
                },
              },
            },
          }),
          stderr: '',
        };
      }
      if (cursor === undefined || cursor === '') {
        return {
          status: 0,
          stdout: JSON.stringify({
            data: {
              repository: {
                issues: {
                  totalCount: page1Issues.length + page2Issues.length,
                  pageInfo: { hasNextPage: true, endCursor: 'PAGE_2' },
                  nodes: page1Issues,
                },
              },
            },
          }),
          stderr: '',
        };
      }
      assert.equal(cursor, 'PAGE_2');
      return {
        status: 0,
        stdout: JSON.stringify({
          data: {
            repository: {
              issues: {
                totalCount: page1Issues.length + page2Issues.length,
                pageInfo: { hasNextPage: false, endCursor: null },
                nodes: page2Issues,
              },
            },
          },
        }),
        stderr: '',
      };
    },
  });

  assert.equal(auditRes.schemaVersion, 1);
  assert.equal(auditRes.status, 'fail');
  assert.equal(auditRes.exitCode, 1);

  // Zero raw untrusted issue titles in JSON findings or maintenance issue body!
  const serializedFindings = JSON.stringify(auditRes.findings);
  assert.equal(serializedFindings.includes('UNTRUSTED_RAW_TITLE_'), false, 'zero raw untrusted titles in audit findings');
  assert.equal(createdMaintenanceBody.includes('UNTRUSTED_RAW_TITLE_'), false, 'zero raw untrusted titles in maintenance issue body');

  // Verify all 11 invariants produced findings carrying issueNumber and ISS-GRP-001.
  const hasIssueFinding = (issueNum: number, pattern: RegExp): boolean =>
    auditRes.findings.some((f) => f.ruleId === 'ISS-GRP-001' && f.issueNumber === issueNum && pattern.test(f.found));

  assert.equal(hasIssueFinding(1, /type|milestone/i), true, 'invariant 1: missing type/milestone on #1');
  assert.equal(hasIssueFinding(2, /closed/i), true, 'invariant 2: open #2 blocked by closed #50 (via nested pagination)');
  assert.equal(
    auditRes.findings.some(
      (f) => f.ruleId === 'ISS-GRP-001' && /cycle/i.test(f.found) && (f.issueNumber === 10 || f.issueNumber === 11 || f.issueNumber === 12),
    ),
    true,
    'invariant 3: dependency cycle 10->11->12->10',
  );
  assert.equal(hasIssueFinding(20, /parent/i), true, 'invariant 4: child #20 blocked by parent #21');
  assert.equal(hasIssueFinding(20, /milestone|inversion/i), true, 'invariant 5a: child/parent milestone inversion on #20');
  assert.equal(hasIssueFinding(40, /milestone|inversion/i), true, 'invariant 5b: blocker milestone inversion on #40');
  assert.equal(
    hasIssueFinding(30, /closed parent|open child/i) || hasIssueFinding(31, /closed parent|open child/i),
    true,
    'invariant 6: closed parent #30 with open child #31',
  );
  assert.equal(hasIssueFinding(40, /dueOn|due date/i), true, 'invariant 7: non-null milestone.dueOn on #40');
  assert.equal(hasIssueFinding(60, /hold|quarantined|superseded|retir/i), true, 'invariant 8: retirable hold #60');
  assert.equal(hasIssueFinding(50, /docs\/plans\/50-closed-plan\.md/i), true, 'invariant 9a: stale plan for closed #50');
  assert.equal(hasIssueFinding(52, /docs\/plans\/999-missing\.md/i), true, 'invariant 9b: nonexistent plan link on #52');
  assert.equal(hasIssueFinding(70, /rfi/i), true, 'invariant 10: stray open rfi label on #70');
  assert.equal(hasIssueFinding(80, /lint comment|7 days|stale/i), true, 'invariant 11: stale viewsesh-issue-lint fail comment on #80');
  assert.equal(hasIssueFinding(81, /lint comment|7 days|stale/i), false, 'recent fail comment on #81 must not flag');

  // Maintenance issue follows REQ-ISS-010(4) format with ZERO due date.
  assert.match(createdMaintenanceBody, /^Audit-Date:\s+\d{4}-\d{2}-\d{2}$/m);
  assert.match(createdMaintenanceBody, /^Findings-Count:\s+\d+$/m);
  assert.match(createdMaintenanceBody, /^Action:\s+\S/m);
  assert.match(createdMaintenanceBody, /^Owner:\s+session commander$/m);
  assert.doesNotMatch(createdMaintenanceBody, /^Due date:/im, 'M4 maintenance issue must have zero due date (D65ce-048)');

  // Truncated nested connection emits REQ-HRN-071 finding naming repo-check maintainer.
  const truncRes = mod.runNetworkAudit({
    repo: 'nobul-tech/viewsesh',
    root,
    nowMs,
    maxPagesPerConn: 1,
    execGh: () => ({
      status: 0,
      stdout: JSON.stringify({
        data: {
          repository: {
            issues: {
              totalCount: 1,
              pageInfo: { hasNextPage: false, endCursor: null },
              nodes: [
                makeIssueNode({
                  number: 90,
                  blockedBy: { totalCount: 150, pageInfo: { hasNextPage: true, endCursor: 'C1' }, nodes: [] },
                }),
              ],
            },
          },
        },
      }),
      stderr: '',
    }),
  });
  assert.equal(truncRes.status, 'fail');
  assert.ok(
    truncRes.findings.some((f) => /REQ-HRN-071/.test(f.found) && /repo-check maintainer/i.test(f.fix) && /npm run audit:issues -- --network/.test(f.retest)),
    `expected REQ-HRN-071 truncation finding: ${JSON.stringify(truncRes.findings)}`,
  );

  // Graph DFS cap overflow (> maxGraphNodes / maxGraphEdges) reports cap overflow with repo-check maintainer.
  const capRes = mod.runNetworkAudit({
    repo: 'nobul-tech/viewsesh',
    root,
    nowMs,
    maxGraphNodes: 2,
    execGh: () => ({
      status: 0,
      stdout: JSON.stringify({
        data: {
          repository: {
            issues: {
              totalCount: 3,
              pageInfo: { hasNextPage: false, endCursor: null },
              nodes: [makeIssueNode({ number: 1 }), makeIssueNode({ number: 2 }), makeIssueNode({ number: 3 })],
            },
          },
        },
      }),
      stderr: '',
    }),
  });
  assert.equal(capRes.status, 'fail');
  assert.ok(
    capRes.findings.some((f) => /cap|10,000|nodes|edges/i.test(f.found) && /repo-check maintainer/i.test(f.fix)),
    `expected graph cap overflow finding: ${JSON.stringify(capRes.findings)}`,
  );

  // Retry bound: succeeds after 2 transient failures (3rd attempt); exits 3 on exhaustion naming session commander.
  let attempts = 0;
  const retryOk = mod.runNetworkAudit({
    repo: 'nobul-tech/viewsesh',
    root,
    nowMs,
    retryDelaysMs: [1, 1],
    execGh: () => {
      attempts += 1;
      if (attempts <= 2) return { status: 1, stdout: '', stderr: 'HTTP 502 Bad Gateway' };
      return {
        status: 0,
        stdout: JSON.stringify({ data: { repository: { issues: { totalCount: 0, pageInfo: { hasNextPage: false, endCursor: null }, nodes: [] } } } }),
        stderr: '',
      };
    },
  });
  assert.equal(attempts, 3);
  assert.equal(retryOk.exitCode, 0);

  let failAttempts = 0;
  const retryFail = mod.runNetworkAudit({
    repo: 'nobul-tech/viewsesh',
    root,
    nowMs,
    retryDelaysMs: [1, 1],
    execGh: () => {
      failAttempts += 1;
      return { status: 1, stdout: '', stderr: 'ETIMEDOUT' };
    },
  });
  assert.equal(failAttempts, 3, 'at most 2 retries = 3 total attempts');
  assert.equal(retryFail.exitCode, 3);
  assert.ok(
    retryFail.findings.some((f) => /session commander/i.test(f.fix) && /npm run audit:issues -- --network/.test(f.retest)),
    `expected exhaustion finding naming session commander: ${JSON.stringify(retryFail.findings)}`,
  );
});

test('REQ-ISS-014 environment: real Node CLI execution of audit:issues -- --network --json against paginated GraphQL stub fixtures', async (t) => {
  await loadAuditIssues();

  // Offline CLI default mode against REPO_ROOT exits 0.
  const offlineCli = spawnSync(process.execPath, [MOD_PATH, '--json'], { cwd: REPO_ROOT, encoding: 'utf8' });
  assert.equal(offlineCli.status, 0, `offline CLI failed: ${offlineCli.stderr}`);
  const offlineJson = JSON.parse(offlineCli.stdout) as { schemaVersion: number; status: string };
  assert.equal(offlineJson.schemaVersion, 1);
  assert.equal(offlineJson.status, 'pass');

  const tmp = makeTempRoot(t);
  const stubDir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-audit-stub-'));
  t.after(() => fs.rmSync(stubDir, { recursive: true, force: true, maxRetries: 5 }));

  // P11-scrubbed GraphQL shape recorded from `gh 2.108.0`:
  // `gh api graphql -H "GraphQL-Features: sub_issues,issue_types" -f owner=nobul-tech -f name=viewsesh -F first=100 -f query=...`
  const page1 = JSON.stringify({
    data: {
      repository: {
        issues: {
          totalCount: 2,
          pageInfo: { hasNextPage: true, endCursor: 'P2' },
          nodes: [
            makeIssueNode({
              number: 101,
              title: 'UNTRUSTED_STUB_TITLE_101',
              labels: { totalCount: 0, nodes: [] },
              blockedBy: {
                totalCount: 1,
                pageInfo: { hasNextPage: false, endCursor: null },
                nodes: [{ number: 102, state: 'OPEN', milestone: { title: 'v0.0', dueOn: null } }],
              },
            }),
          ],
        },
      },
    },
  });
  const page2 = JSON.stringify({
    data: {
      repository: {
        issues: {
          totalCount: 2,
          pageInfo: { hasNextPage: false, endCursor: null },
          nodes: [
            makeIssueNode({
              number: 102,
              title: 'UNTRUSTED_STUB_TITLE_102',
              labels: { totalCount: 0, nodes: [] },
              blockedBy: {
                totalCount: 1,
                pageInfo: { hasNextPage: false, endCursor: null },
                nodes: [{ number: 101, state: 'OPEN', milestone: { title: 'v0.0', dueOn: null } }],
              },
            }),
          ],
        },
      },
    },
  });

  const p1File = path.join(stubDir, 'p1.json');
  const p2File = path.join(stubDir, 'p2.json');
  const callsFile = path.join(stubDir, 'calls.jsonl');
  fs.writeFileSync(p1File, page1, 'utf8');
  fs.writeFileSync(p2File, page2, 'utf8');

  const stubJs = path.join(stubDir, 'gh.mjs');
  fs.writeFileSync(
    stubJs,
    [
      "import fs from 'node:fs';",
      'const args = process.argv.slice(2);',
      'fs.appendFileSync(process.env.STUB_LOG, JSON.stringify(args) + "\\n", "utf8");',
      'const hasP2 = args.some((a) => a === "cursor=P2");',
      'process.stdout.write(fs.readFileSync(hasP2 ? process.env.STUB_P2 : process.env.STUB_P1, "utf8"));',
    ].join('\n'),
    'utf8',
  );
  fs.writeFileSync(path.join(stubDir, 'gh'), `#!/bin/sh\nexec "${process.execPath}" "${stubJs}" "$@"\n`, { mode: 0o755 });
  fs.writeFileSync(path.join(stubDir, 'gh.cmd'), `@echo off\r\n"${process.execPath}" "${stubJs}" %*\r\n`, 'utf8');

  const pathEnv = `${stubDir}${path.delimiter}${process.env.PATH ?? ''}`;
  const env: NodeJS.ProcessEnv = { ...process.env, PATH: pathEnv, STUB_P1: p1File, STUB_P2: p2File, STUB_LOG: callsFile };
  if (process.platform === 'win32') env.Path = pathEnv;

  const netCli = spawnSync(process.execPath, [MOD_PATH, '--network', '--json', '--repo', 'nobul-tech/viewsesh', '--root', tmp], {
    cwd: REPO_ROOT,
    env,
    encoding: 'utf8',
  });
  assert.equal(netCli.status, 1, `expected cycle detection exit 1, got ${netCli.status}: ${netCli.stdout}\n${netCli.stderr}`);
  assert.equal(netCli.stdout.includes('UNTRUSTED_STUB_TITLE_'), false, 'zero raw untrusted titles in CLI JSON');
  const netJson = JSON.parse(netCli.stdout) as { schemaVersion: number; status: string; findings: AuditFinding[] };
  assert.equal(netJson.schemaVersion, 1);
  assert.equal(netJson.status, 'fail');
  assert.ok(netJson.findings.some((f) => f.ruleId === 'ISS-GRP-001' && /cycle/i.test(f.found)));

  const recorded = fs
    .readFileSync(callsFile, 'utf8')
    .trim()
    .split('\n')
    .map((l) => JSON.parse(l) as string[]);
  assert.equal(recorded.length, 2, `expected 2 paginated GraphQL calls; got ${JSON.stringify(recorded)}`);
  for (let i = 0; i < recorded.length; i += 1) {
    const args = recorded[i];
    assert.equal(args[0], 'api');
    assert.equal(args[1], 'graphql');
    const hIdx = args.indexOf('-H');
    assert.ok(hIdx >= 0 && args[hIdx + 1] === 'GraphQL-Features: sub_issues,issue_types', `expected GraphQL-Features header in ${JSON.stringify(args)}`);
    assert.equal(gqlVar(args, 'owner'), 'nobul-tech');
    assert.equal(gqlVar(args, 'name'), 'viewsesh');
    assert.equal(gqlVar(args, 'first'), '100');
    assert.ok((gqlVar(args, 'query') ?? '').includes('repository(owner: $owner, name: $name)'));
  }
  assert.equal(gqlVar(recorded[0], 'cursor'), undefined);
  assert.equal(gqlVar(recorded[1], 'cursor'), 'P2');
});

test('REQ-ISS-014: audit-issues verifies trusted-bot lint comments, reports label truncation and malformed GraphQL nodes, and wires --open-maintenance-issue through default gh', async (t) => {
  const mod = await loadAuditIssues();
  const root = makeTempRoot(t);
  const nowMs = Date.parse('2026-12-29T12:00:00Z');

  // 1) Unit checks: trusted-bot author verification, labels.totalCount truncation, and malformed node notices.
  const unitQueries: string[] = [];
  const unitRes = mod.runNetworkAudit({
    repo: 'nobul-tech/viewsesh',
    root,
    nowMs,
    retryDelaysMs: [1],
    execGh: (args) => {
      const q = gqlVar(args, 'query') ?? '';
      unitQueries.push(q);
      if (q.includes('node(id: $id)')) {
        return {
          status: 0,
          stdout: JSON.stringify({
            data: {
              node: {
                comments: {
                  totalCount: 2,
                  pageInfo: { hasNextPage: false, endCursor: null },
                  nodes: [
                    {
                      id: 'C_86_P2',
                      updatedAt: '2026-12-18T00:00:00Z',
                      author: { login: 'viewsesh-bot[bot]' },
                      body: '<!-- viewsesh-issue-lint -->\nstatus: fail\n',
                    },
                  ],
                },
              },
            },
          }),
          stderr: '',
        };
      }
      return {
        status: 0,
        stdout: JSON.stringify({
          data: {
            repository: {
              issues: {
                totalCount: 6,
                pageInfo: { hasNextPage: false, endCursor: null },
                nodes: [
                  null,
                  { number: 'not-an-integer' },
                  // #85: spoofed non-bot stale marker comment -> MUST NOT trigger stale-lint finding!
                  makeIssueNode({
                    number: 85,
                    labels: { totalCount: 0, nodes: [] },
                    comments: {
                      totalCount: 1,
                      pageInfo: { hasNextPage: false, endCursor: null },
                      nodes: [
                        {
                          id: 'C_85',
                          updatedAt: '2026-12-18T00:00:00Z',
                          author: { login: 'external-attacker' },
                          body: '<!-- viewsesh-issue-lint -->\nstatus: fail\n',
                        },
                      ],
                    },
                  }),
                  // #86: trusted bot stale marker comment on nested page 2 -> MUST trigger stale-lint finding!
                  makeIssueNode({
                    number: 86,
                    labels: { totalCount: 0, nodes: [] },
                    comments: {
                      totalCount: 2,
                      pageInfo: { hasNextPage: true, endCursor: 'CMT_P2' },
                      nodes: [{ id: 'C_86_P1', updatedAt: '2026-12-28T00:00:00Z', author: { login: 'someone' }, body: 'Normal note' }],
                    },
                  }),
                  // #87: truncated labels list (totalCount > nodes.length) -> REQ-HRN-071 finding!
                  makeIssueNode({
                    number: 87,
                    labels: { totalCount: 120, nodes: [{ name: 'structural' }] },
                  }),
                  // #88: malformed label entries -> REQ-HRN-071 notice instead of silent skip!
                  makeIssueNode({
                    number: 88,
                    labels: { totalCount: 3, nodes: [{ name: 'structural' }, null, { name: 42 }] },
                  }),
                ],
              },
            },
          },
        }),
        stderr: '',
      };
    },
  });

  assert.equal(unitQueries.length, 2, 'expected top-level query and nested comments query');
  assert.match(unitQueries[0], /labels\s*\(\s*first:\s*100\s*\)\s*\{\s*totalCount\s+nodes\s*\{\s*name\s*\}\s*\}/);
  assert.match(unitQueries[0], /comments\s*\(\s*first:\s*100\s*\)[^{]*\{[^}]*author\s*\{\s*login\s*\}/);
  assert.match(unitQueries[1], /comments\s*\(\s*first:\s*\$first,\s*after:\s*\$cursor\s*\)[^{]*\{[^}]*author\s*\{\s*login\s*\}/);
  assert.equal(unitQueries[0].includes('\n'), false, 'top-level GraphQL query must be compact single-line for cross-platform safety');
  assert.equal(unitQueries[1].includes('\n'), false, 'nested GraphQL query must be compact single-line for cross-platform safety');

  assert.equal(
    unitRes.findings.some((f) => f.issueNumber === 85 && /stale/i.test(f.found)),
    false,
    `spoofed non-bot marker on #85 must NOT raise stale-lint finding: ${JSON.stringify(unitRes.findings)}`,
  );
  assert.equal(
    unitRes.findings.some((f) => f.issueNumber === 86 && /stale/i.test(f.found)),
    true,
    `trusted-bot marker on #86 must raise stale-lint finding: ${JSON.stringify(unitRes.findings)}`,
  );
  assert.equal(
    unitRes.findings.some((f) => f.issueNumber === 87 && /REQ-HRN-071/.test(f.found) && /labels/i.test(f.found) && /repo-check maintainer/i.test(f.fix)),
    true,
    `truncated labels on #87 must report REQ-HRN-071 finding: ${JSON.stringify(unitRes.findings)}`,
  );
  assert.equal(
    unitRes.findings.some((f) => /REQ-HRN-071/.test(f.found) && /malformed/i.test(f.found) && /issue/i.test(f.found) && /repo-check maintainer/i.test(f.fix)),
    true,
    `malformed top-level issue nodes must emit REQ-HRN-071 notice: ${JSON.stringify(unitRes.findings)}`,
  );
  assert.equal(
    unitRes.findings.some((f) => f.issueNumber === 88 && /REQ-HRN-071/.test(f.found) && /malformed/i.test(f.found) && /label/i.test(f.found)),
    true,
    `malformed label nodes on #88 must emit REQ-HRN-071 notice: ${JSON.stringify(unitRes.findings)}`,
  );

  // 2) Cross-platform default spawnSync('gh', ...) wiring for --open-maintenance-issue (create AND edit).
  const stubDir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-audit-maint-gh-'));
  t.after(() => fs.rmSync(stubDir, { recursive: true, force: true, maxRetries: 5 }));
  const stubJs = path.join(stubDir, 'fake-gh.mjs');
  const logFile = path.join(stubDir, 'gh-calls.jsonl');
  const gqlFile = path.join(stubDir, 'gql-reply.json');

  fs.writeFileSync(
    stubJs,
    [
      "import fs from 'node:fs';",
      'const args = process.argv.slice(2);',
      'const bfIdx = args.indexOf("--body-file");',
      'const bodyFile = bfIdx >= 0 ? args[bfIdx + 1] : null;',
      'const bodyExists = bodyFile ? fs.existsSync(bodyFile) : false;',
      'const bodyContent = bodyExists ? fs.readFileSync(bodyFile, "utf8") : "";',
      'fs.appendFileSync(process.env.FAKE_GH_LOG, JSON.stringify({ args, bodyFile, bodyExists, bodyContent }) + "\\n", "utf8");',
      'if (args[0] === "api" && args[1] === "graphql") {',
      '  process.stdout.write(fs.readFileSync(process.env.FAKE_GH_GQL, "utf8"));',
      '} else {',
      '  process.stdout.write("https://github.com/nobul-tech/viewsesh/issues/300\\n");',
      '}',
    ].join('\n'),
    'utf8',
  );
  fs.writeFileSync(path.join(stubDir, 'gh'), `#!/bin/sh\nexec "${process.execPath}" "${stubJs}" "$@"\n`, { mode: 0o755 });
  fs.writeFileSync(path.join(stubDir, 'gh.cmd'), `@echo off\r\n"${process.execPath}" "${stubJs}" %*\r\n`, 'utf8');

  const pathEnv = `${stubDir}${path.delimiter}${process.env.PATH ?? ''}`;
  const runMaint = (nodes: unknown[]) => {
    fs.writeFileSync(logFile, '', 'utf8');
    // P11-scrubbed GraphQL shape recorded from `gh 2.108.0`:
    // `gh api graphql -H "GraphQL-Features: sub_issues,issue_types" -f owner=nobul-tech -f name=viewsesh -F first=100 -f query=...`
    fs.writeFileSync(
      gqlFile,
      JSON.stringify({
        data: { repository: { issues: { totalCount: nodes.length, pageInfo: { hasNextPage: false, endCursor: null }, nodes } } },
      }),
      'utf8',
    );
    const env: NodeJS.ProcessEnv = { ...process.env, PATH: pathEnv, FAKE_GH_LOG: logFile, FAKE_GH_GQL: gqlFile };
    if (process.platform === 'win32') env.Path = pathEnv;
    const res = spawnSync(process.execPath, [MOD_PATH, '--network', '--json', '--open-maintenance-issue', '--repo', 'nobul-tech/viewsesh', '--root', root], {
      cwd: REPO_ROOT,
      env,
      encoding: 'utf8',
    });
    assert.equal(res.status, 1, `expected audit exit 1 with findings; stderr=${res.stderr}`);
    return fs
      .readFileSync(logFile, 'utf8')
      .trim()
      .split('\n')
      .map((l) => JSON.parse(l) as { args: string[]; bodyFile: string | null; bodyExists: boolean; bodyContent: string });
  };

  // Create path (no open maintenance issue).
  const createCalls = runMaint([makeIssueNode({ number: 91, issueType: null, labels: { totalCount: 0, nodes: [] } })]);
  assert.equal(createCalls.length, 2, `expected graphql + issue create; got ${JSON.stringify(createCalls)}`);
  const createRec = createCalls[1];
  assert.equal(createRec.args[0], 'issue');
  assert.equal(createRec.args[1], 'create');
  assert.equal(createRec.args[createRec.args.indexOf('--repo') + 1], 'nobul-tech/viewsesh');
  assert.equal(createRec.args[createRec.args.indexOf('--type') + 1], 'Task');
  assert.equal(createRec.args[createRec.args.indexOf('--milestone') + 1], 'v0.0');
  assert.equal(createRec.args[createRec.args.indexOf('--label') + 1], 'automated');
  assert.equal(createRec.args[createRec.args.indexOf('--title') + 1], 'Repository maintenance due');
  assert.equal(createRec.bodyExists, true, 'temp maintenance body file must exist during gh issue create');
  assert.match(createRec.bodyContent, /^Audit-Date:\s+\d{4}-\d{2}-\d{2}/m);
  assert.equal(createRec.bodyContent.includes('UNTRUSTED_RAW_TITLE_'), false);
  assert.equal(createRec.bodyFile !== null && fs.existsSync(createRec.bodyFile), false, 'temp body file must be deleted after gh issue create');

  // Edit path (existing open maintenance issue #300).
  const editCalls = runMaint([
    makeIssueNode({ number: 91, issueType: null, labels: { totalCount: 0, nodes: [] } }),
    makeIssueNode({
      number: 300,
      title: 'Repository maintenance due',
      labels: { totalCount: 1, nodes: [{ name: 'automated' }] },
    }),
  ]);
  assert.equal(editCalls.length, 2, `expected graphql + issue edit; got ${JSON.stringify(editCalls)}`);
  const editRec = editCalls[1];
  assert.equal(editRec.args[0], 'issue');
  assert.equal(editRec.args[1], 'edit');
  assert.equal(editRec.args[2], '300');
  assert.equal(editRec.args[editRec.args.indexOf('--repo') + 1], 'nobul-tech/viewsesh');
  assert.equal(editRec.bodyExists, true, 'temp maintenance body file must exist during gh issue edit');
  assert.equal(editRec.bodyFile !== null && fs.existsSync(editRec.bodyFile), false, 'temp body file must be deleted after gh issue edit');
});

test('REQ-ISS-014: audit-issues reports REQ-HRN-071 findings for malformed or non-array nested GraphQL nodes and malformed parent refs', async (t) => {
  const mod = await loadAuditIssues();
  const root = makeTempRoot(t);
  const nowMs = Date.parse('2026-12-29T12:00:00Z');

  const res = mod.runNetworkAudit({
    repo: 'nobul-tech/viewsesh',
    root,
    nowMs,
    retryDelaysMs: [1],
    execGh: () => ({
      status: 0,
      stdout: JSON.stringify({
        data: {
          repository: {
            issues: {
              totalCount: 6,
              pageInfo: { hasNextPage: false, endCursor: null },
              nodes: [
                // #201: malformed nodes in blockedBy (null + non-integer number).
                makeIssueNode({
                  number: 201,
                  labels: { totalCount: 0, nodes: [] },
                  blockedBy: {
                    totalCount: 3,
                    pageInfo: { hasNextPage: false, endCursor: null },
                    nodes: [{ number: 202, state: 'OPEN', milestone: { title: 'v0.0', dueOn: null } }, null, { number: 'bad' }],
                  },
                }),
                // #202: malformed node in blocking (string entry).
                makeIssueNode({
                  number: 202,
                  labels: { totalCount: 0, nodes: [] },
                  blocking: {
                    totalCount: 2,
                    pageInfo: { hasNextPage: false, endCursor: null },
                    nodes: [{ number: 201, state: 'OPEN', milestone: { title: 'v0.0', dueOn: null } }, 'invalid-blocking-node'],
                  },
                }),
                // #203: malformed node in subIssues (number <= 0).
                makeIssueNode({
                  number: 203,
                  labels: { totalCount: 0, nodes: [] },
                  subIssues: {
                    totalCount: 2,
                    pageInfo: { hasNextPage: false, endCursor: null },
                    nodes: [{ number: 204, state: 'OPEN', milestone: { title: 'v0.0', dueOn: null } }, { number: 0 }],
                  },
                }),
                // #204: malformed node in comments (null entry).
                makeIssueNode({
                  number: 204,
                  labels: { totalCount: 0, nodes: [] },
                  parent: { number: 203, state: 'OPEN', milestone: { title: 'v0.0', dueOn: null } },
                  comments: {
                    totalCount: 2,
                    pageInfo: { hasNextPage: false, endCursor: null },
                    nodes: [
                      {
                        id: 'C_204',
                        updatedAt: '2026-12-28T00:00:00Z',
                        author: { login: 'nobul-jose' },
                        body: 'Clean note',
                      },
                      null,
                    ],
                  },
                }),
                // #205: non-array nodes field inside nested blockedBy connection.
                makeIssueNode({
                  number: 205,
                  labels: { totalCount: 0, nodes: [] },
                  blockedBy: {
                    totalCount: 1,
                    pageInfo: { hasNextPage: false, endCursor: null },
                    nodes: { unexpected: 'not-an-array' },
                  },
                }),
                // #206: non-null malformed parent object.
                makeIssueNode({
                  number: 206,
                  labels: { totalCount: 0, nodes: [] },
                  parent: { number: 'not-a-number', title: 'UNTRUSTED_PARENT_SENTINEL' },
                }),
              ],
            },
          },
        },
      }),
      stderr: '',
    }),
  });

  assert.equal(res.status, 'fail', 'malformed nested/parent GraphQL nodes must fail the audit');
  assert.equal(res.exitCode, 1, 'malformed nested/parent GraphQL nodes must return exitCode 1');

  const serialized = JSON.stringify(res.findings);
  assert.equal(serialized.includes('UNTRUSTED_RAW_TITLE_'), false, 'zero raw issue title echo in findings');
  assert.equal(serialized.includes('UNTRUSTED_PARENT_SENTINEL'), false, 'zero raw parent title echo in findings');

  const expectFinding = (issueNumber: number, connRe: RegExp, detailRe: RegExp, label: string): void => {
    assert.equal(
      res.findings.some(
        (f) =>
          f.issueNumber === issueNumber &&
          /REQ-HRN-071/.test(f.found) &&
          connRe.test(f.found) &&
          detailRe.test(f.found) &&
          /repo-check maintainer/i.test(f.fix) &&
          /npm run audit:issues -- --network/.test(f.retest),
      ),
      true,
      `expected REQ-HRN-071 finding for ${label} on #${issueNumber}; got ${serialized}`,
    );
  };

  expectFinding(201, /blockedBy/i, /malformed|skipped/i, 'malformed blockedBy nodes');
  expectFinding(202, /blocking/i, /malformed|skipped/i, 'malformed blocking node');
  expectFinding(203, /subIssues/i, /malformed|skipped/i, 'malformed subIssues node');
  expectFinding(204, /comments/i, /malformed|skipped/i, 'malformed comments node');
  expectFinding(205, /blockedBy/i, /nodes|non-array|array|malformed/i, 'non-array blockedBy.nodes');
  expectFinding(206, /parent/i, /malformed|invalid|skipped/i, 'malformed raw.parent');

  // Paired positive control: clean nested connections and null/valid parent produce zero REQ-HRN-071 findings.
  const cleanRes = mod.runNetworkAudit({
    repo: 'nobul-tech/viewsesh',
    root,
    nowMs,
    retryDelaysMs: [1],
    execGh: () => ({
      status: 0,
      stdout: JSON.stringify({
        data: {
          repository: {
            issues: {
              totalCount: 3,
              pageInfo: { hasNextPage: false, endCursor: null },
              nodes: [
                makeIssueNode({
                  number: 210,
                  labels: { totalCount: 0, nodes: [] },
                  subIssues: {
                    totalCount: 1,
                    pageInfo: { hasNextPage: false, endCursor: null },
                    nodes: [{ number: 211, state: 'OPEN', milestone: { title: 'v0.0', dueOn: null } }],
                  },
                  blockedBy: {
                    totalCount: 1,
                    pageInfo: { hasNextPage: false, endCursor: null },
                    nodes: [{ number: 212, state: 'OPEN', milestone: { title: 'v0.0', dueOn: null } }],
                  },
                }),
                makeIssueNode({
                  number: 211,
                  labels: { totalCount: 0, nodes: [] },
                  parent: { number: 210, state: 'OPEN', milestone: { title: 'v0.0', dueOn: null } },
                }),
                makeIssueNode({
                  number: 212,
                  labels: { totalCount: 0, nodes: [] },
                  blocking: {
                    totalCount: 1,
                    pageInfo: { hasNextPage: false, endCursor: null },
                    nodes: [{ number: 210, state: 'OPEN', milestone: { title: 'v0.0', dueOn: null } }],
                  },
                }),
              ],
            },
          },
        },
      }),
      stderr: '',
    }),
  });
  assert.equal(cleanRes.status, 'pass', `clean audit must pass: ${JSON.stringify(cleanRes.findings)}`);
  assert.deepEqual(cleanRes.findings, []);
});

test('REQ-ISS-014: audit-issues reports REQ-HRN-071 finding when nested connection hasNextPage is false but loaded items are fewer than totalCount', async (t) => {
  const mod = await loadAuditIssues();
  const root = makeTempRoot(t);
  const nowMs = Date.parse('2026-12-29T12:00:00Z');

  const shortfallRes = mod.runNetworkAudit({
    repo: 'nobul-tech/viewsesh',
    root,
    nowMs,
    retryDelaysMs: [1],
    execGh: () => ({
      status: 0,
      stdout: JSON.stringify({
        data: {
          repository: {
            issues: {
              totalCount: 2,
              pageInfo: { hasNextPage: false, endCursor: null },
              nodes: [
                makeIssueNode({
                  number: 220,
                  labels: { totalCount: 0, nodes: [] },
                  blockedBy: {
                    totalCount: 3,
                    pageInfo: { hasNextPage: false, endCursor: null },
                    nodes: [{ number: 221, state: 'OPEN', milestone: { title: 'v0.0', dueOn: null } }],
                  },
                }),
                makeIssueNode({
                  number: 221,
                  labels: { totalCount: 0, nodes: [] },
                  blocking: {
                    totalCount: 1,
                    pageInfo: { hasNextPage: false, endCursor: null },
                    nodes: [{ number: 220, state: 'OPEN', milestone: { title: 'v0.0', dueOn: null } }],
                  },
                }),
              ],
            },
          },
        },
      }),
      stderr: '',
    }),
  });

  assert.equal(shortfallRes.status, 'fail', 'nested totalCount shortfall must fail the audit');
  assert.equal(shortfallRes.exitCode, 1, 'nested totalCount shortfall must return exitCode 1');
  assert.equal(
    shortfallRes.findings.some(
      (f) =>
        f.issueNumber === 220 &&
        /REQ-HRN-071/.test(f.found) &&
        /blockedBy/i.test(f.found) &&
        /1\/3|truncated|shortfall|omitted/i.test(f.found) &&
        /repo-check maintainer/i.test(f.fix) &&
        /npm run audit:issues -- --network/.test(f.retest),
    ),
    true,
    `expected REQ-HRN-071 nested totalCount shortfall finding on #220; got ${JSON.stringify(shortfallRes.findings)}`,
  );

  // Paired positive control: matching totalCount === nodes.length with hasNextPage: false emits zero findings.
  const exactRes = mod.runNetworkAudit({
    repo: 'nobul-tech/viewsesh',
    root,
    nowMs,
    retryDelaysMs: [1],
    execGh: () => ({
      status: 0,
      stdout: JSON.stringify({
        data: {
          repository: {
            issues: {
              totalCount: 2,
              pageInfo: { hasNextPage: false, endCursor: null },
              nodes: [
                makeIssueNode({
                  number: 220,
                  labels: { totalCount: 0, nodes: [] },
                  blockedBy: {
                    totalCount: 1,
                    pageInfo: { hasNextPage: false, endCursor: null },
                    nodes: [{ number: 221, state: 'OPEN', milestone: { title: 'v0.0', dueOn: null } }],
                  },
                }),
                makeIssueNode({
                  number: 221,
                  labels: { totalCount: 0, nodes: [] },
                  blocking: {
                    totalCount: 1,
                    pageInfo: { hasNextPage: false, endCursor: null },
                    nodes: [{ number: 220, state: 'OPEN', milestone: { title: 'v0.0', dueOn: null } }],
                  },
                }),
              ],
            },
          },
        },
      }),
      stderr: '',
    }),
  });
  assert.equal(exactRes.status, 'pass', `exact totalCount control must pass: ${JSON.stringify(exactRes.findings)}`);
  assert.deepEqual(exactRes.findings, []);
});

test('REQ-ISS-014: audit-issues --network reports non-array repository.issues.nodes, top-level hasNextPage=false shortfall, empty top-level endCursor, malformed labels/labels.nodes, and non-object initialConn', async (t) => {
  const mod = await loadAuditIssues();
  const root = makeTempRoot(t);
  const nowMs = Date.parse('2026-12-29T12:00:00Z');

  const topNodesMarker = 'UNTRUSTED_TOP_NODES_MARKER_901';
  const topNodesSecret = [topNodesMarker, '_', 'gh', 'p_', '0123456789abcdef01234567'].join('');
  const labelsMarker = 'UNTRUSTED_RAW_LABELS_MARKER_902';
  const labelsSecret = [labelsMarker, '_', 'gh', 'p_', '11223344556677889900abcd'].join('');
  const labelNodesMarker = 'UNTRUSTED_LABEL_NODES_MARKER_903';
  const labelNodesSecret = [labelNodesMarker, '_', 'gh', 'p_', '22334455667788990011bcde'].join('');
  const connMarker = 'UNTRUSTED_CONN_WRAPPER_MARKER_904';
  const connSecret = [connMarker, '_', 'gh', 'p_', '33445566778899001122cdef'].join('');

  // Case 1: non-array top-level repository.issues.nodes (null and dynamic planted string).
  for (const [label, badNodes] of [
    ['null repository.issues.nodes', null],
    ['string repository.issues.nodes', topNodesSecret],
  ] as const) {
    const res = mod.runNetworkAudit({
      repo: 'nobul-tech/viewsesh',
      root,
      nowMs,
      retryDelaysMs: [1],
      execGh: () => ({
        status: 0,
        stdout: JSON.stringify({
          data: {
            repository: {
              issues: {
                totalCount: 0,
                pageInfo: { hasNextPage: false, endCursor: null },
                nodes: badNodes,
              },
            },
          },
        }),
        stderr: '',
      }),
    });
    const serialized = JSON.stringify(res.findings);
    assert.equal(res.status, 'fail', `${label}: must fail audit; got ${serialized}`);
    assert.equal(res.exitCode, 1, `${label}: must return exitCode 1`);
    assert.equal(
      res.findings.some(
        (f) =>
          /REQ-HRN-071/.test(f.found) &&
          /repository\.issues\.nodes/.test(f.found) &&
          /non-array|non-object|malformed/i.test(f.found) &&
          /repo-check maintainer/i.test(f.fix) &&
          /npm run audit:issues -- --network/.test(f.retest),
      ),
      true,
      `${label}: expected REQ-HRN-071 finding naming repository.issues.nodes with rejection reason; got ${serialized}`,
    );
    assert.equal(serialized.includes(topNodesMarker), false, `${label}: zero-echo violated (marker)`);
    assert.equal(serialized.includes(topNodesSecret), false, `${label}: zero-echo violated (secret)`);
  }

  // Case 2: top-level hasNextPage=false shortfall (totalCount: 5, nodes: [1 valid issue]).
  const topShortfall = mod.runNetworkAudit({
    repo: 'nobul-tech/viewsesh',
    root,
    nowMs,
    retryDelaysMs: [1],
    execGh: () => ({
      status: 0,
      stdout: JSON.stringify({
        data: {
          repository: {
            issues: {
              totalCount: 5,
              pageInfo: { hasNextPage: false, endCursor: null },
              nodes: [makeIssueNode({ number: 301, labels: { totalCount: 0, nodes: [] } })],
            },
          },
        },
      }),
      stderr: '',
    }),
  });
  assert.equal(topShortfall.status, 'fail', 'top-level hasNextPage=false shortfall must fail');
  assert.equal(topShortfall.exitCode, 1);
  assert.equal(
    topShortfall.findings.some(
      (f) =>
        /REQ-HRN-071/.test(f.found) &&
        /\b1\/5\b/.test(f.found) &&
        /hasNextPage=false/.test(f.found) &&
        /repo-check maintainer/i.test(f.fix) &&
        /npm run audit:issues -- --network/.test(f.retest),
    ),
    true,
    `expected REQ-HRN-071 top-level shortfall 1/5 with hasNextPage=false; got ${JSON.stringify(topShortfall.findings)}`,
  );

  // Case 3: top-level hasNextPage: true with empty endCursor ('') must stop after 1 call and report REQ-HRN-071.
  let emptyCursorCalls = 0;
  const emptyCursorRes = mod.runNetworkAudit({
    repo: 'nobul-tech/viewsesh',
    root,
    nowMs,
    maxPagesPerConn: 5,
    retryDelaysMs: [1],
    execGh: () => {
      emptyCursorCalls += 1;
      return {
        status: 0,
        stdout: JSON.stringify({
          data: {
            repository: {
              issues: {
                totalCount: 3,
                pageInfo: { hasNextPage: true, endCursor: '' },
                nodes: [makeIssueNode({ number: 302, labels: { totalCount: 0, nodes: [] } })],
              },
            },
          },
        }),
        stderr: '',
      };
    },
  });
  assert.equal(emptyCursorCalls, 1, `empty top-level endCursor must not loop/re-query; called ${emptyCursorCalls} times`);
  assert.equal(emptyCursorRes.status, 'fail');
  assert.equal(emptyCursorRes.exitCode, 1);
  assert.equal(
    emptyCursorRes.findings.some(
      (f) =>
        /REQ-HRN-071/.test(f.found) &&
        /truncated|endCursor|1\/3/i.test(f.found) &&
        /repo-check maintainer/i.test(f.fix) &&
        /npm run audit:issues -- --network/.test(f.retest),
    ),
    true,
    `expected REQ-HRN-071 finding with truncation/endCursor reason on empty top-level endCursor; got ${JSON.stringify(emptyCursorRes.findings)}`,
  );

  // Case 4a: non-null non-object raw.labels (planted string, no totalCount).
  const badLabelsWrapper = mod.runNetworkAudit({
    repo: 'nobul-tech/viewsesh',
    root,
    nowMs,
    retryDelaysMs: [1],
    execGh: () => ({
      status: 0,
      stdout: JSON.stringify({
        data: {
          repository: {
            issues: {
              totalCount: 1,
              pageInfo: { hasNextPage: false, endCursor: null },
              nodes: [makeIssueNode({ number: 304, labels: labelsSecret })],
            },
          },
        },
      }),
      stderr: '',
    }),
  });
  const badLabelsSer = JSON.stringify(badLabelsWrapper.findings);
  assert.equal(badLabelsWrapper.status, 'fail', 'non-object raw.labels must fail audit');
  assert.equal(badLabelsWrapper.exitCode, 1);
  assert.equal(
    badLabelsWrapper.findings.some(
      (f) =>
        f.issueNumber === 304 &&
        /REQ-HRN-071/.test(f.found) &&
        /\blabels\b/i.test(f.found) &&
        /non-array|non-object|malformed/i.test(f.found) &&
        /#304\b/.test(f.found) &&
        /repo-check maintainer/i.test(f.fix) &&
        /npm run audit:issues -- --network/.test(f.retest),
    ),
    true,
    `expected REQ-HRN-071 finding with rejection reason for non-object raw.labels on #304; got ${badLabelsSer}`,
  );
  assert.equal(badLabelsSer.includes(labelsMarker), false, 'non-object raw.labels zero-echo violated (marker)');
  assert.equal(badLabelsSer.includes(labelsSecret), false, 'non-object raw.labels zero-echo violated (secret)');

  // Case 4b: object raw.labels with non-array labels.nodes (null and object, no totalCount) verified individually.
  for (const [label, issueNum, badLabelNodes] of [
    ['null labels.nodes', 305, null],
    ['object labels.nodes', 306, { bad: labelNodesSecret }],
  ] as const) {
    const res = mod.runNetworkAudit({
      repo: 'nobul-tech/viewsesh',
      root,
      nowMs,
      retryDelaysMs: [1],
      execGh: () => ({
        status: 0,
        stdout: JSON.stringify({
          data: {
            repository: {
              issues: {
                totalCount: 1,
                pageInfo: { hasNextPage: false, endCursor: null },
                nodes: [makeIssueNode({ number: issueNum, labels: { nodes: badLabelNodes } })],
              },
            },
          },
        }),
        stderr: '',
      }),
    });
    const ser = JSON.stringify(res.findings);
    assert.equal(res.status, 'fail', `${label}: must fail audit; got ${ser}`);
    assert.equal(res.exitCode, 1, `${label}: must return exitCode 1`);
    assert.equal(
      res.findings.some(
        (f) =>
          f.issueNumber === issueNum &&
          /REQ-HRN-071/.test(f.found) &&
          /\blabels\b/i.test(f.found) &&
          /non-array|non-object|malformed/i.test(f.found) &&
          new RegExp(`#${issueNum}\\b`).test(f.found) &&
          /repo-check maintainer/i.test(f.fix) &&
          /npm run audit:issues -- --network/.test(f.retest),
      ),
      true,
      `${label}: expected REQ-HRN-071 finding naming labels and #${issueNum} with rejection reason; got ${ser}`,
    );
    assert.equal(ser.includes(labelNodesMarker), false, `${label}: zero-echo violated (marker)`);
    assert.equal(ser.includes(labelNodesSecret), false, `${label}: zero-echo violated (secret)`);
  }

  // Case 5: non-null non-undefined non-object initialConn on nested connections (blockedBy and subIssues) emit separate findings.
  const badInitialConn = mod.runNetworkAudit({
    repo: 'nobul-tech/viewsesh',
    root,
    nowMs,
    retryDelaysMs: [1],
    execGh: () => ({
      status: 0,
      stdout: JSON.stringify({
        data: {
          repository: {
            issues: {
              totalCount: 1,
              pageInfo: { hasNextPage: false, endCursor: null },
              nodes: [
                makeIssueNode({
                  number: 307,
                  labels: { totalCount: 0, nodes: [] },
                  blockedBy: connSecret,
                  subIssues: 42,
                }),
              ],
            },
          },
        },
      }),
      stderr: '',
    }),
  });
  const badConnSer = JSON.stringify(badInitialConn.findings);
  assert.equal(badInitialConn.status, 'fail', 'non-object nested initialConn must fail audit');
  assert.equal(badInitialConn.exitCode, 1);
  const blockedByFinding = badInitialConn.findings.find(
    (f) =>
      f.issueNumber === 307 &&
      /REQ-HRN-071/.test(f.found) &&
      /\bblockedBy\b/.test(f.found) &&
      !/\bsubIssues\b/.test(f.found) &&
      /non-array|non-object|malformed/i.test(f.found) &&
      /repo-check maintainer/i.test(f.fix) &&
      /npm run audit:issues -- --network/.test(f.retest),
  );
  const subIssuesFinding = badInitialConn.findings.find(
    (f) =>
      f.issueNumber === 307 &&
      /REQ-HRN-071/.test(f.found) &&
      /\bsubIssues\b/.test(f.found) &&
      !/\bblockedBy\b/.test(f.found) &&
      /non-array|non-object|malformed/i.test(f.found) &&
      /repo-check maintainer/i.test(f.fix) &&
      /npm run audit:issues -- --network/.test(f.retest),
  );
  assert.ok(blockedByFinding, `expected dedicated REQ-HRN-071 finding for non-object blockedBy on #307; got ${badConnSer}`);
  assert.ok(subIssuesFinding, `expected dedicated REQ-HRN-071 finding for non-object subIssues on #307; got ${badConnSer}`);
  assert.notStrictEqual(blockedByFinding, subIssuesFinding, 'blockedBy and subIssues must be reported as separate findings');
  assert.equal(badConnSer.includes(connMarker), false, 'non-object initialConn zero-echo violated (marker)');
  assert.equal(badConnSer.includes(connSecret), false, 'non-object initialConn zero-echo violated (secret)');

  // Paired positive clean control: valid repository.issues, valid labels, null/undefined optional connections pass cleanly.
  const cleanRes = mod.runNetworkAudit({
    repo: 'nobul-tech/viewsesh',
    root,
    nowMs,
    retryDelaysMs: [1],
    execGh: () => ({
      status: 0,
      stdout: JSON.stringify({
        data: {
          repository: {
            issues: {
              totalCount: 1,
              pageInfo: { hasNextPage: false, endCursor: null },
              nodes: [
                makeIssueNode({
                  number: 310,
                  labels: { totalCount: 0, nodes: [] },
                  blockedBy: null,
                  subIssues: undefined,
                }),
              ],
            },
          },
        },
      }),
      stderr: '',
    }),
  });
  assert.equal(cleanRes.status, 'pass', `clean control must pass: ${JSON.stringify(cleanRes.findings)}`);
  assert.equal(cleanRes.exitCode, 0);
  assert.deepEqual(cleanRes.findings, []);
});
