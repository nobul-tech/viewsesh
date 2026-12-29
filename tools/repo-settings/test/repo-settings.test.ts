// Unit tests for @viewsesh/repo-settings (RFC-0008 REQ-BLD-056, 057, 058, 116).

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import {
  type ApiResponse,
  applyRepoSettings,
  checkHarnessReleaseDenies,
  checkRepoSettings,
  type GitHubApiClient,
  type HttpMethod,
  parseGitRemoteRepo,
  parseHttpResponse,
  runCli,
  validateCommittedConfig,
} from '../src/repo-settings.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const REPO = 'nobul-tech/viewsesh';

type RecordedCall = { method: HttpMethod; apiPath: string; body?: unknown };
type StatusRule = { type: string; parameters?: { required_status_checks?: Array<{ context: string; integration_id: number }> } };
type FixtureState = {
  rulesets: Array<Record<string, unknown> & { id: number; name: string; target: string; enforcement: string }>;
  repository: Record<string, unknown>;
  security: { vulnerability_alerts: boolean; private_vulnerability_reporting: boolean; immutable_releases: boolean };
  actions: { default_workflow_permissions: string; can_approve_pull_request_reviews: boolean; fork_pr_contributor_approval_policy: string };
  labels: Array<{ name: string; color: string; description: string }>;
  releaseEnv: Record<string, unknown> | null;
};

function createMatchingState(): FixtureState {
  const statusChecks = ['ci-ok', 'pr-ok', 'codeql (javascript-typescript)', 'codeql (actions)'].map((context) => ({ context, integration_id: 15368 }));
  return {
    rulesets: [
      {
        id: 29378071,
        name: 'main',
        target: 'branch',
        enforcement: 'active',
        conditions: { ref_name: { include: ['~DEFAULT_BRANCH'], exclude: [] } },
        bypass_actors: [],
        rules: [
          { type: 'deletion' },
          { type: 'non_fast_forward' },
          { type: 'required_linear_history' },
          {
            type: 'pull_request',
            parameters: {
              required_approving_review_count: 0,
              dismiss_stale_reviews_on_push: false,
              require_code_owner_review: false,
              require_last_push_approval: false,
              required_review_thread_resolution: true,
              allowed_merge_methods: ['squash'],
            },
          },
          {
            type: 'required_status_checks',
            parameters: { strict_required_status_checks_policy: false, do_not_enforce_on_create: false, required_status_checks: statusChecks },
          },
        ],
      },
      {
        id: 29378215,
        name: 'v* tags',
        target: 'tag',
        enforcement: 'active',
        conditions: { ref_name: { include: ['refs/tags/v*'], exclude: [] } },
        bypass_actors: [{ actor_id: 6185870, actor_type: 'Integration', bypass_mode: 'always' }],
        rules: [{ type: 'creation' }, { type: 'update' }, { type: 'deletion' }],
      },
    ],
    repository: {
      allow_squash_merge: true,
      allow_merge_commit: false,
      allow_rebase_merge: false,
      squash_merge_commit_title: 'PR_TITLE',
      squash_merge_commit_message: 'COMMIT_MESSAGES',
      delete_branch_on_merge: true,
      has_wiki: false,
      has_discussions: true,
      security_and_analysis: {
        secret_scanning: { status: 'enabled' },
        secret_scanning_push_protection: { status: 'enabled' },
        dependabot_security_updates: { status: 'enabled' },
      },
    },
    security: { vulnerability_alerts: true, private_vulnerability_reporting: true, immutable_releases: true },
    actions: { default_workflow_permissions: 'read', can_approve_pull_request_reviews: false, fork_pr_contributor_approval_policy: 'first_time_contributors' },
    labels: [
      { name: 'rfc', color: 'B60205', description: 'Changes an RFC (RFC-0000)' },
      { name: 'structural', color: '1D76DB', description: 'Pure structural or mechanical formatting change' },
      { name: 'harness-eval', color: '5319E7', description: 'Scheduled agent harness evaluation (RFC-0014)' },
      { name: 'automated', color: '0E8A16', description: 'Automated operational alert opened by a closed repository producer (RFC-0041)' },
      { name: 'superseded', color: 'CCCCCC', description: 'Held open while subsumed by a successor issue (RFC-0041)' },
      { name: 'quarantined', color: 'D93F0B', description: 'Held open under quarantine pending audit or retirement (RFC-0041)' },
    ],
    releaseEnv: {
      name: 'release',
      protection_rules: [
        { type: 'required_reviewers', prevent_self_review: false, reviewers: [{ type: 'User', reviewer: { id: 211140517, login: 'nobul-jose' } }] },
      ],
    },
  };
}

