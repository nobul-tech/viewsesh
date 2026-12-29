// Unit tests for issue-preflight --body-file filesystem, credential-path,
// Windows reserved-device, descriptor-guarded read, and single-read stdin
// piping safety (RFC-0042 REQ-HOK-603; TC-0042-02; REQ-SEC-155, REQ-SEC-164,
// REQ-HRN-044, REQ-HRN-071, D40ff-008).
//
// Sensitive test inputs are assembled dynamically at runtime so corpus-guard
// and secret-scan stay clean. Uses an existence-guarded dynamic import so the
// RED commit fails strictly by AssertionError (REQ-BLD-043).

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const CORE_MOD_PATH = path.join(REPO_ROOT, 'tools', 'agent-hooks', 'src', 'issue-preflight', 'index.ts');

const SLASH = '/';
const BSL = '\\';
const REAL_LIKE_MAC_HOME = `${SLASH}Users${SLASH}alice`;
const REAL_LIKE_WIN_HOME = `C:${BSL}Users${BSL}bob`;

interface IssuePreflightInput {
  harness: 'claude-code' | 'cursor' | 'antigravity' | 'codex' | 'opencode';
  surface: 'cli' | 'tui' | 'app' | 'desktop';
  toolKind: 'shell' | 'mcp';
  command?: string;
  cwd: string;
  env: Readonly<Record<string, string | undefined>>;
}

interface IssuePreflightDecision {
  decision: 'allow' | 'deny' | 'warn-allow';
  operation?: 'create' | 'edit' | 'mcp';
  repoScope?: 'viewsesh' | 'ambiguous';
  ruleIds: string[];
  reason?: string;
  exitCode: number;
}

interface IssuePreflightOptions {
  lintScriptPath?: string;
  hookRepoRoot?: string;
}

type ReadBodyFileResult =
  | { ok: true; text: string; bytes: number; resolvedPath: string; redactedPath: string }
  | { ok: false; failureClass: string; reason: string };

interface IssuePreflightModule {
  MAX_BODY_FILE_BYTES: number;
  evaluateIssuePreflight(input: IssuePreflightInput, opts?: IssuePreflightOptions): IssuePreflightDecision;
  readValidatedBodyFile(rawArg: string, effectiveCwd: string, env: Readonly<Record<string, string | undefined>>, repoRoot: string): ReadBodyFileResult;
}

async function loadIssuePreflight(): Promise<IssuePreflightModule> {
  assert.equal(fs.existsSync(CORE_MOD_PATH), true, `expected ${CORE_MOD_PATH} to exist`);
  const mod = (await import(pathToFileURL(CORE_MOD_PATH).href)) as Partial<IssuePreflightModule>;
  assert.equal(typeof mod.evaluateIssuePreflight, 'function', 'issue-preflight/index.ts must export evaluateIssuePreflight');
  assert.equal(typeof mod.readValidatedBodyFile, 'function', 'issue-preflight/index.ts must export readValidatedBodyFile');
  assert.equal(typeof mod.MAX_BODY_FILE_BYTES, 'number', 'issue-preflight/index.ts must export MAX_BODY_FILE_BYTES');
  return mod as IssuePreflightModule;
}

function toPosix(p: string): string {
  return p.split(path.sep).join('/');
}

function makeTempDir(t: { after: (fn: () => void) => void }, prefix = 'viewsesh-ip-fs-'): string {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  return dir;
}

function cleanEnv(extra: Record<string, string | undefined> = {}): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (/^GIT_/i.test(k)) continue;
    if (k === 'GH_TOKEN' || k === 'GITHUB_TOKEN' || k === 'GH_REPO' || k === 'VIEWSESH_HOOK_LOG_DIR') continue;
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

function validTaskBody(extraProblemPadding = ''): string {
  return [
    'Condensed: Guard issue body file reads against credentials, symlinks, reserved devices, and oversized files.',
    '',
    '## Problem',
    '',
    `Body file reads require strict descriptor-guarded bounds and credential protection.${extraProblemPadding}`,
    '',
    '## Specifications and features',
    '',
    '- **RFCs and requirements:** `RFC-0042` (`REQ-HOK-603`)',
    '- **Features and decisions:** `F-HOK-600`, `D2ffd-006`',
    '',
    '## Definition of done',
    '',
    '- [ ] Body file reader enforces credential, device, symlink, UTF-8, and size checks.',
    '',
    'Agent-Session: ses_example0000000000000001',
    '',
  ].join('\n');
}

