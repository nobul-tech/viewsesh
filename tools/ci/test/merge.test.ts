// Tests for `npm run ci:merge` (tools/ci/src/merge.ts): RFC-0008 v1.22
// REQ-BLD-134, REQ-BLD-135 and REQ-BLD-136 (D40ff-008, D40ff-009, D7141-122,
// D717a-012, D717a-015). Every I/O boundary (gh, attest, GitHub REST HTTP,
// filesystem, clock) runs in-process through MergeIo, and RS256 GitHub App
// JWT signing uses a real node:crypto ephemeral RSA keypair.

import assert from 'node:assert/strict';
import { createVerify, generateKeyPairSync } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { childEnv, type HttpRequest, type HttpResponse, type MergeIo, mintAppJwt, type ProcResult, parsePaginatedJsonValues, runMerge } from '../src/merge.ts';
import { tempDir } from './git-fixture.ts';

const REPO = 'nobul-tech/viewsesh';
const HEAD_SHA = '1111111111111111111111111111111111111111';
const OTHER_SHA = '2222222222222222222222222222222222222222';
const PR_NUM = 64;

const TEST_KEYPAIR = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

interface RecordedComment {
  pr: string;
  body: string;
}

interface FakeHarness {
  io: MergeIo;
  ghCalls: { args: string[]; input?: string }[];
  attestCalls: string[][];
  httpCalls: HttpRequest[];
  stdout: string[];
  stderr: string[];
  outputs: Record<string, string>;
  labelRemovals: string[];
  comments: RecordedComment[];
  tempDirsCreated: string[];
  tempDirsRemoved: string[];
}

interface HarnessOptions {
  env?: Record<string, string | undefined>;
  event?: unknown;
  files?: Record<string, string>;
  gh?: (args: string[], input?: string) => ProcResult;
  attest?: (args: string[], writeBody: (file: string, content: string) => void) => ProcResult;
  http?: (req: HttpRequest) => HttpResponse | Promise<HttpResponse>;
  nowSeconds?: number;
}

function parseGitHubOutputs(raw: string): Record<string, string> {
  const out: Record<string, string> = {};
  const lines = raw.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line === '') continue;
    const heredoc = /^([^=<]+)<<(.+)$/.exec(line);
    if (heredoc !== null) {
      const [, key, delim] = heredoc;
      const body: string[] = [];
      i++;
      while (i < lines.length && lines[i] !== delim) {
        body.push(lines[i]);
        i++;
      }
      out[key] = body.join('\n');
      continue;
    }
    const eq = line.indexOf('=');
    if (eq !== -1) {
      out[line.slice(0, eq)] = line.slice(eq + 1);
    }
  }
  return out;
}

function makeHarness(t: TestContext, opts: HarnessOptions = {}): FakeHarness {
  const baseDir = tempDir(t, 'viewsesh-ci-merge-');
  const eventPath = path.join(baseDir, 'event.json');
  const outputPath = path.join(baseDir, 'github-output.txt');
  const files = new Map<string, string>(Object.entries(opts.files ?? {}));
  if (opts.event !== undefined) {
    files.set(eventPath, JSON.stringify(opts.event));
  }
  let outputContent = '';
  const ghCalls: { args: string[]; input?: string }[] = [];
  const attestCalls: string[][] = [];
  const httpCalls: HttpRequest[] = [];
  const stdout: string[] = [];
  const stderr: string[] = [];
  const labelRemovals: string[] = [];
  const comments: RecordedComment[] = [];
  const tempDirsCreated: string[] = [];
  const tempDirsRemoved: string[] = [];
  let tmpSeq = 0;

  const env: Record<string, string | undefined> = {
    GH_REPO: REPO,
    GITHUB_EVENT_PATH: eventPath,
    GITHUB_OUTPUT: outputPath,
    ...opts.env,
  };

  const io: MergeIo = {
    env,
    runGh(args, input) {
      ghCalls.push({ args, input });
      const endpoint = args.find((a) => a.startsWith('repos/'));
      if (args.includes('DELETE') && endpoint?.includes('/labels/')) {
        labelRemovals.push(endpoint);
      }
      if (args.includes('POST') && endpoint?.endsWith('/comments') && input !== undefined) {
        const match = /^repos\/[^/]+\/[^/]+\/issues\/(\d+)\/comments$/.exec(endpoint);
        const parsed = JSON.parse(input) as { body: string };
        comments.push({ pr: match?.[1] ?? '?', body: parsed.body });
      }
      if (opts.gh !== undefined) return opts.gh(args, input);
      return { status: 0, stdout: '{}', stderr: '' };
    },
    runAttest(args) {
      attestCalls.push(args);
      if (opts.attest !== undefined) {
        return opts.attest(args, (file, content) => {
          files.set(file, content);
        });
      }
      return { status: 1, stdout: '', stderr: 'unexpected attest call' };
    },
    async http(req) {
      httpCalls.push(req);
      if (opts.http !== undefined) return await opts.http(req);
      return { status: 500, text: '{"message":"unexpected http call"}' };
    },
    readFile(filePath) {
      const mem = files.get(filePath);
      if (mem !== undefined) return mem;
      return fs.readFileSync(filePath, 'utf8');
    },
    appendFile(filePath, data) {
      if (filePath === outputPath) {
        outputContent += data;
      } else {
        files.set(filePath, (files.get(filePath) ?? '') + data);
      }
    },
    makeTempDir() {
      const dir = path.join(baseDir, `tmp-${++tmpSeq}`);
      tempDirsCreated.push(dir);
      return dir;
    },
    removeDir(dirPath) {
      tempDirsRemoved.push(dirPath);
    },
    nowSeconds() {
      return opts.nowSeconds ?? 1_700_000_000;
    },
    out(line) {
      stdout.push(line);
    },
    err(line) {
      stderr.push(line);
    },
  };

  return {
    io,
    ghCalls,
    attestCalls,
    httpCalls,
    stdout,
    stderr,
    get outputs() {
      return parseGitHubOutputs(outputContent);
    },
    labelRemovals,
    comments,
    tempDirsCreated,
    tempDirsRemoved,
  };
}