function createFixtureClient(
  repo: string,
  state: FixtureState,
  override?: (method: HttpMethod, apiPath: string, body?: unknown) => ApiResponse | undefined,
): { client: GitHubApiClient; calls: RecordedCall[] } {
  const calls: RecordedCall[] = [];
  const pfx = `repos/${repo}`;
  const client: GitHubApiClient = {
    request(method, rawPath, body) {
      const apiPath = rawPath.replace(/^\/+/, '').split('?')[0];
      calls.push({ method, apiPath, body });
      const hitOverride = override?.(method, apiPath, body);
      if (hitOverride !== undefined) return hitOverride;
      if (apiPath === `${pfx}/rulesets`) {
        if (method === 'GET') return { status: 200, body: state.rulesets.map(({ id, name, target, enforcement }) => ({ id, name, target, enforcement })) };
        if (method === 'POST') return { status: 201, body: body ?? {} };
      }
      if (apiPath.startsWith(`${pfx}/rulesets/`)) {
        if (method === 'PUT') return { status: 200, body: body ?? {} };
        const hit = state.rulesets.find((r) => r.id === Number(apiPath.slice(`${pfx}/rulesets/`.length)));
        return hit ? { status: 200, body: structuredClone(hit) } : { status: 404, body: { message: 'Not Found' } };
      }
      if (apiPath === pfx) return method === 'GET' ? { status: 200, body: structuredClone(state.repository) } : { status: 200, body: body ?? {} };
      if (apiPath === `${pfx}/vulnerability-alerts`)
        return method === 'GET' && !state.security.vulnerability_alerts ? { status: 404, body: { message: 'Not Found' } } : { status: 204, body: null };
      if (apiPath === `${pfx}/private-vulnerability-reporting`)
        return method === 'GET' ? { status: 200, body: { enabled: state.security.private_vulnerability_reporting } } : { status: 204, body: null };
      if (apiPath === `${pfx}/immutable-releases`)
        return method === 'GET' ? { status: 200, body: { enabled: state.security.immutable_releases } } : { status: 204, body: null };
      if (apiPath === `${pfx}/actions/permissions/workflow`) {
        const { default_workflow_permissions, can_approve_pull_request_reviews } = state.actions;
        return method === 'GET' ? { status: 200, body: { default_workflow_permissions, can_approve_pull_request_reviews } } : { status: 204, body: null };
      }
      if (apiPath === `${pfx}/actions/permissions/fork-pr-contributor-approval`) {
        return method === 'GET' ? { status: 200, body: { approval_policy: state.actions.fork_pr_contributor_approval_policy } } : { status: 204, body: null };
      }
      if (apiPath === `${pfx}/labels`) return method === 'GET' ? { status: 200, body: structuredClone(state.labels) } : { status: 201, body: body ?? {} };
      if (apiPath.startsWith(`${pfx}/labels/`)) return { status: 200, body: body ?? {} };
      if (apiPath === `${pfx}/environments/release`) {
        if (method === 'PUT') return { status: 200, body: body ?? {} };
        return state.releaseEnv ? { status: 200, body: structuredClone(state.releaseEnv) } : { status: 404, body: { message: 'Not Found' } };
      }
      if (method === 'GET' && apiPath === 'users/nobul-jose') return { status: 200, body: { id: 211140517, login: 'nobul-jose' } };
      return { status: 404, body: { message: `Unhandled fixture route ${method} ${apiPath}` } };
    },
  };
  return { client, calls };
}

function withTempRepo(fn: (root: string) => void): void {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-repo-settings-'));
  try {
    for (const rel of [
      '.github/rulesets/main.json',
      '.github/rulesets/tags.json',
      '.github/settings.json',
      '.claude/settings.json',
      '.cursor/cli.json',
      '.agents/hooks.json',
    ]) {
      const dst = path.join(tmp, ...rel.split('/'));
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.copyFileSync(path.join(REPO_ROOT, ...rel.split('/')), dst);
    }
    fn(tmp);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5 });
  }
}