function assertSanitizedDenial(reason: string, label: string, forbiddenSubstrings: readonly string[]): void {
  assert.ok(reason.length > 0, `${label}: expected non-empty reason`);
  assert.match(reason, /author/i, `${label}: reason must name owner author`);
  assert.match(reason, /npm run check:issue/, `${label}: reason must name npm run check:issue retest`);
  for (const forbidden of forbiddenSubstrings) {
    assert.equal(reason.includes(forbidden), false, `${label}: reason must not leak "${forbidden}"`);
  }
}

test('REQ-HOK-603: triple matchCredentialPath denies raw credential paths, parent-symlink targets, and HOME_EXACT_FILES parent-symlink bypasses', async (t) => {
  const mod = await loadIssuePreflight();
  const tmp = makeTempDir(t);
  const fakeHome = path.join(tmp, 'fake-home');
  const fakeSshDir = path.join(fakeHome, '.ssh');
  const logDir = path.join(tmp, 'hook-logs');
  const repo = path.join(tmp, 'repo');
  for (const d of [fakeHome, fakeSshDir, repo]) fs.mkdirSync(d, { recursive: true });
  initViewseshRepo(repo, fakeHome);

  // Plant valid Task bodies inside fakeHome/.npmrc and fakeHome/.ssh/config so any bypass would otherwise pass linting.
  fs.writeFileSync(path.join(fakeHome, '.npmrc'), validTaskBody(), 'utf8');
  fs.writeFileSync(path.join(fakeSshDir, 'config'), validTaskBody(), 'utf8');
  fs.writeFileSync(path.join(repo, '.env'), validTaskBody(), 'utf8');
  fs.writeFileSync(path.join(repo, 'credentials.json'), validTaskBody(), 'utf8');

  // Create directory symlinks (NTFS junctions on Windows, dir symlinks on POSIX — works unconditionally without Developer Mode).
  const dirLinkType: 'junction' | 'dir' = process.platform === 'win32' ? 'junction' : 'dir';
  const linkToHome = path.join(repo, 'link-home');
  const linkToSsh = path.join(repo, 'link-ssh');
  fs.symlinkSync(fakeHome, linkToHome, dirLinkType);
  fs.symlinkSync(fakeSshDir, linkToSsh, dirLinkType);

  const env = cleanEnv({ HOME: fakeHome, USERPROFILE: fakeHome, VIEWSESH_HOOK_LOG_DIR: logDir });
  const envWithRealLike = cleanEnv({ HOME: REAL_LIKE_MAC_HOME, USERPROFILE: REAL_LIKE_WIN_HOME, VIEWSESH_HOOK_LOG_DIR: logDir });

  // 1) Raw credential basenames and home-dir paths.
  const rawCredentialArgs = [
    '.env',
    'credentials.json',
    '~/.npmrc',
    '~/.netrc',
    '~/.ssh/id_ed25519',
    `${REAL_LIKE_MAC_HOME}/.aws/credentials`,
    `${REAL_LIKE_WIN_HOME}${BSL}AppData${BSL}Roaming${BSL}GitHub CLI${BSL}hosts.yml`,
  ];
  for (const rawArg of rawCredentialArgs) {
    const r = mod.readValidatedBodyFile(rawArg, repo, envWithRealLike, repo);
    assert.equal(r.ok, false, `raw credential path must fail: ${rawArg}`);
    assert.match(r.reason, /credential/i, `raw credential path must report credential failure class: ${rawArg}`);
    assertSanitizedDenial(r.reason, `raw credential ${rawArg}`, [REAL_LIKE_MAC_HOME, REAL_LIKE_WIN_HOME]);
  }

  // 2) Parent-symlink to fakeHome + existing HOME_EXACT_FILES (.npmrc) AND non-existent HOME_EXACT_FILES (.netrc, _netrc, .git-credentials).
  const parentSymlinkCases = [
    { label: 'parent-symlink existing .npmrc', arg: 'link-home/.npmrc' },
    { label: 'parent-symlink non-existent .netrc (HOME_EXACT_FILES)', arg: 'link-home/.netrc' },
    { label: 'parent-symlink non-existent _netrc (HOME_EXACT_FILES)', arg: 'link-home/_netrc' },
    { label: 'parent-symlink non-existent .git-credentials', arg: 'link-home/.git-credentials' },
    { label: 'parent-symlink to ~/.ssh existing config', arg: 'link-ssh/config' },
    { label: 'parent-symlink to ~/.ssh non-existent key', arg: 'link-ssh/nonexistent-key' },
  ];

  for (const sc of parentSymlinkCases) {
    const direct = mod.readValidatedBodyFile(sc.arg, repo, env, repo);
    assert.equal(direct.ok, false, `${sc.label}: readValidatedBodyFile must deny`);
    assert.match(direct.reason, /credential/i, `${sc.label}: must report credential denial (not mere enoent); got ${direct.reason}`);
    assertSanitizedDenial(direct.reason, sc.label, [fakeHome]);

    const hookRes = mod.evaluateIssuePreflight(
      {
        harness: 'claude-code',
        surface: 'cli',
        toolKind: 'shell',
        command: `gh issue create --type Task --milestone v0.0 --title "governance: cred check" --body-file ${sc.arg}`,
        cwd: repo,
        env,
      },
      { hookRepoRoot: REPO_ROOT },
    );
    assert.equal(hookRes.decision, 'deny', `${sc.label}: evaluateIssuePreflight must deny`);
    assert.equal(hookRes.exitCode, 2);
    assert.match(hookRes.reason ?? '', /credential/i);
    assertSanitizedDenial(hookRes.reason ?? '', `${sc.label} hook`, [fakeHome]);
  }
});