function okPr(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    number: PR_NUM,
    state: 'open',
    draft: false,
    base: { ref: 'main' },
    head: { sha: HEAD_SHA },
    ...overrides,
  };
}

function defaultRulesJson(contexts: string[] = ['ci-ok', 'pr-ok', 'CodeQL']): string {
  return JSON.stringify([
    {
      type: 'required_status_checks',
      parameters: {
        required_status_checks: contexts.map((context) => ({ context })),
      },
    },
  ]);
}

function defaultCheckRunsJson(runs: { id?: number; name: string; status?: string; conclusion: string | null }[]): string {
  return JSON.stringify({ total_count: runs.length, check_runs: runs });
}

function defaultStatusJson(statuses: { context: string; state: string }[] = []): string {
  return JSON.stringify({ state: statuses.every((s) => s.state === 'success') ? 'success' : 'pending', statuses });
}

function authorizeGhRouter(config: {
  actor?: string;
  permission?: ProcResult;
  pr?: Record<string, unknown>;
  rules?: string;
  checkRuns?: string;
  status?: string;
}): (args: string[]) => ProcResult {
  const actor = config.actor ?? 'maintainer';
  return (args) => {
    const endpoint = args.find((a) => a.startsWith('repos/')) ?? '';
    if (endpoint === `repos/${REPO}/collaborators/${actor}/permission`) {
      return config.permission ?? { status: 0, stdout: JSON.stringify({ permission: 'admin', role_name: 'admin' }), stderr: '' };
    }
    if (endpoint === `repos/${REPO}/pulls/${PR_NUM}`) {
      return { status: 0, stdout: JSON.stringify(config.pr ?? okPr()), stderr: '' };
    }
    if (endpoint === `repos/${REPO}/rules/branches/main`) {
      return { status: 0, stdout: config.rules ?? defaultRulesJson(), stderr: '' };
    }
    if (endpoint === `repos/${REPO}/commits/${HEAD_SHA}/check-runs`) {
      return {
        status: 0,
        stdout:
          config.checkRuns ??
          defaultCheckRunsJson([
            { id: 1, name: 'ci-ok', status: 'completed', conclusion: 'success' },
            { id: 2, name: 'pr-ok', status: 'completed', conclusion: 'success' },
            { id: 3, name: 'CodeQL', status: 'completed', conclusion: 'success' },
          ]),
        stderr: '',
      };
    }
    if (endpoint === `repos/${REPO}/commits/${HEAD_SHA}/status`) {
      return { status: 0, stdout: config.status ?? defaultStatusJson(), stderr: '' };
    }
    return { status: 1, stdout: '', stderr: `unexpected gh call: ${args.join(' ')}` };
  };
}

// --- REQ-BLD-134: CLI, /merge-only filtering, paginated JSON, and unconfigured GitHub App ---

test('REQ-BLD-134 --help prints usage without ready-to-merge and exits 0; missing or unknown mode flags exit 2', async (t) => {
  const help = makeHarness(t);
  assert.equal(await runMerge(['--help'], help.io), 0);
  const helpText = help.stdout.join('\n');
  assert.match(helpText, /--authorize/);
  assert.match(helpText, /--report-block/);
  assert.match(helpText, /--execute/);
  assert.equal(helpText.includes('ready-to-merge'), false, '--help must not mention ready-to-merge');

  const missing = makeHarness(t);
  assert.equal(await runMerge([], missing.io), 2);
  assert.ok(missing.stderr.join('\n').length > 0);
  assert.equal(missing.stderr.join('\n').includes('ready-to-merge'), false);

  const both = makeHarness(t);
  assert.equal(await runMerge(['--authorize', '--execute'], both.io), 2);

  const unknown = makeHarness(t);
  assert.equal(await runMerge(['--bogus'], unknown.io), 2);
});

test('REQ-BLD-134 parsePaginatedJsonValues parses concatenated arrays and concatenated objects cleanly', () => {
  assert.deepEqual(parsePaginatedJsonValues('[1,2][3,4]', 'rules'), [
    [1, 2],
    [3, 4],
  ]);
  assert.deepEqual(parsePaginatedJsonValues('{"check_runs":[{"name":"a"}]}{"check_runs":[{"name":"b"}]}', 'check-runs'), [
    { check_runs: [{ name: 'a' }] },
    { check_runs: [{ name: 'b' }] },
  ]);
  assert.throws(() => parsePaginatedJsonValues('', 'empty'));
});

