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
        nodes: [{ id: 'C_80', updatedAt: '2026-12-20T00:00:00Z', body: '<!-- viewsesh-issue-lint -->\nstatus: fail\n' }],
      },
    }),
    makeIssueNode({
      number: 81,
      comments: {
        totalCount: 1,
        pageInfo: { hasNextPage: false, endCursor: null },
        nodes: [{ id: 'C_81', updatedAt: '2026-12-28T00:00:00Z', body: '<!-- viewsesh-issue-lint -->\nstatus: fail\n' }],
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

  if (process.platform === 'win32') return;

  const tmp = makeTempRoot(t);
  const stubDir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-audit-stub-'));
  t.after(() => fs.rmSync(stubDir, { recursive: true, force: true, maxRetries: 5 }));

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
  fs.writeFileSync(p1File, page1, 'utf8');
  fs.writeFileSync(p2File, page2, 'utf8');

  const stubJs = path.join(stubDir, 'gh.mjs');
  fs.writeFileSync(
    stubJs,
    [
      "import fs from 'node:fs';",
      'const hasP2 = process.argv.some((a) => a === "cursor=P2");',
      'process.stdout.write(fs.readFileSync(hasP2 ? process.env.STUB_P2 : process.env.STUB_P1, "utf8"));',
    ].join('\n'),
    'utf8',
  );
  const stubGh = path.join(stubDir, 'gh');
  fs.writeFileSync(stubGh, `#!/bin/sh\nexec "${process.execPath}" "${stubJs}" "$@"\n`, { mode: 0o755 });

  const netCli = spawnSync(process.execPath, [MOD_PATH, '--network', '--json', '--repo', 'nobul-tech/viewsesh', '--root', tmp], {
    cwd: REPO_ROOT,
    env: { ...process.env, PATH: `${stubDir}${path.delimiter}${process.env.PATH ?? ''}`, STUB_P1: p1File, STUB_P2: p2File },
    encoding: 'utf8',
  });
  assert.equal(netCli.status, 1, `expected cycle detection exit 1, got ${netCli.status}: ${netCli.stdout}\n${netCli.stderr}`);
  assert.equal(netCli.stdout.includes('UNTRUSTED_STUB_TITLE_'), false, 'zero raw untrusted titles in CLI JSON');
  const netJson = JSON.parse(netCli.stdout) as { schemaVersion: number; status: string; findings: AuditFinding[] };
  assert.equal(netJson.schemaVersion, 1);
  assert.equal(netJson.status, 'fail');
  assert.ok(netJson.findings.some((f) => f.ruleId === 'ISS-GRP-001' && /cycle/i.test(f.found)));
});
