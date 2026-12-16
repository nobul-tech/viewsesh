// Integration tests for `npm run pr:preflight` (tools/ci/src/pr-preflight.ts),
// RFC-0016 REQ-DLV-013 and its Test plan row; until RFC-0016 lands, the
// specification is mission 65ce-12-2's shared contract, section 9.6. No job
// runner is injected: each run starts the real CLI, which runs the real CI
// scripts over a throwaway git repository under os.tmpdir() whose `origin`
// is a bare repository beside it. The repository's base commit on `main`
// holds copies of the CI script sources, the data files they read and the
// root package.json script lines of the nine `ci:*` scripts the jobs name,
// verbatim, so the scripts resolve their repository from their own location
// exactly as they do in this repository. A feature branch adds one commit;
// a second checkout (a
// git worktree on `main`) runs the pre-flight with `--head`. Offline: no job
// reaches the network (dependency-gate runs only with --network). git runs
// with every `GIT_*` variable removed, and nothing is written outside the
// temporary directory.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { cleanEnv, git, REPO_ROOT, writeFiles } from '../git-fixture.ts';

const PREFLIGHT = path.join(REPO_ROOT, 'tools', 'ci', 'src', 'pr-preflight.ts');

/** The root package.json scripts the pre-flight jobs name (pr-base and pr-metadata share ci:pr-metadata). */
const SCRIPT_NAMES = [
  'ci:pr-metadata',
  'ci:pr-title',
  'ci:pr-provenance',
  'ci:pr-size',
  'ci:red-first',
  'ci:test-integrity',
  'ci:features-diff',
  'ci:doc-review',
  'ci:dependency-gate',
];

/** The source directories those scripts load, with their cross-workspace imports, and the data files they read. */
const SOURCE_DIRS = ['tools/ci/src', 'tools/md-lint/src', 'tools/repo-check/src'];
const DATA_FILES = ['agents/risk-tiers.json', '.gitattributes'];

const FEATURE = 'feature/synthetic-preflight';
const SESSION = '00000000-0000-4000-8000-000000000000';
const TITLE = 'feat(ci): add a synthetic preflight note';
const PASS_LINE =
  'pr:preflight: pass (pr-base, pr-title, pr-provenance, pr-metadata, pr-size, red-first, test-integrity, features-diff, doc-review); skipped: dependency-gate (pass --network to run it)';
const NEAR_MATCH = 'found "## Review after (old -> new)"; the heading is "## Review after"';
const FAILED_LINE = 'pr:preflight: 1 job(s) failed: pr-metadata. Fix the PR body, title or branch and re-run npm run pr:preflight.';

/** A synthetic PR body whose Review after section opens with `reviewAfterHeading`. */
function prBody(reviewAfterHeading: string): string {
  return [
    '## Summary',
    '',
    'Adds a synthetic note for the pr:preflight integration test.',
    '',
    'Depends on: none',
    `Agent-Session: ${SESSION}`,
    '',
    '## Test changes',
    '',
    'None',
    '',
    reviewAfterHeading,
    '',
    'None',
    '',
    '## Evidence',
    '',
    'Synthetic evidence: the integration test runs every job.',
    '',
  ].join('\n');
}

type Fixture = { top: string; branch: string; mainCheckout: string; cleanBody: string; nearBody: string };
type Run = { code: number | null; stdout: string; stderr: string };

let fixture: Fixture | undefined;
const runs = new Map<string, Run>();

