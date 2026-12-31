// Tests for automated progress-rotation PR job (`npm run ci:progress-rotate` /
// `tools/ci/src/progress-rotate-pr.ts`) and `.github/workflows/progress-rotate.yml`:
// RFC-0015 REQ-PRC-133, which supersedes REQ-PRC-104; D7141-122, D717a-015, D8326-006.
//
// The module is loaded inside each test, so while it is missing every test
// fails by an assertion that names it (REQ-BLD-043), not by an import error.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { generateKeyPairSync } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import type { TestContext } from 'node:test';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');

type ProgressRotatePrOp = {
  repo: string;
  branch: string;
  title: string;
  body: string;
  token: string;
  files: Record<string, string>;
};

type ProgressRotatePrResult = {
  exitCode: number;
  inactive: boolean;
  summaryMarkdown: string;
  pr?: { url: string; action: 'created' | 'updated'; branch?: string };
  [key: string]: unknown;
};

type ProgressRotatePrDeps = {
  fetch?: typeof globalThis.fetch;
  mintToken?: (repo: string, id: string, key: string, perms: Record<string, string>) => Promise<string>;
  openOrUpdatePr?: (op: ProgressRotatePrOp) => Promise<{ url: string; action: 'created' | 'updated' }>;
  stdout?: (text: string) => void;
  stderr?: (text: string) => void;
  writeSummary?: (summaryPath: string, markdown: string) => void;
};

type ProgressRotatePrOptions = {
  root: string;
  repo?: string;
  dryRun?: boolean;
  keepEntries?: number;
  env?: NodeJS.ProcessEnv;
};

type ProgressRotatePrModule = {
  runProgressRotatePr: (opts: ProgressRotatePrOptions, deps?: ProgressRotatePrDeps) => Promise<ProgressRotatePrResult>;
  main: (argv: string[], cwd?: string, env?: NodeJS.ProcessEnv, deps?: ProgressRotatePrDeps) => Promise<number>;
};

const load = async (): Promise<ProgressRotatePrModule> =>
  (await import('../src/progress-rotate-pr.ts').catch((e: unknown) =>
    assert.fail(`tools/ci/src/progress-rotate-pr.ts did not load: ${String(e)}`),
  )) as unknown as ProgressRotatePrModule;

function makeTempRepo(t: TestContext, files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-progress-rotate-pr-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf8');
  }
  return dir;
}

function makeProgress(entryCount: number): string {
  const entries = Array.from({ length: entryCount }, (_, i) => {
    const day = String(21 - i).padStart(2, '0');
    return `## 2026-12-${day}: session s${i + 1} (Antigravity, test)\n\n- **Done:**\n  - Synthetic entry ${i + 1}.\n`;
  });
  return `# Progress log\n\nSynthetic progress log.\n\n${entries.join('\n')}`;
}

test('REQ-PRC-133 runProgressRotatePr is a clean no-op when no rotation is needed', async (t) => {
  const { runProgressRotatePr } = await load();
  const root = makeTempRepo(t, { 'docs/progress.md': makeProgress(3) });
  const summaryPath = path.join(root, 'step-summary.md');
  const summaries: string[] = [];
  let mintCalls = 0;
  let prCalls = 0;

  const res = await runProgressRotatePr(
    {
      root,
      repo: 'nobul-tech/viewsesh',
      env: { VIEWSESH_APP_ID: '123', VIEWSESH_APP_PRIVATE_KEY: 'KEY', GITHUB_STEP_SUMMARY: summaryPath },
    },
    {
      mintToken: async () => {
        mintCalls += 1;
        return 'ghs_should_not_be_minted';
      },
      openOrUpdatePr: async () => {
        prCalls += 1;
        return { url: 'https://example.invalid/pr/1', action: 'created' };
      },
      writeSummary: (_p, md) => summaries.push(md),
    },
  );

  assert.equal(res.exitCode, 0);
  assert.equal(mintCalls, 0, 'does not mint token when clean');
  assert.equal(prCalls, 0, 'opens no PR when clean');
  assert.equal(summaries.length, 1, 'writes step summary');
  assert.ok(res.summaryMarkdown.length > 0);
});