test('REQ-BLD-134 --authorize exits 0 silently with no API calls or comment when issue_comment body is not /merge', async (t) => {
  for (const body of ['looks good', '/merge please', '/merged', '   ', '']) {
    const h = makeHarness(t, {
      env: { GITHUB_EVENT_NAME: 'issue_comment', GITHUB_ACTOR: 'contributor' },
      event: {
        issue: { number: PR_NUM, pull_request: { url: 'https://api.github.com/repos/nobul-tech/viewsesh/pulls/64' }, labels: [] },
        comment: { body },
      },
    });
    const code = await runMerge(['--authorize'], h.io);
    assert.equal(code, 0, `body=${JSON.stringify(body)}`);
    assert.equal(h.ghCalls.length, 0, `no gh calls for body=${JSON.stringify(body)}`);
    assert.notEqual(h.outputs.authorized, 'true');
    assert.notEqual(h.outputs.cleanup, 'true');
  }
});

test('REQ-BLD-134 --authorize skips plain issues silently and rejects pull_request_target with exit 2', async (t) => {
  const plainIssue = makeHarness(t, {
    env: { GITHUB_EVENT_NAME: 'issue_comment', GITHUB_ACTOR: 'maintainer' },
    event: { issue: { number: 99, labels: [] }, comment: { body: '/merge' } },
  });
  assert.equal(await runMerge(['--authorize'], plainIssue.io), 0);
  assert.equal(plainIssue.ghCalls.length, 0);
  assert.notEqual(plainIssue.outputs.authorized, 'true');
  assert.notEqual(plainIssue.outputs.cleanup, 'true');

  for (const labelName of ['ready-to-merge', 'documentation']) {
    const prt = makeHarness(t, {
      env: { GITHUB_EVENT_NAME: 'pull_request_target', GITHUB_ACTOR: 'maintainer' },
      event: { pull_request: { number: PR_NUM }, label: { name: labelName } },
    });
    assert.equal(await runMerge(['--authorize'], prt.io), 2, `pull_request_target (${labelName}) must exit 2`);
    assert.equal(prt.ghCalls.length, 0, `pull_request_target (${labelName}) must make zero gh calls`);
    assert.match(prt.stderr.join('\n'), /unsupported.*pull_request_target/i);
    assert.equal(prt.stderr.join('\n').includes('ready-to-merge'), false);
    assert.notEqual(prt.outputs.authorized, 'true');
    assert.notEqual(prt.outputs.cleanup, 'true');
  }
});

test('REQ-BLD-134 --execute with unset GitHub App credentials makes zero label removals, posts inactive comment naming web COMMIT_MESSAGES and CLI attest squash-body without ready-to-merge, and exits 0 without merging', async (t) => {
  for (const creds of [
    {},
    { VIEWSESH_APP_ID: '12345', VIEWSESH_APP_PRIVATE_KEY: '' },
    { VIEWSESH_APP_ID: '', VIEWSESH_APP_PRIVATE_KEY: TEST_KEYPAIR.privateKey },
  ]) {
    const h = makeHarness(t, {
      env: { MERGE_PR_NUMBER: String(PR_NUM), MERGE_HEAD_SHA: HEAD_SHA, ...creds },
      gh: (args) => {
        if (args.includes('DELETE')) return { status: 0, stdout: '', stderr: '' };
        if (args.includes('POST')) return { status: 0, stdout: '{}', stderr: '' };
        return { status: 1, stdout: '', stderr: `unexpected gh: ${args.join(' ')}` };
      },
    });
    const code = await runMerge(['--execute'], h.io);
    assert.equal(code, 0);
    assert.equal(h.labelRemovals.length, 0);
    assert.equal(h.comments.length, 1);
    assert.match(h.comments[0].body, /not yet configured|inactive/i);
    assert.match(h.comments[0].body, /COMMIT_MESSAGES/);
    assert.match(h.comments[0].body, /attest squash-body/);
    assert.equal(h.comments[0].body.includes('ready-to-merge'), false);
    assert.equal(h.stdout.join('\n').includes('ready-to-merge'), false);
    assert.equal(h.stderr.join('\n').includes('ready-to-merge'), false);
    assert.equal(h.attestCalls.length, 0, 'attest must not run when App credentials are unset');
    assert.equal(h.httpCalls.length, 0, 'merge API must not be called when App credentials are unset');
  }
});

// --- REQ-BLD-135: authorization, PR state, live required checks, and report-block ---

test('REQ-BLD-135 --authorize exits 0 silently with no comment and authorized=false when an unauthorized actor posts /merge even if labels are present', async (t) => {
  const permResults = [
    { status: 0, stdout: JSON.stringify({ permission: 'write', role_name: 'write' }), stderr: '' },
    { status: 0, stdout: JSON.stringify({ permission: 'read', role_name: 'read' }), stderr: '' },
    { status: 0, stdout: JSON.stringify({ permission: 'none', role_name: 'none' }), stderr: '' },
    { status: 1, stdout: '', stderr: 'gh: Not Found (HTTP 404)' },
    { status: 1, stdout: '', stderr: 'gh: Forbidden (HTTP 403)' },
  ];
  for (const labels of [[], [{ name: 'ready-to-merge' }]]) {
    for (const permResult of permResults) {
      const h = makeHarness(t, {
        env: { GITHUB_EVENT_NAME: 'issue_comment', GITHUB_ACTOR: 'outsider' },
        event: {
          issue: { number: PR_NUM, pull_request: { url: 'https://api.github.com/pulls/64' }, labels },
          comment: { body: '  /merge  ' },
        },
        gh: authorizeGhRouter({ actor: 'outsider', permission: permResult }),
      });
      assert.equal(await runMerge(['--authorize'], h.io), 0);
      assert.notEqual(h.outputs.authorized, 'true');
      assert.notEqual(h.outputs.cleanup, 'true');
      assert.equal(h.comments.length, 0);
    }
  }
});