test('REQ-HOK-603: rejects case-insensitive extension-agnostic Windows reserved device stems and extended device namespaces before open', async (t) => {
  const mod = await loadIssuePreflight();
  const tmp = makeTempDir(t);
  const homeDir = path.join(tmp, 'home');
  const logDir = path.join(tmp, 'hook-logs');
  const repo = path.join(tmp, 'repo');
  fs.mkdirSync(homeDir, { recursive: true });
  fs.mkdirSync(repo, { recursive: true });
  initViewseshRepo(repo, homeDir);

  const env = cleanEnv({ HOME: homeDir, USERPROFILE: homeDir, VIEWSESH_HOOK_LOG_DIR: logDir });
  const devicePaths = [
    'CON',
    'con',
    'CON.txt',
    'Con.md',
    'NUL',
    'nul.md',
    'PRN',
    'prn.log',
    'AUX',
    'aux.json',
    'COM1',
    'com9.txt',
    'LPT1',
    'LPT1.',
    'lpt9.md',
    'sub/CON.txt',
    'sub/nul.md',
    'sub/LPT1.',
    `${BSL}${BSL}?${BSL}C:${BSL}temp${BSL}body.md`,
    `${BSL}${BSL}.${BSL}PhysicalDrive0`,
    `${BSL}${BSL}.${BSL}CON`,
    '//?/tmp/body.md',
    '//./NUL',
  ];

  for (const dp of devicePaths) {
    const direct = mod.readValidatedBodyFile(dp, repo, env, repo);
    assert.equal(direct.ok, false, `reserved/device path must fail before open: ${dp}`);
    assert.ok(direct.failureClass.length > 0);
    assert.match(direct.reason, /device|reserved|namespace/i, `expected device/reserved failure class for ${dp}; got ${direct.reason}`);
    assertSanitizedDenial(direct.reason, `device ${dp}`, [homeDir]);
  }

  for (const dp of ['CON.txt', 'nul.md', 'LPT1.', '//./NUL']) {
    const res = mod.evaluateIssuePreflight(
      {
        harness: 'claude-code',
        surface: 'cli',
        toolKind: 'shell',
        command: `gh issue create --type Task --milestone v0.0 --title "governance: device check" --body-file "${dp}"`,
        cwd: repo,
        env,
      },
      { hookRepoRoot: REPO_ROOT },
    );
    assert.equal(res.decision, 'deny', `evaluateIssuePreflight must deny device path: ${dp}`);
    assert.equal(res.exitCode, 2);
    assert.match(res.reason ?? '', /device|reserved|namespace/i);
  }
});