// check-refs-allow: REQ-PRC-104 — legacy workflow-mechanics test awaiting #241 REQ-PRC-133 scheduled-workflow coverage
test('REQ-PRC-104 runProgressRotatePr exits 0 with inactive summary when App secrets are unset (D7141-122, D717a-015)', async (t) => {
  const { runProgressRotatePr } = await load();
  const root = makeTempRepo(t, { 'docs/progress.md': makeProgress(4) });
  const summaryPath = path.join(root, 'step-summary.md');
  const summaries: string[] = [];
  let prCalls = 0;

  const res = await runProgressRotatePr(
    {
      root,
      repo: 'nobul-tech/viewsesh',
      env: { GITHUB_STEP_SUMMARY: summaryPath },
    },
    {
      openOrUpdatePr: async () => {
        prCalls += 1;
        return { url: 'https://example.invalid/pr/1', action: 'created' };
      },
      writeSummary: (_p, md) => summaries.push(md),
    },
  );

  assert.equal(res.exitCode, 0);
  assert.equal(res.inactive, true);
  assert.equal(prCalls, 0, 'opens no PR when App secrets are unset');
  assert.equal(summaries.length, 1);
  assert.match(summaries[0]!, /VIEWSESH_APP_ID|inactive/i);
});

test('REQ-PRC-133 mints least-privilege token without workflows:write, masks token in GitHub Actions, and opens/updates chore/progress-rotate PR (D7141-122, D717a-015)', async (t) => {
  const { runProgressRotatePr, main } = await load();
  const root = makeTempRepo(t, { 'docs/progress.md': makeProgress(4) });
  const mintedPerms: Array<Record<string, string>> = [];
  const prs: ProgressRotatePrOp[] = [];
  const out: string[] = [];

  const res = await runProgressRotatePr(
    {
      root,
      repo: 'nobul-tech/viewsesh',
      env: {
        VIEWSESH_APP_ID: '123',
        VIEWSESH_APP_PRIVATE_KEY: 'KEY',
        GITHUB_ACTIONS: 'true',
      },
    },
    {
      mintToken: async (_repo, _id, _key, perms) => {
        mintedPerms.push(perms);
        return 'ghs_fake_progress_token';
      },
      openOrUpdatePr: async (op) => {
        prs.push(op);
        return { url: 'https://github.com/nobul-tech/viewsesh/pull/999', action: 'created' };
      },
      stdout: (s) => out.push(s),
    },
  );

  assert.equal(res.exitCode, 0);
  assert.equal(res.inactive, false);
  assert.deepEqual(mintedPerms, [{ contents: 'write', pull_requests: 'write' }], 'least-privilege permissions only; never workflows:write');
  assert.ok(out.join('').includes('::add-mask::ghs_fake_progress_token\n'), 'masks minted token when GITHUB_ACTIONS is true');

  assert.equal(prs.length, 1);
  const op = prs[0]!;
  assert.equal(op.branch, 'chore/progress-rotate');
  assert.match(op.title, /^chore\(docs\): archive historical progress entries \(.+\)$/);
  assert.ok(op.body.includes('Depends on: none'), 'PR body includes Depends on: none');
  assert.ok(op.body.includes('## Summary'), 'PR body includes ## Summary');
  assert.ok(op.body.includes('## Test changes'), 'PR body includes ## Test changes');
  assert.ok(op.body.includes('## Review after'), 'PR body includes ## Review after');
  assert.ok(op.body.includes('## Evidence'), 'PR body includes ## Evidence');

  const changedPaths = Object.keys(op.files).sort();
  assert.deepEqual(changedPaths, ['docs/progress-history/2026-12.md', 'docs/progress.md']);

  // CLI main supports --help and --dry-run.
  const helpOut: string[] = [];
  assert.equal(await main(['--help'], root, {}, { stdout: (s) => helpOut.push(s) }), 0);
  assert.match(helpOut.join(''), /--dry-run/);

  const dryOut: string[] = [];
  assert.equal(await main(['--dry-run', '--root', root], root, {}, { stdout: (s) => dryOut.push(s) }), 0);
  assert.ok(dryOut.join('').length > 0);
});