test('REQ-BLD-135 --authorize sets cleanup=true with reason and /merge-only remediation for draft PR, closed PR, and non-main base branch', async (t) => {
  const cases: { name: string; pr: Record<string, unknown>; expectedReason: RegExp }[] = [
    { name: 'draft PR', pr: okPr({ draft: true }), expectedReason: /draft/i },
    { name: 'closed PR', pr: okPr({ state: 'closed' }), expectedReason: /closed/i },
    { name: 'non-main base', pr: okPr({ base: { ref: 'release/v0.1' } }), expectedReason: /release\/v0\.1.*main/i },
  ];
  for (const c of cases) {
    const h = makeHarness(t, {
      env: { GITHUB_EVENT_NAME: 'issue_comment', GITHUB_ACTOR: 'maintainer' },
      event: {
        issue: { number: PR_NUM, pull_request: { url: 'https://api.github.com/pulls/64' }, labels: [] },
        comment: { body: '/merge' },
      },
      gh: authorizeGhRouter({ pr: c.pr }),
    });
    assert.equal(await runMerge(['--authorize'], h.io), 0, c.name);
    assert.equal(h.outputs.authorized, 'false', c.name);
    assert.equal(h.outputs.cleanup, 'true', c.name);
    assert.equal(h.outputs.pr_number, String(PR_NUM), c.name);
    assert.match(h.outputs.reason, c.expectedReason, c.name);
    assert.match(h.outputs.remediation, /\/merge/, c.name);
    assert.equal(h.outputs.remediation.includes('ready-to-merge'), false, c.name);
  }
});

test('REQ-BLD-135 --authorize fails closed with cleanup=true and /merge-only remediation when rules/branches/main returns no required_status_checks', async (t) => {
  for (const rules of [
    '[]',
    JSON.stringify([{ type: 'deletion' }]),
    JSON.stringify([{ type: 'required_status_checks', parameters: { required_status_checks: [] } }]),
  ]) {
    const h = makeHarness(t, {
      env: { GITHUB_EVENT_NAME: 'issue_comment', GITHUB_ACTOR: 'maintainer' },
      event: {
        issue: { number: PR_NUM, pull_request: { url: 'https://api.github.com/pulls/64' }, labels: [] },
        comment: { body: '/merge' },
      },
      gh: authorizeGhRouter({ rules }),
    });
    assert.equal(await runMerge(['--authorize'], h.io), 0);
    assert.equal(h.outputs.authorized, 'false');
    assert.equal(h.outputs.cleanup, 'true');
    assert.match(h.outputs.reason, /required_status_checks|ruleset|main/i);
    assert.match(h.outputs.remediation, /\/merge/);
    assert.equal(h.outputs.remediation.includes('ready-to-merge'), false);
  }
});

test('REQ-BLD-135 --authorize sets cleanup=true naming non-green checks and /merge-only remediation when any required check is missing, pending, or failed across check-runs and statuses', async (t) => {
  const cases: { name: string; checkRuns: string; status?: string; expectedContext: string }[] = [
    {
      name: 'missing check',
      checkRuns: defaultCheckRunsJson([
        { id: 1, name: 'ci-ok', status: 'completed', conclusion: 'success' },
        { id: 2, name: 'pr-ok', status: 'completed', conclusion: 'success' },
      ]),
      expectedContext: 'CodeQL',
    },
    {
      name: 'pending check-run',
      checkRuns: defaultCheckRunsJson([
        { id: 1, name: 'ci-ok', status: 'in_progress', conclusion: null },
        { id: 2, name: 'pr-ok', status: 'completed', conclusion: 'success' },
        { id: 3, name: 'CodeQL', status: 'completed', conclusion: 'success' },
      ]),
      expectedContext: 'ci-ok',
    },
    {
      name: 'failed check-run',
      checkRuns: defaultCheckRunsJson([
        { id: 1, name: 'ci-ok', status: 'completed', conclusion: 'success' },
        { id: 2, name: 'pr-ok', status: 'completed', conclusion: 'failure' },
        { id: 3, name: 'CodeQL', status: 'completed', conclusion: 'success' },
      ]),
      expectedContext: 'pr-ok',
    },
    {
      name: 'pending commit status',
      checkRuns: defaultCheckRunsJson([
        { id: 1, name: 'ci-ok', status: 'completed', conclusion: 'success' },
        { id: 2, name: 'pr-ok', status: 'completed', conclusion: 'success' },
      ]),
      status: defaultStatusJson([{ context: 'CodeQL', state: 'pending' }]),
      expectedContext: 'CodeQL',
    },
  ];
  for (const c of cases) {
    const h = makeHarness(t, {
      env: { GITHUB_EVENT_NAME: 'issue_comment', GITHUB_ACTOR: 'maintainer' },
      event: {
        issue: { number: PR_NUM, pull_request: { url: 'https://api.github.com/pulls/64' }, labels: [] },
        comment: { body: '/merge' },
      },
      gh: authorizeGhRouter({ checkRuns: c.checkRuns, status: c.status }),
    });
    assert.equal(await runMerge(['--authorize'], h.io), 0, c.name);
    assert.equal(h.outputs.authorized, 'false', c.name);
    assert.equal(h.outputs.cleanup, 'true', c.name);
    assert.ok(h.outputs.reason.includes(c.expectedContext), `${c.name}: reason=${h.outputs.reason}`);
    assert.match(h.outputs.remediation, /\/merge/, c.name);
    assert.equal(h.outputs.remediation.includes('ready-to-merge'), false, c.name);
  }
});

