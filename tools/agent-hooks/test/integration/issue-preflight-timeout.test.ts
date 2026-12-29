// Integration environment test verifying the real 10 s default hook-internal
// child timeout against a stalling child script before any 15 s-30 s CLI
// harness ceiling fires (RFC-0042 REQ-HOK-604; TC-0042-01; D40ff-008, D65ce-021).
//
// Runs under `npm test` (kept out of fast `npm run check` / `test:unit` per
// REQ-BLD-110). Uses an existence-guarded assertion so the RED commit fails
// immediately and strictly by AssertionError (REQ-BLD-043).

import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..', '..');
const CORE_MOD_PATH = path.join(REPO_ROOT, 'tools', 'agent-hooks', 'src', 'issue-preflight', 'index.ts');
const CLI_MOD_PATH = path.join(REPO_ROOT, 'tools', 'agent-hooks', 'src', 'issue-preflight.ts');

interface IssuePreflightConstantsModule {
  DEFAULT_LINT_TIMEOUT_MS: number;
}

function makeTempDir(t: { after: (fn: () => void) => void }, prefix = 'viewsesh-ip-timeout10s-'): string {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  return dir;
}

function cleanEnv(extra: Record<string, string | undefined> = {}): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (/^GIT_/i.test(k)) continue;
    if (
      k === 'GH_TOKEN' ||
      k === 'GITHUB_TOKEN' ||
      k === 'GH_REPO' ||
      k === 'VIEWSESH_HOOK_LOG_DIR' ||
      k === 'VIEWSESH_ISSUE_PREFLIGHT_TIMEOUT_MS' ||
      k === 'VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT'
    ) {
      continue;
    }
    out[k] = v;
  }
  return { ...out, ...extra };
}

function initViewseshRepo(dir: string, homeDir: string): void {
  const gitEnv = cleanEnv({ HOME: homeDir, USERPROFILE: homeDir, GIT_CONFIG_NOSYSTEM: '1' });
  const runGit = (args: string[]): void => {
    execFileSync('git', args, { cwd: dir, env: gitEnv, stdio: 'ignore' });
  };
  runGit(['init', '-b', 'main']);
  runGit(['config', 'user.email', 'info@nobul.tech']);
  runGit(['config', 'user.name', 'viewsesh-test']);
  runGit(['config', 'commit.gpgsign', 'false']);
  fs.writeFileSync(path.join(dir, 'README.md'), '# test\n', 'utf8');
  runGit(['add', 'README.md']);
  runGit(['commit', '-m', 'chore: init']);
  runGit(['remote', 'add', 'origin', 'https://github.com/nobul-tech/viewsesh.git']);
}

function validTaskBody(): string {
  return [
    'Condensed: Verify the real 10 s default hook-internal child timeout against a stalling linter subprocess.',
    '',
    '## Problem',
    '',
    'A stalling child linter must time out at 10 s and fail open cleanly before the 15 s harness timeout.',
    '',
    '## Specifications and features',
    '',
    '- **RFCs and requirements:** `RFC-0042` (`REQ-HOK-604`)',
    '- **Features and decisions:** `F-HOK-600`, `D2ffd-006`',
    '',
    '## Definition of done',
    '',
    '- [ ] Real 10 s stalling-child integration test emits sanitized fail-open warning before 15 s.',
    '',
    'Agent-Session: ses_example0000000000000001',
    '',
  ].join('\n');
}

test('REQ-HOK-604 environment: real 10 s default hook-internal child timeout against stalling child emits fail-open warn-allow before 15 s harness ceiling', async (t) => {
  assert.equal(fs.existsSync(CLI_MOD_PATH), true, `expected ${CLI_MOD_PATH} to exist`);
  assert.equal(fs.existsSync(CORE_MOD_PATH), true, `expected ${CORE_MOD_PATH} to exist`);
  const mod = (await import(pathToFileURL(CORE_MOD_PATH).href)) as Partial<IssuePreflightConstantsModule>;
  assert.equal(mod.DEFAULT_LINT_TIMEOUT_MS, 10_000, 'DEFAULT_LINT_TIMEOUT_MS must equal 10,000 ms');

  const tmp = makeTempDir(t);
  const homeDir = path.join(tmp, 'home');
  const logDir = path.join(tmp, 'hook-logs');
  const repo = path.join(tmp, 'repo');
  fs.mkdirSync(homeDir, { recursive: true });
  fs.mkdirSync(repo, { recursive: true });
  initViewseshRepo(repo, homeDir);
  fs.writeFileSync(path.join(repo, 'body.md'), validTaskBody(), 'utf8');

  // Stalling child keeps event loop alive for 60 s so only the real 10 s default hook timeout terminates it.
  const stallScript = path.join(tmp, 'stall-60s.mjs');
  fs.writeFileSync(stallScript, 'setTimeout(() => {}, 60_000);\n', 'utf8');

  // Explicitly omit VIEWSESH_ISSUE_PREFLIGHT_TIMEOUT_MS so the real 10 s default applies.
  const env = cleanEnv({
    HOME: homeDir,
    USERPROFILE: homeDir,
    VIEWSESH_HOOK_LOG_DIR: logDir,
    VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT: stallScript,
  });

  const cmd = 'gh issue create --type Task --milestone v0.0 --title "governance: real 10s default timeout" --body-file body.md';
  const payload = JSON.stringify({ tool_name: 'Bash', tool_input: { command: cmd }, cwd: repo });

  const start = performance.now();
  const r = spawnSync(process.execPath, [CLI_MOD_PATH, '--via', 'claude'], {
    cwd: REPO_ROOT,
    env,
    input: payload,
    encoding: 'utf8',
    timeout: 25_000,
  });
  const elapsedMs = performance.now() - start;

  assert.equal(r.error, undefined, `expected hook process to terminate cleanly without spawn error: ${r.error?.message ?? ''}`);
  assert.equal(r.status, 0, `10 s timeout must fail open with exit 0; stderr=${r.stderr}`);
  assert.equal(r.stdout, '', 'Claude fail-open warn-allow must keep stdout empty');
  assert.ok(elapsedMs >= 9_500, `expected real 10 s default wait (>= 9,500 ms), finished too early in ${Math.round(elapsedMs)} ms`);
  assert.ok(elapsedMs < 14_500, `expected hook timeout to fire strictly before 15 s harness limit (< 14,500 ms), took ${Math.round(elapsedMs)} ms`);
  assert.match(r.stderr, /timeout|timed out/i, `expected timeout error class in stderr; got ${r.stderr}`);
  assert.match(r.stderr, /\.github\/workflows\/issues\.yml/, `expected .github/workflows/issues.yml in stderr; got ${r.stderr}`);
  assert.match(r.stderr, /hook maintainer/i, `expected hook maintainer owner in stderr; got ${r.stderr}`);
  assert.match(r.stderr, /npm run check/, `expected npm run check retest in stderr; got ${r.stderr}`);
});