function mutateJson(filePath: string, mutate: (doc: Record<string, unknown>) => void): void {
  const doc = JSON.parse(fs.readFileSync(filePath, 'utf8')) as Record<string, unknown>;
  mutate(doc);
  fs.writeFileSync(filePath, `${JSON.stringify(doc, null, 2)}\n`, 'utf8');
}

test('REQ-BLD-056: committed rulesets and settings.json pass schema validation', () => {
  const res = validateCommittedConfig(REPO_ROOT);
  assert.equal(res.ok, true);
  assert.deepEqual(res.findings, []);
  assert.deepEqual(res.rulesets.map((r) => r.name).sort(), ['main', 'v* tags']);
  assert.equal(
    res.settings?.environments.some((e) => e.name === 'release'),
    true,
  );
  assert.equal(
    res.settings?.labels.some((l) => l.name === 'ready-to-merge'),
    false,
  );
});

test('REQ-BLD-056: validateCommittedConfig accepts rfc, structural and harness-eval without ready-to-merge and rejects missing harness-eval', () => {
  withTempRepo((root) => {
    mutateJson(path.join(root, '.github', 'settings.json'), (d) => {
      d.labels = (d.labels as Array<{ name: string }>).filter((l) => l.name !== 'ready-to-merge');
    });
    const okRes = validateCommittedConfig(root);
    assert.equal(okRes.ok, true, `expected validation pass without ready-to-merge: ${JSON.stringify(okRes.findings)}`);
    assert.deepEqual(
      okRes.settings?.labels.map((l) => l.name),
      ['rfc', 'structural', 'harness-eval', 'automated', 'superseded', 'quarantined'],
    );
  });
  withTempRepo((root) => {
    mutateJson(path.join(root, '.github', 'settings.json'), (d) => {
      d.labels = (d.labels as Array<{ name: string }>).filter((l) => l.name !== 'ready-to-merge' && l.name !== 'harness-eval');
    });
    const failRes = validateCommittedConfig(root);
    assert.equal(failRes.ok, false, 'expected validation failure when harness-eval label is missing');
    assert.ok(
      failRes.findings.some((f) => /harness-eval/i.test(`${f.item} ${f.message}`) && f.action.trim().length > 0),
      `expected actionable finding for missing harness-eval: ${JSON.stringify(failRes.findings)}`,
    );
  });
});

test('REQ-BLD-056: invalid or drifted committed configs fail with actionable findings', () => {
  const statusOf = (d: Record<string, unknown>) => (d.rules as StatusRule[]).find((r) => r.type === 'required_status_checks')!.parameters!;
  const cases: Array<[string, string, RegExp, (d: Record<string, unknown>) => void]> = [
    [
      'missing pr-ok check',
      '.github/rulesets/main.json',
      /pr-ok/i,
      (d) => {
        statusOf(d).required_status_checks = statusOf(d).required_status_checks!.filter((c) => c.context !== 'pr-ok');
      },
    ],
    [
      'forbidden platforms.yml check',
      '.github/rulesets/main.json',
      /platforms|xcode|status check/i,
      (d) => {
        statusOf(d).required_status_checks!.push({ context: 'test (xcode-27)', integration_id: 15368 });
      },
    ],
    [
      'non-zero approvals on main',
      '.github/rulesets/main.json',
      /approv/i,
      (d) => {
        (d.rules as Array<{ type: string; parameters?: Record<string, unknown> }>).find((r) => r.type === 'pull_request')!
          .parameters!.required_approving_review_count = 1;
      },
    ],
    [
      'bypass actor on main',
      '.github/rulesets/main.json',
      /bypass/i,
      (d) => {
        d.bypass_actors = [{ actor_id: 5, actor_type: 'RepositoryRole', bypass_mode: 'always' }];
      },
    ],
    [
      'missing creation rule on v* tags',
      '.github/rulesets/tags.json',
      /creation|v\*/i,
      (d) => {
        d.rules = (d.rules as Array<{ type: string }>).filter((r) => r.type !== 'creation');
      },
    ],
    [
      'non-squash merge method',
      '.github/settings.json',
      /allow_merge_commit|squash/i,
      (d) => {
        (d.repository as Record<string, unknown>).allow_merge_commit = true;
      },
    ],
    [
      'missing release environment',
      '.github/settings.json',
      /release/i,
      (d) => {
        d.environments = [];
      },
    ],
    [
      'wiki enabled',
      '.github/settings.json',
      /has_wiki|wiki/i,
      (d) => {
        (d.repository as Record<string, unknown>).has_wiki = true;
      },
    ],
  ];
  for (const [label, rel, pattern, mutate] of cases) {
    withTempRepo((root) => {
      mutateJson(path.join(root, ...rel.split('/')), mutate);
      const res = validateCommittedConfig(root);
      assert.equal(res.ok, false, `expected validation failure for ${label}`);
      assert.ok(
        res.findings.some((f) => pattern.test(`${f.item} ${f.message}`) && f.action.trim().length > 0),
        `expected actionable finding for ${label}`,
      );
    });
  }
});