test('REQ-BLD-135 --authorize outputs authorized=true, pr_number, and head_sha for admin or maintain actor when all live required checks succeed across paginated check-runs and commit statuses', async (t) => {
  const actorPermissions = [
    { permission: 'admin', role_name: 'admin' },
    { permission: 'write', role_name: 'maintain' },
    { permission: 'maintain', role_name: 'maintain' },
  ];
  // Paginated rules across two pages, paginated check-runs (including an earlier failed run superseded by a newer successful rerun), plus commit status.
  const paginatedRules =
    JSON.stringify([{ type: 'required_status_checks', parameters: { required_status_checks: [{ context: 'ci-ok' }, { context: 'pr-ok' }] } }]) +
    JSON.stringify([{ type: 'required_status_checks', parameters: { required_status_checks: [{ context: 'CodeQL' }, { context: 'legacy-status' }] } }]);
  const paginatedCheckRuns =
    defaultCheckRunsJson([
      { id: 10, name: 'ci-ok', status: 'completed', conclusion: 'failure' },
      { id: 11, name: 'pr-ok', status: 'completed', conclusion: 'success' },
    ]) +
    defaultCheckRunsJson([
      { id: 20, name: 'ci-ok', status: 'completed', conclusion: 'success' },
      { id: 21, name: 'CodeQL', status: 'completed', conclusion: 'success' },
    ]);
  const paginatedStatus = defaultStatusJson([{ context: 'other', state: 'success' }]) + defaultStatusJson([{ context: 'legacy-status', state: 'success' }]);

  for (const perm of actorPermissions) {
    const h = makeHarness(t, {
      env: { GITHUB_EVENT_NAME: 'issue_comment', GITHUB_ACTOR: 'maintainer' },
      event: {
        issue: { number: PR_NUM, pull_request: { url: 'https://api.github.com/pulls/64' }, labels: [] },
        comment: { body: '/merge\n' },
      },
      gh: authorizeGhRouter({
        permission: { status: 0, stdout: JSON.stringify(perm), stderr: '' },
        rules: paginatedRules,
        checkRuns: paginatedCheckRuns,
        status: paginatedStatus,
      }),
    });
    assert.equal(await runMerge(['--authorize'], h.io), 0, JSON.stringify(perm));
    assert.equal(h.outputs.authorized, 'true', JSON.stringify(perm));
    assert.equal(h.outputs.cleanup, 'false', JSON.stringify(perm));
    assert.equal(h.outputs.pr_number, String(PR_NUM), JSON.stringify(perm));
    assert.equal(h.outputs.head_sha, HEAD_SHA, JSON.stringify(perm));
  }
});

test('REQ-BLD-135 --report-block posts the refusal/remediation comment with zero label removals and /merge-only default remediation', async (t) => {
  const h = makeHarness(t, {
    env: {
      MERGE_PR_NUMBER: String(PR_NUM),
      MERGE_REASON: 'Required checks not green: ci-ok (pending).',
      MERGE_REMEDIATION: 'Wait for checks to pass, then re-comment /merge.',
    },
    gh: (args) => {
      if (args.includes('DELETE')) return { status: 0, stdout: '', stderr: '' };
      if (args.includes('POST')) return { status: 0, stdout: '{}', stderr: '' };
      return { status: 1, stdout: '', stderr: `unexpected gh: ${args.join(' ')}` };
    },
  });
  assert.equal(await runMerge(['--report-block'], h.io), 0);
  assert.equal(h.labelRemovals.length, 0);
  assert.equal(h.comments.length, 1);
  assert.equal(h.comments[0].pr, String(PR_NUM));
  assert.ok(h.comments[0].body.includes('Required checks not green: ci-ok (pending).'));
  assert.ok(h.comments[0].body.includes('Wait for checks to pass, then re-comment /merge.'));
  assert.equal(h.comments[0].body.includes('ready-to-merge'), false);

  const hDefault = makeHarness(t, {
    env: { MERGE_PR_NUMBER: String(PR_NUM) },
    gh: (args) => {
      if (args.includes('DELETE')) return { status: 0, stdout: '', stderr: '' };
      if (args.includes('POST')) return { status: 0, stdout: '{}', stderr: '' };
      return { status: 1, stdout: '', stderr: `unexpected gh: ${args.join(' ')}` };
    },
  });
  assert.equal(await runMerge(['--report-block'], hDefault.io), 0);
  assert.equal(hDefault.labelRemovals.length, 0);
  assert.equal(hDefault.comments.length, 1);
  assert.match(hDefault.comments[0].body, /\/merge/);
  assert.equal(hDefault.comments[0].body.includes('ready-to-merge'), false);
});

// --- REQ-BLD-136: RS256 App JWT, attest squash-body, TOCTOU guard, scoped viewsesh-bot token, REST squash-merge, and failure actions ---

