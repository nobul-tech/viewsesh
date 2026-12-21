// Tests for automated progress-rotation PR job (`npm run ci:progress-rotate` /
// `tools/ci/src/progress-rotate-pr.ts`) and `.github/workflows/progress-rotate.yml`:
// RFC-0015 REQ-PRC-104, RFC-0008 REQ-BLD-133, D7141-122, D8326-006.
//
// The module is loaded inside each test, so while it is missing every test
// fails by an assertion that names it (REQ-BLD-043), not by an import error.

import assert from 'node:assert/strict';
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

test('REQ-PRC-104 REQ-BLD-133 runProgressRotatePr is a clean no-op when no rotation is needed', async (t) => {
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

test('REQ-PRC-104 REQ-BLD-133 runProgressRotatePr exits 0 with inactive summary when App secrets are unset (D7141-122)', async (t) => {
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

test('REQ-PRC-104 REQ-BLD-133 mints least-privilege token without workflows:write, masks token in GitHub Actions, and opens/updates chore/progress-rotate PR', async (t) => {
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

test('REQ-PRC-104 REQ-BLD-133 .github/workflows/progress-rotate.yml enforces least privilege, triggers, pinned checkout, and npm run ci:progress-rotate', () => {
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