test('REQ-BLD-057: applyRepoSettings updates existing and creates missing rulesets, settings, security, actions, labels and release env', () => {
  const state = createMatchingState();
  state.rulesets = state.rulesets.filter((r) => r.name === 'main');
  state.labels = state.labels.filter((l) => l.name === 'rfc');
  const { client, calls } = createFixtureClient(REPO, state);
  const res = applyRepoSettings({ root: REPO_ROOT, repo: REPO, client });
  assert.equal(res.ok, true);
  assert.equal(res.exitCode, 0);
  const expected: Array<[HttpMethod, string]> = [
    ['PUT', `repos/${REPO}/rulesets/29378071`],
    ['POST', `repos/${REPO}/rulesets`],
    ['PATCH', `repos/${REPO}`],
    ['PUT', `repos/${REPO}/vulnerability-alerts`],
    ['PUT', `repos/${REPO}/private-vulnerability-reporting`],
    ['PUT', `repos/${REPO}/immutable-releases`],
    ['PUT', `repos/${REPO}/actions/permissions/workflow`],
    ['PUT', `repos/${REPO}/actions/permissions/fork-pr-contributor-approval`],
    ['PATCH', `repos/${REPO}/labels/rfc`],
    ['GET', 'users/nobul-jose'],
  ];
  for (const [m, p] of expected)
    assert.ok(
      calls.some((c) => c.method === m && c.apiPath === p),
      `expected ${m} ${p}`,
    );
  assert.equal(calls.filter((c) => c.method === 'POST' && c.apiPath === `repos/${REPO}/labels`).length, 5);
  const envPut = calls.find((c) => c.method === 'PUT' && c.apiPath === `repos/${REPO}/environments/release`);
  assert.ok(envPut !== undefined, 'expected PUT environments/release');
  assert.deepEqual((envPut.body as { reviewers?: unknown }).reviewers, [{ type: 'User', id: 211140517 }]);
});

test('REQ-BLD-057: applyRepoSettings dry-run makes zero mutating requests and reports planned actions', () => {
  const { client, calls } = createFixtureClient(REPO, createMatchingState());
  const res = applyRepoSettings({ root: REPO_ROOT, repo: REPO, client, dryRun: true });
  assert.equal(res.ok, true);
  assert.equal(res.exitCode, 0);
  assert.equal(calls.filter((c) => c.method !== 'GET').length, 0);
  assert.ok(res.actions.length >= 9, `expected planned actions, got ${res.actions.length}`);
  assert.match(res.stdout, /dry-run|plan/i);
});

test('REQ-BLD-057: applyRepoSettings exits non-zero with actionable recovery on API error', () => {
  const { client } = createFixtureClient(REPO, createMatchingState(), (m, p) =>
    m === 'PATCH' && p === `repos/${REPO}` ? { status: 403, body: { message: 'Resource not accessible by integration' } } : undefined,
  );
  const res = applyRepoSettings({ root: REPO_ROOT, repo: REPO, client });
  assert.equal(res.ok, false);
  assert.notEqual(res.exitCode, 0);
  assert.ok(res.findings.length > 0 && res.findings.every((f) => f.action.trim().length > 0));
  assert.match(res.stderr, /403/);
});

test('REQ-BLD-058: checkRepoSettings exits 0 with zero findings when live API matches committed configs', () => {
  const { client, calls } = createFixtureClient(REPO, createMatchingState());
  const res = checkRepoSettings({ root: REPO_ROOT, repo: REPO, client, check: true });
  assert.equal(res.ok, true);
  assert.equal(res.exitCode, 0);
  assert.deepEqual(res.findings, []);
  assert.equal(calls.filter((c) => c.method !== 'GET').length, 0);
});