test('REQ-BLD-136 mintAppJwt signs a valid RS256 GitHub App JWT verifiable with the RSA public key', () => {
  const now = 1_700_000_000;
  const jwt = mintAppJwt('987654', TEST_KEYPAIR.privateKey, now);
  const parts = jwt.split('.');
  assert.equal(parts.length, 3, `expected 3 JWT segments, got ${parts.length}`);
  const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) as { alg: string; typ: string };
  const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as { iss: string; iat: number; exp: number };
  assert.equal(header.alg, 'RS256');
  assert.equal(header.typ, 'JWT');
  assert.equal(payload.iss, '987654');
  assert.ok(payload.iat <= now, `iat ${payload.iat} <= now ${now}`);
  assert.ok(payload.exp > now, `exp ${payload.exp} > now ${now}`);
  assert.ok(payload.exp - payload.iat <= 600, `lifetime ${payload.exp - payload.iat} <= 600s`);

  const verifier = createVerify('RSA-SHA256');
  verifier.update(`${parts[0]}.${parts[1]}`);
  verifier.end();
  assert.equal(verifier.verify(TEST_KEYPAIR.publicKey, Buffer.from(parts[2], 'base64url')), true, 'RS256 signature must verify');
});

test('REQ-BLD-136 --execute runs attest squash-body with --author jose@nobul.tech, checks head SHA, mints viewsesh-bot token strictly scoped to contents and pull_requests write, makes zero label removals, and squash-merges via REST without author_email', async (t) => {
  const squashSubject = 'feat(ci): add merge workflow (#64)';
  const squashBody = '- test: add RED tests\n- feat: implement merge.yml\n\nAgent-Attestation: v=1; role=implementer\n';
  const appToken = 'ghs_test_installation_token_000001';

  const h = makeHarness(t, {
    env: {
      MERGE_PR_NUMBER: String(PR_NUM),
      MERGE_HEAD_SHA: HEAD_SHA,
      VIEWSESH_APP_ID: '987654',
      VIEWSESH_APP_PRIVATE_KEY: TEST_KEYPAIR.privateKey,
    },
    gh: (args) => {
      if (args.includes('DELETE')) return { status: 0, stdout: '', stderr: '' };
      return { status: 1, stdout: '', stderr: `unexpected gh: ${args.join(' ')}` };
    },
    attest: (args, writeBody) => {
      const bodyIdx = args.indexOf('--body-file');
      assert.ok(bodyIdx !== -1 && args[bodyIdx + 1] !== undefined, `expected --body-file in ${args.join(' ')}`);
      writeBody(args[bodyIdx + 1], squashBody);
      return {
        status: 0,
        stdout: `subject: ${squashSubject}\nauthor-email: jose@nobul.tech\nhead: ${HEAD_SHA}\n`,
        stderr: '',
      };
    },
    http: (req) => {
      if (req.method === 'GET' && req.url === `https://api.github.com/repos/${REPO}/installation`) {
        const bearer = req.headers.Authorization ?? req.headers.authorization ?? '';
        assert.ok(bearer.startsWith('Bearer '), 'installation lookup must use Bearer JWT');
        const jwt = bearer.slice('Bearer '.length);
        const [h64, p64, s64] = jwt.split('.');
        const verifier = createVerify('RSA-SHA256');
        verifier.update(`${h64}.${p64}`);
        verifier.end();
        assert.equal(verifier.verify(TEST_KEYPAIR.publicKey, Buffer.from(s64, 'base64url')), true, 'JWT signature must verify');
        return { status: 200, text: JSON.stringify({ id: 424242 }) };
      }
      if (req.method === 'POST' && req.url === 'https://api.github.com/app/installations/424242/access_tokens') {
        const body = JSON.parse(req.body ?? '{}') as { repositories?: string[]; permissions?: Record<string, string> };
        assert.deepEqual(body.repositories, ['viewsesh']);
        assert.deepEqual(body.permissions, { contents: 'write', pull_requests: 'write' });
        assert.equal(Object.hasOwn(body.permissions ?? {}, 'workflows'), false, 'merge token must never request workflows permission');
        return { status: 201, text: JSON.stringify({ token: appToken }) };
      }
      if (req.method === 'PUT' && req.url === `https://api.github.com/repos/${REPO}/pulls/${PR_NUM}/merge`) {
        assert.equal(req.headers.Authorization ?? req.headers.authorization, `Bearer ${appToken}`);
        const body = JSON.parse(req.body ?? '{}') as Record<string, unknown>;
        assert.equal(body.merge_method, 'squash');
        assert.equal(body.sha, HEAD_SHA);
        assert.equal(body.commit_title, squashSubject);
        assert.equal(body.commit_message, squashBody);
        assert.equal(Object.hasOwn(body, 'author_email'), false, 'must NOT override author_email');
        return { status: 200, text: JSON.stringify({ sha: '3333333333333333333333333333333333333333', merged: true }) };
      }
      return { status: 500, text: `unexpected http: ${req.method} ${req.url}` };
    },
  });

  const code = await runMerge(['--execute'], h.io);
  assert.equal(code, 0, h.stderr.join('\n'));
  assert.equal(h.attestCalls.length, 1);
  assert.ok(h.attestCalls[0].includes('squash-body'));
  assert.ok(h.attestCalls[0].includes(String(PR_NUM)));
  assert.ok(h.attestCalls[0].includes('--author'));
  assert.ok(h.attestCalls[0].includes('jose@nobul.tech'));
  assert.equal(h.labelRemovals.length, 0);
  assert.equal(h.ghCalls.length, 0, 'happy-path execute must make zero gh calls');
  assert.equal(h.comments.length, 0);
  assert.equal(h.stdout.join('\n').includes('ready-to-merge'), false);
  assert.equal(h.httpCalls.length, 3);
  assert.deepEqual(h.tempDirsRemoved, h.tempDirsCreated, 'temp directory cleaned up');
});