test('REQ-HOK-603: readFileBoundedStrict rejects missing files, directories, symlinks, junctions, POSIX FIFOs, invalid UTF-8, and files exceeding 262,144 bytes', async (t) => {
  const mod = await loadIssuePreflight();
  assert.equal(mod.MAX_BODY_FILE_BYTES, 262_144);

  const tmp = makeTempDir(t);
  const homeDir = path.join(tmp, 'home');
  const logDir = path.join(tmp, 'hook-logs');
  const repo = path.join(tmp, 'repo');
  const subDir = path.join(repo, 'a-directory');
  fs.mkdirSync(homeDir, { recursive: true });
  fs.mkdirSync(subDir, { recursive: true });
  initViewseshRepo(repo, homeDir);

  const env = cleanEnv({ HOME: homeDir, USERPROFILE: homeDir, VIEWSESH_HOOK_LOG_DIR: logDir });

  // 1) Missing file.
  const missing = mod.readValidatedBodyFile('does-not-exist.md', repo, env, repo);
  assert.equal(missing.ok, false);
  assert.match(missing.reason, /missing|not found|enoent|exist/i);
  assertSanitizedDenial(missing.reason, 'missing file', [homeDir]);

  // 2) Directory (non-regular file).
  const dirRes = mod.readValidatedBodyFile('a-directory', repo, env, repo);
  assert.equal(dirRes.ok, false);
  assert.match(dirRes.reason, /regular|directory|non-regular/i);
  assertSanitizedDenial(dirRes.reason, 'directory', [homeDir]);

  // 3) Directory junction / dir symlink (runs unconditionally on all OSes including Windows without Developer Mode).
  const dirLinkType: 'junction' | 'dir' = process.platform === 'win32' ? 'junction' : 'dir';
  const dirJunction = path.join(repo, 'dir-junction');
  fs.symlinkSync(subDir, dirJunction, dirLinkType);
  const junctionRes = mod.readValidatedBodyFile('dir-junction', repo, env, repo);
  assert.equal(junctionRes.ok, false, 'directory junction/symlink must be rejected');
  assert.match(junctionRes.reason, /symlink|junction|regular/i);
  assertSanitizedDenial(junctionRes.reason, 'dir junction', [homeDir]);

  // 4) File symlink (on Windows without Developer Mode, EPERM/EACCES prevents creating file symlinks; junction check above still ran unconditionally).
  const regularFile = path.join(repo, 'regular.md');
  fs.writeFileSync(regularFile, validTaskBody(), 'utf8');
  const fileLink = path.join(repo, 'link-regular.md');
  let createdFileSymlink = false;
  try {
    fs.symlinkSync(regularFile, fileLink, 'file');
    createdFileSymlink = true;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (!(process.platform === 'win32' && (code === 'EPERM' || code === 'EACCES'))) throw err;
  }
  if (createdFileSymlink) {
    const symRes = mod.readValidatedBodyFile('link-regular.md', repo, env, repo);
    assert.equal(symRes.ok, false, 'file symlink must be rejected');
    assert.match(symRes.reason, /symlink/i);
    assertSanitizedDenial(symRes.reason, 'file symlink', [homeDir]);
  }

  // 5) POSIX FIFO / named pipe (opened with O_NONBLOCK so it never hangs and is rejected as non-regular).
  if (process.platform !== 'win32') {
    const fifoPath = path.join(repo, 'body.fifo');
    execFileSync('mkfifo', [fifoPath], { stdio: 'ignore' });
    const fifoRes = mod.readValidatedBodyFile('body.fifo', repo, env, repo);
    assert.equal(fifoRes.ok, false, 'POSIX FIFO must be rejected as non-regular without hanging');
    assert.match(fifoRes.reason, /regular|non-regular|fifo|special/i);
    assertSanitizedDenial(fifoRes.reason, 'POSIX FIFO', [homeDir]);
  }

  // 6) Invalid UTF-8 bytes.
  const badUtf8 = path.join(repo, 'bad-utf8.md');
  fs.writeFileSync(badUtf8, Buffer.from([0x43, 0x6f, 0x6e, 0x64, 0xff, 0xfe, 0x80]));
  const utf8Res = mod.readValidatedBodyFile('bad-utf8.md', repo, env, repo);
  assert.equal(utf8Res.ok, false, 'invalid UTF-8 file must be rejected');
  assert.match(utf8Res.reason, /utf-?8/i);
  assertSanitizedDenial(utf8Res.reason, 'invalid UTF-8', [homeDir]);

  // 7) Oversized file (262,145 bytes = MAX_BODY_FILE_BYTES + 1).
  const oversizedPath = path.join(repo, 'oversized.md');
  fs.writeFileSync(oversizedPath, 'a'.repeat(262_145), 'utf8');
  const oversizedRes = mod.readValidatedBodyFile('oversized.md', repo, env, repo);
  assert.equal(oversizedRes.ok, false, '262,145-byte file must exceed 256 KiB cap');
  assert.match(oversizedRes.reason, /262,?144|256\s*KiB|oversiz|exceed|size/i);
  assertSanitizedDenial(oversizedRes.reason, 'oversized file', [homeDir]);

  // End-to-end hook denial on oversized file.
  const hookOversized = mod.evaluateIssuePreflight(
    {
      harness: 'claude-code',
      surface: 'cli',
      toolKind: 'shell',
      command: 'gh issue create --type Task --milestone v0.0 --title "governance: oversized body" --body-file oversized.md',
      cwd: repo,
      env,
    },
    { hookRepoRoot: REPO_ROOT },
  );
  assert.equal(hookOversized.decision, 'deny');
  assert.equal(hookOversized.exitCode, 2);
  assertSanitizedDenial(hookOversized.reason ?? '', 'hook oversized', [homeDir]);
});