test('REQ-BLD-058: checkRepoSettings reports every difference across rulesets, settings, security, actions and labels', () => {
  const state = createMatchingState();
  const statusRule = (state.rulesets[0].rules as StatusRule[]).find((r) => r.type === 'required_status_checks')!.parameters!;
  statusRule.required_status_checks = [
    ...statusRule.required_status_checks!.filter((c) => c.context !== 'pr-ok'),
    { context: 'extra-check', integration_id: 15368 },
  ];
  state.rulesets[1].bypass_actors = [];
  state.security.immutable_releases = false;
  state.repository.has_wiki = true;
  state.labels[0] = { name: 'rfc', color: '000000', description: 'Drifted description' };
  state.actions.default_workflow_permissions = 'write';
  const res = checkRepoSettings({ root: REPO_ROOT, repo: REPO, client: createFixtureClient(REPO, state).client, check: true });
  assert.equal(res.ok, false);
  assert.equal(res.exitCode, 1);
  const combined = res.findings.map((f) => `${f.item} ${f.message}`).join('\n');
  for (const pat of [/pr-ok/i, /extra-check/i, /immutable_releases/i, /has_wiki/i, /rfc/i, /bypass|v\* tags/i, /default_workflow_permissions/i])
    assert.match(combined, pat);
  assert.match(res.stderr, /npm run repo:settings/);
});

test('REQ-BLD-116: checkRepoSettings and checkHarnessReleaseDenies pass with server-side controls and credential-only denies', () => {
  assert.deepEqual(checkHarnessReleaseDenies(REPO_ROOT), []);
  const res = checkRepoSettings({ root: REPO_ROOT, repo: REPO, client: createFixtureClient(REPO, createMatchingState()).client, check: true });
  assert.equal(res.ok, true);
  assert.equal(res.exitCode, 0);
  assert.deepEqual(res.findings, []);
});

test('REQ-BLD-116: checkRepoSettings fails when release environment is missing or lacks required reviewer nobul-jose', () => {
  const missing = createMatchingState();
  missing.releaseEnv = null;
  const r1 = checkRepoSettings({ root: REPO_ROOT, repo: REPO, client: createFixtureClient(REPO, missing).client, check: true });
  assert.equal(r1.ok, false);
  assert.equal(r1.exitCode, 1);
  assert.ok(
    r1.findings.some((f) => f.req === 'REQ-BLD-116' && /release/i.test(`${f.item} ${f.message}`) && /npm run repo:settings|environment/i.test(f.action)),
  );

  const drifted = createMatchingState();
  drifted.releaseEnv = { name: 'release', protection_rules: [{ type: 'required_reviewers', prevent_self_review: false, reviewers: [] }] };
  const r2 = checkRepoSettings({ root: REPO_ROOT, repo: REPO, client: createFixtureClient(REPO, drifted).client, check: true });
  assert.equal(r2.ok, false);
  assert.equal(r2.exitCode, 1);
  assert.ok(r2.findings.some((f) => f.req === 'REQ-BLD-116' && /nobul-jose|reviewer/i.test(`${f.item} ${f.message}`) && f.action.trim().length > 0));
});

test('REQ-BLD-116: checkHarnessReleaseDenies and checkRepoSettings fail on injected release-action denies across harnesses', () => {
  const cases: Array<[string, (root: string) => void]> = [
    [
      '.claude/settings.json',
      (r) => mutateJson(path.join(r, '.claude', 'settings.json'), (d) => (d.permissions as { deny: string[] }).deny.push('Bash(gh release:*)')),
    ],
    ['.cursor/cli.json', (r) => mutateJson(path.join(r, '.cursor', 'cli.json'), (d) => (d.permissions as { deny: string[] }).deny.push('Shell(gh release)'))],
    [
      '.agents/hooks.json',
      (r) =>
        mutateJson(path.join(r, '.agents', 'hooks.json'), (d) => {
          d['release-deny'] = { PreToolUse: [{ matcher: 'run_command', hooks: [{ type: 'command', command: 'node deny.ts --deny "gh release"' }] }] };
        }),
    ],
    ['.agents/settings.json', (r) => fs.writeFileSync(path.join(r, '.agents', 'settings.json'), '{"permissions":{"deny":["Bash(npm publish:*)"]}}\n', 'utf8')],
  ];
  for (const [file, inject] of cases) {
    withTempRepo((root) => {
      inject(root);
      const hf = checkHarnessReleaseDenies(root);
      assert.ok(
        hf.some((f) => f.req === 'REQ-BLD-116' && f.item.includes(file) && f.action.trim().length > 0),
        `expected finding for ${file}`,
      );
      const res = checkRepoSettings({ root, repo: REPO, client: createFixtureClient(REPO, createMatchingState()).client, check: true });
      assert.equal(res.ok, false);
      assert.equal(res.exitCode, 1);
      assert.ok(res.findings.some((f) => f.req === 'REQ-BLD-116' && f.item.includes(file)));
      assert.match(res.stderr, /REQ-BLD-116|harness|deny/i);
    });
  }
});