test('REQ-BLD-136 --execute on attest squash-body fault makes zero label removals, posts error + /merge-only remediation comment, and exits non-zero without merging', async (t) => {
  const h = makeHarness(t, {
    env: {
      MERGE_PR_NUMBER: String(PR_NUM),
      MERGE_HEAD_SHA: HEAD_SHA,
      VIEWSESH_APP_ID: '987654',
      VIEWSESH_APP_PRIVATE_KEY: TEST_KEYPAIR.privateKey,
    },
    gh: () => ({ status: 0, stdout: '{}', stderr: '' }),
    attest: () => ({
      status: 1,
      stdout: 'abcdef123456 missing Agent-Attestation trailer\nattest: 1 commit at fault in pull request #64',
      stderr: '',
    }),
  });
  const code = await runMerge(['--execute'], h.io);
  assert.notEqual(code, 0);
  assert.equal(h.httpCalls.length, 0, 'must not mint App token or merge on attest fault');
  assert.equal(h.labelRemovals.length, 0);
  assert.equal(h.comments.length, 1);
  assert.match(h.comments[0].body, /abcdef123456/);
  assert.match(h.comments[0].body, /remediation/i);
  assert.match(h.comments[0].body, /\/merge/);
  assert.equal(h.comments[0].body.includes('ready-to-merge'), false);
  assert.equal(h.stderr.join('\n').includes('ready-to-merge'), false);
});

test('REQ-BLD-136 --execute on TOCTOU head SHA mismatch makes zero label removals, posts mismatch + /merge-only remediation comment, and exits non-zero without merging', async (t) => {
  const h = makeHarness(t, {
    env: {
      MERGE_PR_NUMBER: String(PR_NUM),
      MERGE_HEAD_SHA: HEAD_SHA,
      VIEWSESH_APP_ID: '987654',
      VIEWSESH_APP_PRIVATE_KEY: TEST_KEYPAIR.privateKey,
    },
    gh: () => ({ status: 0, stdout: '{}', stderr: '' }),
    attest: (args, writeBody) => {
      writeBody(args[args.indexOf('--body-file') + 1], '- commit\n\nAgent-Attestation: v=1\n');
      return {
        status: 0,
        stdout: `subject: feat: change (#64)\nauthor-email: jose@nobul.tech\nhead: ${OTHER_SHA}\n`,
        stderr: '',
      };
    },
  });
  const code = await runMerge(['--execute'], h.io);
  assert.notEqual(code, 0);
  assert.equal(h.httpCalls.length, 0, 'must not merge when head SHA drifted');
  assert.equal(h.labelRemovals.length, 0);
  assert.equal(h.comments.length, 1);
  assert.ok(h.comments[0].body.includes(HEAD_SHA) || h.comments[0].body.includes(HEAD_SHA.slice(0, 12)));
  assert.ok(h.comments[0].body.includes(OTHER_SHA) || h.comments[0].body.includes(OTHER_SHA.slice(0, 12)));
  assert.match(h.comments[0].body, /remediation/i);
  assert.match(h.comments[0].body, /\/merge/);
  assert.equal(h.comments[0].body.includes('ready-to-merge'), false);
  assert.equal(h.stderr.join('\n').includes('ready-to-merge'), false);
});

test('REQ-BLD-136 --execute on GitHub App token minting error makes zero label removals, posts error + remediation comment without leaking key material or ready-to-merge, and exits non-zero without merging', async (t) => {
  const h = makeHarness(t, {
    env: {
      MERGE_PR_NUMBER: String(PR_NUM),
      MERGE_HEAD_SHA: HEAD_SHA,
      VIEWSESH_APP_ID: '987654',
      VIEWSESH_APP_PRIVATE_KEY: TEST_KEYPAIR.privateKey,
    },
    gh: () => ({ status: 0, stdout: '{}', stderr: '' }),
    attest: (args, writeBody) => {
      writeBody(args[args.indexOf('--body-file') + 1], '- commit\n\nAgent-Attestation: v=1\n');
      return {
        status: 0,
        stdout: `subject: feat: change (#64)\nauthor-email: jose@nobul.tech\nhead: ${HEAD_SHA}\n`,
        stderr: '',
      };
    },
    http: () => ({ status: 401, text: '{"message":"A JSON web token could not be decoded"}' }),
  });
  const code = await runMerge(['--execute'], h.io);
  assert.notEqual(code, 0);
  assert.equal(h.labelRemovals.length, 0);
  assert.equal(h.comments.length, 1);
  assert.match(h.comments[0].body, /401/);
  assert.match(h.comments[0].body, /remediation/i);
  assert.equal(h.comments[0].body.includes('ready-to-merge'), false);
  assert.equal(h.stderr.join('\n').includes('ready-to-merge'), false);
  assert.equal(h.comments[0].body.includes('PRIVATE KEY'), false, 'must never leak private key');
  assert.equal(h.stderr.join('\n').includes('PRIVATE KEY'), false, 'must never leak private key');
});