test('REQ-HOK-603: positive control reads valid regular UTF-8 files up to 262,144 bytes once against effective cwd and pipes validated buffer on stdin via --body-file -', async (t) => {
  const mod = await loadIssuePreflight();
  const tmp = makeTempDir(t);
  const homeDir = path.join(tmp, 'home');
  const logDir = path.join(tmp, 'hook-logs');
  const repo = path.join(tmp, 'repo');
  const nestedDir = path.join(repo, 'nested');
  fs.mkdirSync(homeDir, { recursive: true });
  fs.mkdirSync(nestedDir, { recursive: true });
  initViewseshRepo(repo, homeDir);

  const env = cleanEnv({ HOME: homeDir, USERPROFILE: homeDir, VIEWSESH_HOOK_LOG_DIR: logDir });

  // 1) Exact 262,144-byte UTF-8 boundary succeeds.
  const baseBody = validTaskBody();
  const padLen = 262_144 - Buffer.byteLength(baseBody, 'utf8');
  assert.ok(padLen > 0);
  const exactMaxBody = validTaskBody(` ${'a'.repeat(padLen - 1)}`);
  assert.equal(Buffer.byteLength(exactMaxBody, 'utf8'), 262_144);
  const exactMaxPath = path.join(repo, 'exact-max.md');
  fs.writeFileSync(exactMaxPath, exactMaxBody, 'utf8');

  const directMax = mod.readValidatedBodyFile('exact-max.md', repo, env, repo);
  assert.equal(directMax.ok, true, `exact 262,144-byte UTF-8 file must succeed; got ${directMax.ok ? '' : directMax.reason}`);
  assert.equal(directMax.bytes, 262_144);
  assert.equal(directMax.text, exactMaxBody);

  // 2) Pipe probe confirms single-read buffer is passed to issue-lint via `--body-file -` on stdin, resolved against effective cwd.
  const nestedBody = validTaskBody(' Verified through effective cwd resolution.');
  fs.writeFileSync(path.join(nestedDir, 'nested-body.md'), nestedBody, 'utf8');

  const probeOutPath = path.join(tmp, 'stdin-probe.json');
  const probeScriptPath = path.join(tmp, 'stdin-probe.mjs');
  fs.writeFileSync(
    probeScriptPath,
    [
      "import fs from 'node:fs';",
      "const stdinText = fs.readFileSync(0, 'utf8');",
      `fs.writeFileSync(${JSON.stringify(probeOutPath)}, JSON.stringify({ argv: process.argv.slice(2), stdinText }), 'utf8');`,
      'process.stdout.write(JSON.stringify({ schemaVersion: 1, status: "pass", profile: 3, authorClass: "internal", findings: [] }) + "\\n");',
    ].join('\n'),
    'utf8',
  );

  const nestedPosix = toPosix(nestedDir);
  const res = mod.evaluateIssuePreflight(
    {
      harness: 'claude-code',
      surface: 'cli',
      toolKind: 'shell',
      command: `cd "${nestedPosix}" && gh issue create --type Task --milestone v0.0 --title "governance: single read pipe" --body-file nested-body.md`,
      cwd: repo,
      env,
    },
    { hookRepoRoot: REPO_ROOT, lintScriptPath: probeScriptPath },
  );
  assert.equal(res.decision, 'allow', `single-read pipe positive control must allow; reason=${res.reason ?? ''}`);
  assert.equal(res.exitCode, 0);

  const probe = JSON.parse(fs.readFileSync(probeOutPath, 'utf8')) as { argv: string[]; stdinText: string };
  const bfIdx = probe.argv.indexOf('--body-file');
  assert.ok(bfIdx !== -1, 'issue-lint must receive --body-file flag');
  assert.equal(probe.argv[bfIdx + 1], '-', 'issue-lint must receive --body-file - (stdin piping without reopening file path)');
  assert.equal(probe.stdinText, nestedBody, 'issue-lint stdin must match exact validated body bytes');
});