test('REQ-PRC-133 .github/workflows/progress-rotate.yml enforces least privilege, triggers, pinned checkout, and npm run ci:progress-rotate (D7141-122, D717a-015)', () => {
  const wfPath = path.join(REPO_ROOT, '.github', 'workflows', 'progress-rotate.yml');
  assert.equal(fs.existsSync(wfPath), true, '.github/workflows/progress-rotate.yml must exist');
  const raw = fs.readFileSync(wfPath, 'utf8');

  assert.match(raw, /^permissions:\s*\{\}\s*$/m, 'top-level permissions: {}');
  assert.match(raw, /\bpush:\s*$/m, 'triggers on push');
  assert.match(raw, /branches:\s*\n\s*-\s*main\b/, 'push targets main branch');
  assert.match(raw, /docs\/progress\.md/, 'push paths filter includes docs/progress.md');
  assert.match(raw, /\bschedule:\s*$/m, 'triggers on schedule');
  assert.match(raw, /\bworkflow_dispatch:\s*$/m, 'triggers on workflow_dispatch');
  assert.match(raw, /permissions:\s*\n\s*contents:\s*read\b/, 'job permissions limited to contents: read');
  assert.match(raw, /actions\/checkout@[0-9a-f]{40}\b/, 'actions/checkout pinned to 40-char SHA');
  assert.match(raw, /persist-credentials:\s*false\b/, 'checkout disables persist-credentials');
  assert.match(raw, /npm run ci:progress-rotate\b/, 'runs npm run ci:progress-rotate');
});