for (const status of [403, 405, 409, 422, 500]) {
  test(`REQ-BLD-136 --execute on REST merge HTTP ${status} makes zero label removals, posts status/message + /merge-only remediation comment, and exits non-zero`, async (t) => {
    const h = makeHarness(t, {
      env: {
        MERGE_PR_NUMBER: String(PR_NUM),
        MERGE_HEAD_SHA: HEAD_SHA,
        VIEWSESH_APP_ID: '987654',
        VIEWSESH_APP_PRIVATE_KEY: TEST_KEYPAIR.privateKey,
      },
      gh: () => ({ status: 0, stdout: '{}', stderr: '' }),
      attest: (args, writeBody) => {
        writeBody(args[args.indexOf('--body-file') + 1], '- commit\n\nAgent-Attestation: v=1\n');
        return {
          status: 0,
          stdout: `subject: feat: change (#64)\nauthor-email: jose@nobul.tech\nhead: ${HEAD_SHA}\n`,
          stderr: '',
        };
      },
      http: (req) => {
        if (req.url.endsWith('/installation')) return { status: 200, text: JSON.stringify({ id: 424242 }) };
        if (req.url.endsWith('/access_tokens')) {
          const body = JSON.parse(req.body ?? '{}') as { permissions?: Record<string, string> };
          assert.deepEqual(body.permissions, { contents: 'write', pull_requests: 'write' });
          assert.equal(Object.hasOwn(body.permissions ?? {}, 'workflows'), false);
          return { status: 201, text: JSON.stringify({ token: 'ghs_tok' }) };
        }
        if (req.url.endsWith(`/pulls/${PR_NUM}/merge`)) {
          return { status, text: JSON.stringify({ message: `Simulated merge failure ${status}` }) };
        }
        return { status: 500, text: 'unexpected' };
      },
    });
    const code = await runMerge(['--execute'], h.io);
    assert.notEqual(code, 0);
    assert.equal(h.labelRemovals.length, 0);
    assert.equal(h.comments.length, 1);
    assert.ok(h.comments[0].body.includes(String(status)));
    assert.ok(h.comments[0].body.includes(`Simulated merge failure ${status}`));
    assert.match(h.comments[0].body, /remediation/i);
    assert.match(h.comments[0].body, /\/merge/);
    assert.equal(h.comments[0].body.includes('ready-to-merge'), false);
    assert.equal(h.stderr.join('\n').includes('ready-to-merge'), false);
  });
}

test('REQ-BLD-135 --authorize exit-3 internal error prints D40ff-008 actionable /merge-only recovery guidance on stderr', async (t) => {
  const h = makeHarness(t, {
    env: { GITHUB_EVENT_NAME: 'issue_comment', GITHUB_ACTOR: 'maintainer' },
    event: {
      issue: { number: PR_NUM, pull_request: { url: 'https://api.github.com/pulls/64' }, labels: [] },
      comment: { body: '/merge' },
    },
    gh: () => ({ status: 1, stdout: '', stderr: 'HTTP 502 Bad Gateway' }),
  });
  assert.equal(await runMerge(['--authorize'], h.io), 3);
  const errText = h.stderr.join('\n');
  assert.match(errText, /recovery/i);
  assert.match(errText, /\/merge/);
  assert.equal(errText.includes('ready-to-merge'), false);
  assert.match(errText, /COMMIT_MESSAGES|attest squash-body/);
});

test('REQ-BLD-136 --execute prints /merge-only Remediation to stderr with zero label removals even when posting the failure comment throws', async (t) => {
  const h = makeHarness(t, {
    env: {
      MERGE_PR_NUMBER: String(PR_NUM),
      MERGE_HEAD_SHA: HEAD_SHA,
      VIEWSESH_APP_ID: '987654',
      VIEWSESH_APP_PRIVATE_KEY: TEST_KEYPAIR.privateKey,
    },
    gh: (args) => {
      if (args.includes('DELETE')) return { status: 0, stdout: '', stderr: '' };
      if (args.includes('POST')) return { status: 1, stdout: '', stderr: 'HTTP 500 comment API failed' };
      return { status: 0, stdout: '{}', stderr: '' };
    },
    attest: () => ({ status: 1, stdout: 'deadbeef1234 missing trailer', stderr: '' }),
  });
  assert.equal(await runMerge(['--execute'], h.io), 1);
  assert.equal(h.labelRemovals.length, 0);
  const errText = h.stderr.join('\n');
  assert.match(errText, /Remediation:/);
  assert.match(errText, /RFC-0007|\/merge/i);
  assert.equal(errText.includes('ready-to-merge'), false);
});

test('REQ-BLD-136 childEnv strips VIEWSESH_APP_ID and VIEWSESH_APP_PRIVATE_KEY while keeping GH_TOKEN', () => {
  const scrubbed = childEnv({
    GH_TOKEN: 'ghs_workflow',
    VIEWSESH_APP_ID: '987654',
    VIEWSESH_APP_PRIVATE_KEY: 'secret-pem',
    PATH: '/usr/bin',
  });
  assert.equal(scrubbed.GH_TOKEN, 'ghs_workflow');
  assert.equal(scrubbed.PATH, '/usr/bin');
  assert.equal(Object.hasOwn(scrubbed, 'VIEWSESH_APP_ID'), false);
  assert.equal(Object.hasOwn(scrubbed, 'VIEWSESH_APP_PRIVATE_KEY'), false);
});