/** Builds the throwaway repository: origin.git (bare), branch/ on the feature branch, main-checkout/ (a worktree on main). */
function buildFixture(): Fixture {
  // The real path: several CI scripts run their main only when process.argv[1]
  // equals their own module path, which Node reports with symlinks resolved
  // (os.tmpdir() is a symlink on macOS, a short name on some Windows runners).
  const top = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-preflight-int-')));
  const branch = path.join(top, 'branch');
  const mainCheckout = path.join(top, 'main-checkout');
  const origin = path.join(top, 'origin.git');
  git(top, ['init', '-q', '--bare', origin]);
  fs.mkdirSync(branch);
  git(branch, ['init', '-q']);

  for (const dir of SOURCE_DIRS) {
    fs.cpSync(path.join(REPO_ROOT, ...dir.split('/')), path.join(branch, ...dir.split('/')), { recursive: true });
  }
  for (const file of DATA_FILES) {
    fs.mkdirSync(path.dirname(path.join(branch, ...file.split('/'))), { recursive: true });
    fs.copyFileSync(path.join(REPO_ROOT, ...file.split('/')), path.join(branch, ...file.split('/')));
  }
  const real = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8')) as { scripts?: Record<string, string> };
  const scripts: Record<string, string> = {};
  for (const name of SCRIPT_NAMES) {
    const line = real.scripts?.[name];
    assert.ok(line !== undefined && /^node \S+/.test(line), `the root package.json runs ${name} as "node <file> [args]": ${line}`);
    scripts[name] = line;
  }
  writeFiles(branch, {
    'package.json': `${JSON.stringify({ name: 'viewsesh-preflight-fixture', private: true, type: 'module', scripts }, null, 2)}\n`,
    'README.txt': 'Synthetic repository for the pr:preflight integration test.\n',
  });
  git(branch, ['add', '-A']);
  git(branch, ['commit', '-q', '--no-verify', '-m', 'chore: add the pr:preflight fixture base']);
  git(branch, ['remote', 'add', 'origin', origin]);
  git(branch, ['push', '-q', 'origin', 'main']);

  git(branch, ['checkout', '-q', '-b', FEATURE]);
  writeFiles(branch, { 'notes.txt': 'A synthetic note.\n' });
  git(branch, ['add', '-A']);
  const message = [
    'feat: add a synthetic note',
    '',
    'Synthetic feature commit for the pr:preflight integration test.',
    '',
    `Agent-Session: ${SESSION}`,
    'Agent-Attestation: v=1; harness=synthetic; model=synthetic; env=local; os=synthetic; role=test; agent=synthetic',
    '',
  ].join('\n');
  git(branch, ['commit', '-q', '--no-verify', '-F', '-'], message);
  git(branch, ['worktree', 'add', '-q', mainCheckout, 'main']);

  const cleanBody = path.join(top, 'clean-body.md');
  const nearBody = path.join(top, 'near-body.md');
  fs.writeFileSync(cleanBody, prBody('## Review after'));
  fs.writeFileSync(nearBody, prBody('## Review after (old -> new)'));
  return { top, branch, mainCheckout, cleanBody, nearBody };
}

before(() => {
  fixture = buildFixture();
});

after(() => {
  if (fixture !== undefined) fs.rmSync(fixture.top, { recursive: true, force: true, maxRetries: 5 });
});

function fx(): Fixture {
  assert.ok(fixture !== undefined, 'the fixture repository was built');
  return fixture;
}

/** Runs the real pr:preflight CLI in `checkout` (its --root) with `bodyFile`, the title and `extra`; each distinct run happens once. */
function preflight(checkout: string, bodyFile: string, extra: string[] = []): Run {
  const args = [PREFLIGHT, '--body-file', bodyFile, '--title', TITLE, '--root', checkout, ...extra];
  const key = JSON.stringify(args);
  const known = runs.get(key);
  if (known !== undefined) return known;
  const r = spawnSync(process.execPath, args, { cwd: checkout, env: cleanEnv(), encoding: 'utf8', timeout: 60_000 });
  assert.equal(r.error, undefined, `pr:preflight did not run: ${r.error?.message ?? ''}`);
  const run = { code: r.status, stdout: r.stdout, stderr: r.stderr };
  runs.set(key, run);
  return run;
}

function nonBlankLines(text: string): string[] {
  return text.split(/\r?\n/).filter((line) => line.trim() !== '');
}

function assertClean(run: Run, label: string): void {
  assert.equal(run.code, 0, `${label}: ${run.stdout}${run.stderr}`);
  assert.deepEqual(nonBlankLines(run.stdout), [PASS_LINE], label);
  assert.equal(run.stderr, '', `${label}: every job, the advisory pr-size included, ends cleanly`);
}

function assertNearMatch(run: Run, label: string): void {
  assert.equal(run.code, 1, `${label}: ${run.stdout}${run.stderr}`);
  const lines = nonBlankLines(run.stderr);
  assert.ok(
    lines.some((line) => line.startsWith('[pr-metadata] ') && line.includes(NEAR_MATCH)),
    `${label}: a [pr-metadata] line holds the near-match message; stderr: ${run.stderr}`,
  );
  assert.equal(lines.at(-1), FAILED_LINE, `${label}: the last line names the failed job`);
}