test('REQ-BLD-057, REQ-BLD-058: parseHttpResponse parses 200 JSON, 204 empty and 404 JSON responses', () => {
  assert.deepEqual(parseHttpResponse('HTTP/2 200\r\ncontent-type: application/json\r\n\r\n{"enabled":true}'), { status: 200, body: { enabled: true } });
  assert.deepEqual(parseHttpResponse('HTTP/2 204\r\nx-github-request-id: abc\r\n\r\n'), { status: 204, body: null });
  assert.deepEqual(parseHttpResponse('HTTP/2 404\ncontent-type: application/json\n\n{"message":"Not Found"}'), { status: 404, body: { message: 'Not Found' } });
});

test('REQ-BLD-057, REQ-BLD-058: parseGitRemoteRepo extracts owner/repo from HTTPS and SSH remotes', () => {
  assert.equal(parseGitRemoteRepo('https://github.com/nobul-tech/viewsesh.git'), 'nobul-tech/viewsesh');
  assert.equal(parseGitRemoteRepo('https://github.com/nobul-tech/viewsesh'), 'nobul-tech/viewsesh');
  const sshPrefix = ['git', 'github.com'].join('@');
  assert.equal(parseGitRemoteRepo(`${sshPrefix}:nobul-tech/viewsesh.git`), 'nobul-tech/viewsesh');
  assert.equal(parseGitRemoteRepo(`ssh://${sshPrefix}/nobul-tech/viewsesh.git`), 'nobul-tech/viewsesh');
  assert.equal(parseGitRemoteRepo('https://example.com/not-github/repo.git'), null);
  assert.equal(parseGitRemoteRepo(''), null);
});

test('REQ-BLD-057, REQ-BLD-058: runCli handles --help, --check, --dry-run, --repo and exits 2 on unknown flags', () => {
  const mkIo = () => {
    let out = '';
    let err = '';
    const stdout = (t: string) => {
      out += t;
    };
    const stderr = (t: string) => {
      err += t;
    };
    return { io: { stdout, stderr }, out: () => out, err: () => err };
  };
  const h = mkIo();
  assert.equal(runCli(['--help'], { io: h.io }), 0);
  assert.match(h.out(), /--check[\s\S]*--dry-run|--dry-run[\s\S]*--check/);
  assert.match(h.out(), /--repo/);

  const c1 = createFixtureClient('acme/demo', createMatchingState());
  assert.equal(runCli(['--check', '--repo', 'acme/demo'], { client: c1.client, io: mkIo().io }), 0);
  assert.ok(c1.calls.some((c) => c.apiPath.startsWith('repos/acme/demo/')));

  const drifted = createMatchingState();
  drifted.repository.has_wiki = true;
  assert.equal(runCli(['--check', '--repo', REPO], { client: createFixtureClient(REPO, drifted).client, io: mkIo().io }), 1);

  const dry = createFixtureClient(REPO, createMatchingState());
  assert.equal(runCli(['--dry-run', '--repo', REPO], { client: dry.client, io: mkIo().io }), 0);
  assert.equal(dry.calls.filter((c) => c.method !== 'GET').length, 0);

  const b = mkIo();
  assert.equal(runCli(['--bogus'], { io: b.io }), 2);
  assert.match(b.err(), /--bogus/);
  assert.match(b.err(), /--help/);
});