function jsonResp(body: unknown, status = 200): Response {
  return new Response(typeof body === 'string' ? body : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function makeEphemeralRsaPem(): string {
  const { privateKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    publicKeyEncoding: { type: 'spki', format: 'pem' },
  });
  return privateKey;
}

// check-refs-allow: REQ-PRC-104 — legacy workflow-mechanics test awaiting #241 REQ-PRC-133 scheduled-workflow coverage
test('REQ-PRC-104 default wiring mints App token with RSA key, creates branch/PR via per-segment ref URL, and writes GITHUB_STEP_SUMMARY on disk', async (t) => {
  const { runProgressRotatePr } = await load();
  const root = makeTempRepo(t, { 'docs/progress.md': makeProgress(4) });
  const summaryPath = path.join(root, 'step-summary.md');
  const privateKey = makeEphemeralRsaPem();
  const calls: Array<{ method: string; url: string; body?: unknown }> = [];
  const out: string[] = [];

  const fetchMock: typeof globalThis.fetch = async (input, init) => {
    const url = String(input);
    const method = init?.method ?? 'GET';
    const body = typeof init?.body === 'string' ? (JSON.parse(init.body) as Record<string, unknown>) : undefined;
    calls.push({ method, url, body });

    if (method === 'GET' && url === 'https://api.github.com/repos/nobul-tech/viewsesh/installation') {
      const auth = (init?.headers as Record<string, string> | undefined)?.Authorization ?? '';
      assert.match(auth, /^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/, 'sends signed App JWT');
      return jsonResp({ id: 777 });
    }
    if (method === 'POST' && url === 'https://api.github.com/app/installations/777/access_tokens') {
      assert.deepEqual(body, { repositories: ['viewsesh'], permissions: { contents: 'write', pull_requests: 'write' } });
      return jsonResp({ token: 'ghs_default_minted_token' });
    }
    if (method === 'GET' && url === 'https://api.github.com/repos/nobul-tech/viewsesh/git/ref/heads/main') {
      return jsonResp({ object: { sha: 'base-sha-1' } });
    }
    if (method === 'GET' && url === 'https://api.github.com/repos/nobul-tech/viewsesh/git/commits/base-sha-1') {
      return jsonResp({ tree: { sha: 'base-tree-sha-1' } });
    }
    if (method === 'POST' && url === 'https://api.github.com/repos/nobul-tech/viewsesh/git/blobs') {
      return jsonResp({ sha: `blob-sha-${calls.length}` });
    }
    if (method === 'POST' && url === 'https://api.github.com/repos/nobul-tech/viewsesh/git/trees') {
      return jsonResp({ sha: 'tree-sha-1' });
    }
    if (method === 'POST' && url === 'https://api.github.com/repos/nobul-tech/viewsesh/git/commits') {
      return jsonResp({ sha: 'commit-sha-1' });
    }
    if (method === 'GET' && url === 'https://api.github.com/repos/nobul-tech/viewsesh/git/ref/heads/chore/progress-rotate') {
      return jsonResp({ message: 'Not Found' }, 404);
    }
    if (method === 'POST' && url === 'https://api.github.com/repos/nobul-tech/viewsesh/git/refs') {
      assert.deepEqual(body, { ref: 'refs/heads/chore/progress-rotate', sha: 'commit-sha-1' });
      return jsonResp({ ref: 'refs/heads/chore/progress-rotate' }, 201);
    }
    if (method === 'GET' && url.startsWith('https://api.github.com/repos/nobul-tech/viewsesh/pulls?')) {
      return jsonResp([]);
    }
    if (method === 'POST' && url === 'https://api.github.com/repos/nobul-tech/viewsesh/pulls') {
      return jsonResp({ html_url: 'https://github.com/nobul-tech/viewsesh/pull/1001' }, 201);
    }
    assert.fail(`Unexpected fetch call: ${method} ${url}`);
  };

  const res = await runProgressRotatePr(
    {
      root,
      repo: 'nobul-tech/viewsesh',
      env: {
        VIEWSESH_APP_ID: '42',
        VIEWSESH_APP_PRIVATE_KEY: privateKey,
        GITHUB_ACTIONS: 'true',
        GITHUB_STEP_SUMMARY: summaryPath,
      },
    },
    { fetch: fetchMock, stdout: (s) => out.push(s) },
  );

  assert.equal(res.exitCode, 0);
  assert.equal(res.inactive, false);
  assert.deepEqual(res.pr, {
    url: 'https://github.com/nobul-tech/viewsesh/pull/1001',
    action: 'created',
    branch: 'chore/progress-rotate',
  });
  assert.ok(out.join('').includes('::add-mask::ghs_default_minted_token\n'));
  assert.equal(
    calls.some((c) => c.url.includes('chore%2Fprogress-rotate') && c.url.includes('/git/ref')),
    false,
    'never percent-encodes branch slash in git ref path',
  );
  assert.equal(fs.existsSync(summaryPath), true, 'writes real GITHUB_STEP_SUMMARY file on disk');
  const summaryOnDisk = fs.readFileSync(summaryPath, 'utf8');
  assert.equal(
    summaryOnDisk.split('\n').some((line) => line === '- PR (created) on `chore/progress-rotate`: https://github.com/nobul-tech/viewsesh/pull/1001'),
    true,
  );
});

// check-refs-allow: REQ-PRC-104 — legacy workflow-mechanics test awaiting #241 REQ-PRC-133 scheduled-workflow coverage
test('REQ-PRC-104 default wiring updates existing chore/progress-rotate branch and PR via PATCH', async (t) => {
  const { runProgressRotatePr } = await load();
  const root = makeTempRepo(t, { 'docs/progress.md': makeProgress(4) });
  const privateKey = makeEphemeralRsaPem();
  const calls: Array<{ method: string; url: string }> = [];

  const fetchMock: typeof globalThis.fetch = async (input, init) => {
    const url = String(input);
    const method = init?.method ?? 'GET';
    calls.push({ method, url });

    if (method === 'GET' && url.endsWith('/installation')) return jsonResp({ id: 777 });
    if (method === 'POST' && url.endsWith('/access_tokens')) return jsonResp({ token: 'ghs_update_token' });
    if (method === 'GET' && url.endsWith('/git/ref/heads/main')) return jsonResp({ object: { sha: 'base-sha-2' } });
    if (method === 'GET' && url.endsWith('/git/commits/base-sha-2')) return jsonResp({ tree: { sha: 'base-tree-sha-2' } });
    if (method === 'POST' && url.endsWith('/git/blobs')) return jsonResp({ sha: `blob-${calls.length}` });
    if (method === 'POST' && url.endsWith('/git/trees')) return jsonResp({ sha: 'tree-sha-2' });
    if (method === 'POST' && url.endsWith('/git/commits')) return jsonResp({ sha: 'commit-sha-2' });
    if (method === 'GET' && url.endsWith('/git/ref/heads/chore/progress-rotate')) return jsonResp({ object: { sha: 'old-head' } });
    if (method === 'PATCH' && url.endsWith('/git/refs/heads/chore/progress-rotate')) return jsonResp({ object: { sha: 'commit-sha-2' } });
    if (method === 'GET' && url.includes('/pulls?')) return jsonResp([{ number: 55 }]);
    if (method === 'PATCH' && url.endsWith('/pulls/55')) return jsonResp({ html_url: 'https://github.com/nobul-tech/viewsesh/pull/55' });
    assert.fail(`Unexpected fetch call: ${method} ${url}`);
  };

  const res = await runProgressRotatePr(
    {
      root,
      repo: 'nobul-tech/viewsesh',
      env: { VIEWSESH_APP_ID: '42', VIEWSESH_APP_PRIVATE_KEY: privateKey },
    },
    { fetch: fetchMock },
  );

  assert.equal(res.exitCode, 0);
  assert.deepEqual(res.pr, {
    url: 'https://github.com/nobul-tech/viewsesh/pull/55',
    action: 'updated',
    branch: 'chore/progress-rotate',
  });
  assert.ok(calls.some((c) => c.method === 'PATCH' && c.url.endsWith('/git/refs/heads/chore/progress-rotate')));
  assert.ok(calls.some((c) => c.method === 'PATCH' && c.url.endsWith('/pulls/55')));
});

// check-refs-allow: REQ-PRC-104 — legacy workflow-mechanics test awaiting #241 REQ-PRC-133 scheduled-workflow coverage
test('REQ-PRC-104 default wiring fails loudly with Remediation on non-404 refCheck, non-OK GET /pulls, and missing SHAs', async (t) => {
  const { runProgressRotatePr } = await load();
  const root = makeTempRepo(t, { 'docs/progress.md': makeProgress(4) });
  const privateKey = makeEphemeralRsaPem();

  const makeFailureFetch =
    (mode: 'ref500' | 'pulls502' | 'missingTree'): typeof globalThis.fetch =>
    async (input, init) => {
      const url = String(input);
      const method = init?.method ?? 'GET';
      if (method === 'GET' && url.endsWith('/installation')) return jsonResp({ id: 777 });
      if (method === 'POST' && url.endsWith('/access_tokens')) return jsonResp({ token: 'ghs_err_token' });
      if (method === 'GET' && url.endsWith('/git/ref/heads/main')) return jsonResp({ object: { sha: 'base-sha-e' } });
      if (method === 'GET' && url.endsWith('/git/commits/base-sha-e')) {
        return mode === 'missingTree' ? jsonResp({}) : jsonResp({ tree: { sha: 'base-tree-e' } });
      }
      if (method === 'POST' && url.endsWith('/git/blobs')) return jsonResp({ sha: 'blob-e' });
      if (method === 'POST' && url.endsWith('/git/trees')) return jsonResp({ sha: 'tree-e' });
      if (method === 'POST' && url.endsWith('/git/commits')) return jsonResp({ sha: 'commit-e' });
      if (method === 'GET' && url.endsWith('/git/ref/heads/chore/progress-rotate')) {
        return mode === 'ref500' ? jsonResp({ message: 'Internal Server Error' }, 500) : jsonResp({ message: 'Not Found' }, 404);
      }
      if (method === 'POST' && url.endsWith('/git/refs')) return jsonResp({ ref: 'refs/heads/chore/progress-rotate' }, 201);
      if (method === 'GET' && url.includes('/pulls?')) {
        return mode === 'pulls502' ? jsonResp({ message: 'Bad Gateway' }, 502) : jsonResp([]);
      }
      assert.fail(`Unexpected fetch call in mode ${mode}: ${method} ${url}`);
    };

  for (const [mode, expectedPattern] of [
    ['ref500', /HTTP 500/],
    ['pulls502', /HTTP 502/],
    ['missingTree', /unable to resolve base tree SHA/],
  ] as const) {
    const errOut: string[] = [];
    const res = await runProgressRotatePr(
      {
        root,
        repo: 'nobul-tech/viewsesh',
        env: { VIEWSESH_APP_ID: '42', VIEWSESH_APP_PRIVATE_KEY: privateKey },
      },
      { fetch: makeFailureFetch(mode), stderr: (s) => errOut.push(s) },
    );
    assert.equal(res.exitCode, 1, `mode ${mode} exits 1`);
    assert.match(errOut.join(''), expectedPattern, `mode ${mode} stderr includes error cause`);
    assert.match(errOut.join(''), /Remediation:/, `mode ${mode} stderr includes Remediation`);
    assert.match(res.summaryMarkdown, /### Errors/, `mode ${mode} summary includes Errors section`);
    assert.match(res.summaryMarkdown, /Remediation:/, `mode ${mode} summary includes Remediation`);
  }
});

// check-refs-allow: REQ-PRC-104 — legacy dry-run test asserting the REQ-PRC-104 summary heading, awaiting #241 REQ-PRC-133 coverage
test('REQ-PRC-104 CLI subprocess executes --dry-run via import.meta.main without modifying files', (t) => {
  const root = makeTempRepo(t, { 'docs/progress.md': makeProgress(4) });
  const scriptPath = path.join(REPO_ROOT, 'tools', 'ci', 'src', 'progress-rotate-pr.ts');
  const r = spawnSync(process.execPath, [scriptPath, '--dry-run', '--root', root], {
    encoding: 'utf8',
    timeout: 15_000,
  });
  assert.equal(r.status, 0, `expected exit 0, got ${String(r.status)}; stderr=${r.stderr}`);
  assert.match(r.stdout, /Progress archive rotation summary \(REQ-PRC-104\)/);
  assert.equal(fs.existsSync(path.join(root, 'docs', 'progress-history')), false, '--dry-run creates no history directory');
});