test('REQ-DLV-013 environment: a clean body on the feature branch exits 0 with the one pass line, with and without --head', () => {
  const { branch, cleanBody } = fx();
  assertClean(preflight(branch, cleanBody), 'on the branch');
  assertClean(preflight(branch, cleanBody, ['--head', FEATURE]), 'on the branch with --head');
});

test('REQ-DLV-013 environment: a Review after heading with trailing text exits 1 with a pr-metadata near-match line, with and without --head', () => {
  const { branch, nearBody } = fx();
  assertNearMatch(preflight(branch, nearBody), 'on the branch');
  assertNearMatch(preflight(branch, nearBody, ['--head', FEATURE]), 'on the branch with --head');
});

test('REQ-DLV-013 environment: from a second checkout on main, --head names the feature branch and gives the same result as on the branch', () => {
  const { branch, mainCheckout, cleanBody, nearBody } = fx();
  assert.equal(git(mainCheckout, ['rev-parse', '--abbrev-ref', 'HEAD']), 'main', 'the second checkout is on main');
  for (const [name, bodyFile, expectedCode] of [
    ['clean body', cleanBody, 0],
    ['near-match body', nearBody, 1],
  ] as const) {
    const onBranch = preflight(branch, bodyFile);
    assert.equal(onBranch.code, expectedCode, `${name} on the branch: ${onBranch.stdout}${onBranch.stderr}`);
    assert.deepEqual(preflight(mainCheckout, bodyFile, ['--head', FEATURE]), onBranch, `${name}: the second checkout with --head matches the branch`);
  }
});

test('REQ-DLV-013 environment: a symlinked --root runs the same checks and rejects a malformed body', () => {
  const { top, branch, cleanBody, nearBody } = fx();
  const linked = path.join(top, 'linked-checkout');
  fs.symlinkSync(branch, linked, process.platform === 'win32' ? 'junction' : 'dir');
  assertClean(preflight(linked, cleanBody), 'through a directory link');
  assertNearMatch(preflight(linked, nearBody), 'through a directory link');
});

test('REQ-DLV-013 environment: CI entry points run when invoked through a directory link', () => {
  const { top, branch } = fx();
  const linked = path.join(top, 'linked-jobs');
  fs.symlinkSync(REPO_ROOT, linked, process.platform === 'win32' ? 'junction' : 'dir');
  const skipped = [];
  for (const script of ['tools/ci/src/pr-metadata.ts', 'tools/ci/src/pr-size.ts', 'tools/ci/src/dependency-gate.ts', 'tools/md-lint/src/pr-review-check.ts']) {
    const result = spawnSync(process.execPath, [path.join(linked, script), '--help'], { cwd: branch, env: cleanEnv(), encoding: 'utf8' });
    assert.equal(result.status, 0, `${script}: ${result.stderr}`);
    if (!result.stdout.includes(script)) skipped.push(script);
  }
  assert.deepEqual(skipped, [], 'CLI entry points that omitted their usage output');
});

test('REQ-DLV-013 environment: preflight rejects mismatched CI scripts without executing the requested revision', () => {
  const { top, branch, mainCheckout, cleanBody } = fx();
  const ref = 'feature/different-metadata';
  const candidate = path.join(top, 'candidate');
  git(branch, ['worktree', 'add', '-q', '-b', ref, candidate, FEATURE]);
  const script = 'tools/ci/src/pr-metadata.ts';
  const marker = path.join(top, 'executed');
  writeFiles(candidate, { [script]: `import fs from 'node:fs';\nfs.writeFileSync(${JSON.stringify(marker)}, 'ran');\n` });
  git(candidate, ['add', '--', script]);
  git(candidate, ['commit', '-q', '-m', 'test: change metadata behavior']);
  const sha = git(candidate, ['rev-parse', 'HEAD']);
  for (const args of [
    ['--head', ref],
    ['--range', `origin/main...${ref}`],
  ]) {
    const run = preflight(mainCheckout, cleanBody, args);
    assert.equal(fs.existsSync(marker), false, 'preflight ran code from another revision');
    assert.ok(run.code === 1 || run.code === 3, `${args.join(' ')}: ${run.stdout}${run.stderr}`);
    assert.ok(run.stderr.includes(ref) || run.stderr.includes(sha.slice(0, 7)), run.stderr);
    assert.ok(run.stderr.includes(script), run.stderr);
    assert.match(run.stderr, /check out|checkout|worktree|switch/i);
    assert.match(run.stderr, /re-?run|run .*preflight/i);
  }
});