test('REQ-BLD-056: validateCommittedConfig rejects omitted rule parameters, duplicate rules and unexpected extra rules', () => {
  const cases: Array<[string, string, RegExp, (d: Record<string, unknown>) => void]> = [
    [
      'omitted pull_request parameters',
      '.github/rulesets/main.json',
      /pull_request|parameters/i,
      (d) => {
        d.rules = (d.rules as Array<Record<string, unknown>>).map((r) => (r.type === 'pull_request' ? { type: 'pull_request' } : r));
      },
    ],
    [
      'omitted required_status_checks parameters',
      '.github/rulesets/main.json',
      /required_status_checks|parameters/i,
      (d) => {
        d.rules = (d.rules as Array<Record<string, unknown>>).map((r) => (r.type === 'required_status_checks' ? { type: 'required_status_checks' } : r));
      },
    ],
    [
      'duplicate rule on main',
      '.github/rulesets/main.json',
      /duplicate/i,
      (d) => {
        (d.rules as Array<Record<string, unknown>>).push({ type: 'deletion' });
      },
    ],
    [
      'unexpected extra rule on main',
      '.github/rulesets/main.json',
      /unexpected|extra/i,
      (d) => {
        (d.rules as Array<Record<string, unknown>>).push({ type: 'required_signatures' });
      },
    ],
    [
      'unexpected extra rule on v* tags',
      '.github/rulesets/tags.json',
      /unexpected|extra/i,
      (d) => {
        (d.rules as Array<Record<string, unknown>>).push({ type: 'non_fast_forward' });
      },
    ],
  ];
  for (const [label, rel, pat, mutate] of cases) {
    withTempRepo((root) => {
      mutateJson(path.join(root, ...rel.split('/')), mutate);
      const res = validateCommittedConfig(root);
      assert.equal(res.ok, false, `expected validation failure for ${label}`);
      assert.ok(
        res.findings.some((f) => pat.test(`${f.item} ${f.message}`) && f.action.trim().length > 0),
        `expected actionable finding for ${label}`,
      );
    });
  }
});

test('REQ-BLD-058, REQ-BLD-116: checkRepoSettings rejects unexpected extra live reviewers on protected release environment', () => {
  const state = createMatchingState();
  state.releaseEnv = {
    name: 'release',
    protection_rules: [
      {
        type: 'required_reviewers',
        prevent_self_review: false,
        reviewers: [
          { type: 'User', reviewer: { id: 211140517, login: 'nobul-jose' } },
          { type: 'User', reviewer: { id: 999999, login: 'unexpected-approver' } },
        ],
      },
    ],
  };
  const res = checkRepoSettings({ root: REPO_ROOT, repo: REPO, client: createFixtureClient(REPO, state).client, check: true });
  assert.equal(res.ok, false);
  assert.equal(res.exitCode, 1);
  assert.ok(res.findings.some((f) => f.req === 'REQ-BLD-116' && /unexpected-approver/i.test(`${f.item} ${f.message}`) && f.action.trim().length > 0));
});

test('REQ-BLD-058: checkRepoSettings returns exit 1 validation finding on malformed security_and_analysis without crashing', () => {
  withTempRepo((root) => {
    mutateJson(path.join(root, '.github', 'settings.json'), (d) => {
      delete (d.repository as Record<string, unknown>).security_and_analysis;
    });
    const res = checkRepoSettings({ root, repo: REPO, client: createFixtureClient(REPO, createMatchingState()).client, check: true });
    assert.equal(res.ok, false);
    assert.equal(res.exitCode, 1);
    assert.ok(res.findings.some((f) => f.req === 'REQ-BLD-056' && /security_and_analysis/i.test(`${f.item} ${f.message}`)));
  });
});

test('REQ-ISS-015: committed settings.json and schema.ts require automated, superseded and quarantined labels and reject rfi', () => {
  const res = validateCommittedConfig(REPO_ROOT);
  assert.equal(res.ok, true, `expected valid committed config: ${JSON.stringify(res.findings)}`);
  const names = res.settings?.labels.map((l) => l.name) ?? [];
  for (const required of ['rfc', 'structural', 'harness-eval', 'automated', 'superseded', 'quarantined']) {
    assert.ok(names.includes(required), `committed .github/settings.json must include label "${required}"`);
  }
  assert.equal(names.includes('rfi'), false, 'committed .github/settings.json must omit retired label "rfi"');

  for (const dropped of ['automated', 'superseded', 'quarantined']) {
    withTempRepo((root) => {
      mutateJson(path.join(root, '.github', 'settings.json'), (d) => {
        d.labels = (d.labels as Array<{ name: string }>).filter((l) => l.name !== dropped);
      });
      const failRes = validateCommittedConfig(root);
      assert.equal(failRes.ok, false, `expected validation failure when "${dropped}" is missing`);
      assert.ok(
        failRes.findings.some((f) => f.message.includes(dropped) && f.action.trim().length > 0),
        `expected actionable finding naming missing "${dropped}": ${JSON.stringify(failRes.findings)}`,
      );
    });
  }

  withTempRepo((root) => {
    mutateJson(path.join(root, '.github', 'settings.json'), (d) => {
      (d.labels as Array<{ name: string; color: string; description: string }>).push({
        name: 'rfi',
        color: 'FBCA04',
        description: 'Retired standalone RFI label',
      });
    });
    const failRes = validateCommittedConfig(root);
    assert.equal(failRes.ok, false, 'expected validation failure when retired label "rfi" is present');
    assert.ok(
      failRes.findings.some((f) => /\brfi\b/i.test(f.message) && f.action.trim().length > 0),
      `expected actionable finding rejecting "rfi": ${JSON.stringify(failRes.findings)}`,
    );
  });
});

test('REQ-ISS-015: schema.ts narrows GitHub MCP denies to the exact four-tool allow-list per harness and rejects wildcards, release, admin and read tools', async () => {
  const schemaMod = (await import('../src/schema.ts')) as Record<string, unknown>;
  assert.equal(typeof schemaMod.isAllowedGitHubMcpDeny, 'function', 'schema.ts must export isAllowedGitHubMcpDeny');
  assert.equal(typeof schemaMod.isDisallowedGitHubMcpDeny, 'function', 'schema.ts must export isDisallowedGitHubMcpDeny');
  const allowedTools = schemaMod.ALLOWED_GITHUB_MCP_DENY_TOOLS;
  assert.deepEqual(allowedTools, ['create_pull_request', 'update_pull_request', 'create_issue', 'update_issue']);

  const claudeAllowed = ['mcp__github__create_pull_request', 'mcp__github__update_pull_request', 'mcp__github__create_issue', 'mcp__github__update_issue'];
  const cursorAllowed = ['Mcp(github:create_pull_request)', 'Mcp(github:update_pull_request)', 'Mcp(github:create_issue)', 'Mcp(github:update_issue)'];

  withTempRepo((root) => {
    mutateJson(path.join(root, '.claude', 'settings.json'), (d) => {
      (d.permissions as { deny: string[] }).deny.push(...claudeAllowed);
    });
    mutateJson(path.join(root, '.cursor', 'cli.json'), (d) => {
      (d.permissions as { deny: string[] }).deny.push(...cursorAllowed);
    });
    assert.deepEqual(checkHarnessReleaseDenies(root), [], 'four-tool exact GitHub MCP denies must be allowed in their respective harness files');
  });

  const claudeRejected = [
    'Mcp(github:create_issue)',
    'mcp__github__*',
    'mcp__github__create_issue*',
    'mcp__github__create_issue:*',
    'mcp__github__create_release',
    'mcp__github__merge_pull_request',
    'mcp__github__get_issue',
    'mcp__github__list_issues',
    'MCP__GITHUB__CREATE_ISSUE',
  ];
  for (const bad of claudeRejected) {
    withTempRepo((root) => {
      mutateJson(path.join(root, '.claude', 'settings.json'), (d) => {
        (d.permissions as { deny: string[] }).deny.push(bad);
      });
      const hits = checkHarnessReleaseDenies(root);
      assert.ok(
        hits.some((f) => f.item === '.claude/settings.json' && f.message.includes(bad)),
        `expected .claude/settings.json to reject "${bad}", got ${JSON.stringify(hits)}`,
      );
    });
  }

  const cursorRejected = [
    'mcp__github__create_issue',
    'Mcp(github:*)',
    'Mcp(github:create_issue*)',
    'Mcp( github:create_issue )',
    'Mcp(github:create_release)',
    'Mcp(github:merge_pull_request)',
    'Mcp(github:get_issue)',
    'Mcp(github:list_issues)',
  ];
  for (const bad of cursorRejected) {
    withTempRepo((root) => {
      mutateJson(path.join(root, '.cursor', 'cli.json'), (d) => {
        (d.permissions as { deny: string[] }).deny.push(bad);
      });
      const hits = checkHarnessReleaseDenies(root);
      assert.ok(
        hits.some((f) => f.item === '.cursor/cli.json' && f.message.includes(bad)),
        `expected .cursor/cli.json to reject "${bad}", got ${JSON.stringify(hits)}`,
      );
    });
  }
});
