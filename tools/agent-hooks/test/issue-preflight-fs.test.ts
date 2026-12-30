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
const CLI_MOD_PATH = path.join(REPO_ROOT, 'tools', 'agent-hooks', 'src', 'issue-preflight.ts');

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

interface IssuePreflightCliModule {
  main(
    argv: string[],
    env: Readonly<Record<string, string | undefined>>,
    readStdinBuf: () => Buffer,
    write: (s: string) => void,
    writeErr: (s: string) => void,
  ): number;
}

async function loadIssuePreflight(): Promise<IssuePreflightModule> {
  assert.equal(fs.existsSync(CORE_MOD_PATH), true, `expected ${CORE_MOD_PATH} to exist`);
  const mod = (await import(pathToFileURL(CORE_MOD_PATH).href)) as Partial<IssuePreflightModule>;
  assert.equal(typeof mod.evaluateIssuePreflight, 'function', 'issue-preflight/index.ts must export evaluateIssuePreflight');
  assert.equal(typeof mod.readValidatedBodyFile, 'function', 'issue-preflight/index.ts must export readValidatedBodyFile');
  assert.equal(typeof mod.MAX_BODY_FILE_BYTES, 'number', 'issue-preflight/index.ts must export MAX_BODY_FILE_BYTES');
  return mod as IssuePreflightModule;
}

async function loadIssuePreflightCli(): Promise<IssuePreflightCliModule> {
  assert.equal(fs.existsSync(CLI_MOD_PATH), true, `expected ${CLI_MOD_PATH} to exist`);
  const mod = (await import(pathToFileURL(CLI_MOD_PATH).href)) as Partial<IssuePreflightCliModule>;
  assert.equal(typeof mod.main, 'function', 'issue-preflight.ts must export main');
  return mod as IssuePreflightCliModule;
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

test('REQ-HOK-603: fails closed (never fails open) when matchCredentialPath throws REQ-HRN-071 on symlink loops, >40-hop symlink chains, and >64 env-var expansions', async (t) => {
  const mod = await loadIssuePreflight();
  const cli = await loadIssuePreflightCli();
  const tmp = makeTempDir(t);
  const fakeHome = path.join(tmp, 'fake-home');
  const logDir = path.join(tmp, 'hook-logs');
  const repo = path.join(tmp, 'repo');
  for (const d of [fakeHome, repo]) fs.mkdirSync(d, { recursive: true });
  initViewseshRepo(repo, fakeHome);

  const env = cleanEnv({ HOME: fakeHome, USERPROFILE: fakeHome, VIEWSESH_HOOK_LOG_DIR: logDir });

  // Paired clean regular file control in the same temp repo must allow across direct, evaluate, and CLI main().
  fs.writeFileSync(path.join(repo, 'clean-body.md'), validTaskBody(), 'utf8');
  const cleanDirect = mod.readValidatedBodyFile('clean-body.md', repo, env, repo);
  assert.equal(cleanDirect.ok, true, `clean regular file control must succeed; got ${cleanDirect.ok ? '' : cleanDirect.reason}`);
  const cleanCmd = 'gh issue create --type Task --milestone v0.0 --title "governance: clean control" --body-file clean-body.md';
  const cleanEval = mod.evaluateIssuePreflight(
    { harness: 'claude-code', surface: 'cli', toolKind: 'shell', command: cleanCmd, cwd: repo, env },
    { hookRepoRoot: REPO_ROOT },
  );
  assert.equal(cleanEval.decision, 'allow', `clean control evaluateIssuePreflight must allow; reason=${cleanEval.reason ?? ''}`);
  assert.equal(cleanEval.exitCode, 0);

  let cleanClaudeOut = '';
  let cleanClaudeErr = '';
  const cleanClaudeStdin = Buffer.from(
    JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: cleanCmd }, cwd: repo }),
    'utf8',
  );
  const cleanClaudeExit = cli.main(
    ['--via', 'claude'],
    env,
    () => cleanClaudeStdin,
    (s) => {
      cleanClaudeOut += s;
    },
    (s) => {
      cleanClaudeErr += s;
    },
  );
  assert.equal(cleanClaudeExit, 0, `clean control main(--via claude) must allow; stderr=${cleanClaudeErr}`);
  assert.equal(cleanClaudeOut, '');
  assert.equal(cleanClaudeErr, '');

  let cleanAgyOut = '';
  let cleanAgyErr = '';
  const cleanAgyStdin = Buffer.from(
    JSON.stringify({
      hookEventName: 'PreToolUse',
      toolCall: { id: 'tc-clean', name: 'run_command', args: { CommandLine: cleanCmd } },
      cwd: repo,
    }),
    'utf8',
  );
  const cleanAgyExit = cli.main(
    ['--via', 'agy'],
    env,
    () => cleanAgyStdin,
    (s) => {
      cleanAgyOut += s;
    },
    (s) => {
      cleanAgyErr += s;
    },
  );
  assert.equal(cleanAgyExit, 0, `clean control main(--via agy) must allow; stderr=${cleanAgyErr}`);
  assert.equal(cleanAgyOut, '');
  assert.equal(cleanAgyErr, '');

  let cleanCursorOut = '';
  let cleanCursorErr = '';
  const cleanCursorStdin = Buffer.from(
    JSON.stringify({
      hook_event_name: 'beforeShellExecution',
      command: cleanCmd,
      cwd: repo,
      workspace_roots: [repo],
    }),
    'utf8',
  );
  const cleanCursorExit = cli.main(
    ['--via', 'cursor'],
    env,
    () => cleanCursorStdin,
    (s) => {
      cleanCursorOut += s;
    },
    (s) => {
      cleanCursorErr += s;
    },
  );
  assert.equal(cleanCursorExit, 0, `clean control main(--via cursor) must allow; stderr=${cleanCursorErr}`);
  assert.equal(cleanCursorOut, '');
  assert.equal(cleanCursorErr, '');

  const assertFailsClosed = (label: string, bodyFileArg: string, shellQuotedArg: string, extraForbidden: readonly string[] = []): void => {
    const forbidden = [fakeHome, repo, ...extraForbidden];

    let direct: ReadBodyFileResult | undefined;
    assert.doesNotThrow(() => {
      direct = mod.readValidatedBodyFile(bodyFileArg, repo, env, repo);
    }, `${label}: readValidatedBodyFile must fail closed rather than throwing REQ-HRN-071`);
    assert.ok(direct !== undefined && !direct.ok, `${label}: readValidatedBodyFile must return ok=false`);
    assert.equal(direct.failureClass, 'credential', `${label}: failureClass must be 'credential'`);
    assert.match(direct.reason, /credential/i, `${label}: reason must report credential failure`);
    assertSanitizedDenial(direct.reason, `${label} direct`, forbidden);

    const cmd = `gh issue create --type Task --milestone v0.0 --title "governance: fail closed check" --body-file ${shellQuotedArg}`;
    let hookRes: IssuePreflightDecision | undefined;
    assert.doesNotThrow(() => {
      hookRes = mod.evaluateIssuePreflight(
        { harness: 'claude-code', surface: 'cli', toolKind: 'shell', command: cmd, cwd: repo, env },
        { hookRepoRoot: REPO_ROOT },
      );
    }, `${label}: evaluateIssuePreflight must fail closed rather than throwing REQ-HRN-071`);
    assert.ok(hookRes !== undefined, `${label}: evaluateIssuePreflight must return a decision`);
    assert.equal(hookRes.decision, 'deny', `${label}: evaluateIssuePreflight must deny`);
    assert.equal(hookRes.exitCode, 2, `${label}: evaluateIssuePreflight must return exitCode 2`);
    assert.match(hookRes.reason ?? '', /credential/i, `${label}: evaluateIssuePreflight reason must report credential denial`);
    assertSanitizedDenial(hookRes.reason ?? '', `${label} evaluate`, forbidden);

    // CLI main() --via claude must fail closed with exitCode 2 (never fail open with exitCode 0).
    let claudeOut = '';
    let claudeErr = '';
    const claudeStdin = Buffer.from(JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: cmd }, cwd: repo }), 'utf8');
    const claudeExit = cli.main(
      ['--via', 'claude'],
      env,
      () => claudeStdin,
      (s) => {
        claudeOut += s;
      },
      (s) => {
        claudeErr += s;
      },
    );
    assert.equal(claudeExit, 2, `${label}: main(--via claude) must fail closed with exitCode 2; got ${claudeExit} (stderr=${claudeErr})`);
    assert.equal(claudeOut, '', `${label}: main(--via claude) must leave stdout empty`);
    assert.equal(/fail(?:ed|ing) open/i.test(claudeErr), false, `${label}: main(--via claude) must never fail open`);
    assert.match(claudeErr, /credential/i, `${label}: main(--via claude) stderr must report credential denial`);
    assertSanitizedDenial(claudeErr, `${label} main(--via claude)`, forbidden);

    // CLI main() --via agy must fail closed with exitCode 0 and {"decision":"deny",...} (never allow or empty fail-open).
    let agyOut = '';
    let agyErr = '';
    const agyStdin = Buffer.from(
      JSON.stringify({
        hookEventName: 'PreToolUse',
        toolCall: { id: 'tc-fail-closed', name: 'run_command', args: { CommandLine: cmd } },
        cwd: repo,
      }),
      'utf8',
    );
    const agyExit = cli.main(
      ['--via', 'agy'],
      env,
      () => agyStdin,
      (s) => {
        agyOut += s;
      },
      (s) => {
        agyErr += s;
      },
    );
    assert.equal(agyExit, 0, `${label}: main(--via agy) must exit 0`);
    assert.ok(agyOut.trim().length > 0, `${label}: main(--via agy) must emit JSON deny on stdout instead of failing open (stderr=${agyErr})`);
    assert.equal(/fail(?:ed|ing) open/i.test(agyErr), false, `${label}: main(--via agy) must never fail open on stderr`);
    let agyParsed: { decision?: unknown; reason?: unknown } | undefined;
    assert.doesNotThrow(() => {
      agyParsed = JSON.parse(agyOut) as { decision?: unknown; reason?: unknown };
    }, `${label}: main(--via agy) stdout must be valid JSON`);
    assert.ok(agyParsed !== undefined, `${label}: main(--via agy) stdout must parse as object`);
    assert.equal(agyParsed.decision, 'deny', `${label}: main(--via agy) must emit decision:"deny", never allow`);
    assert.equal(typeof agyParsed.reason, 'string', `${label}: main(--via agy) must emit string reason`);
    assert.match(agyParsed.reason as string, /credential/i, `${label}: main(--via agy) reason must report credential denial`);
    assertSanitizedDenial(agyParsed.reason as string, `${label} main(--via agy)`, forbidden);

    // CLI main() --via cursor (beforeShellExecution) must fail closed with exitCode 0 and {"permission":"deny",...}.
    let cursorOut = '';
    let cursorErr = '';
    const cursorStdin = Buffer.from(
      JSON.stringify({
        hook_event_name: 'beforeShellExecution',
        command: cmd,
        cwd: repo,
        workspace_roots: [repo],
      }),
      'utf8',
    );
    const cursorExit = cli.main(
      ['--via', 'cursor'],
      env,
      () => cursorStdin,
      (s) => {
        cursorOut += s;
      },
      (s) => {
        cursorErr += s;
      },
    );
    assert.equal(cursorExit, 0, `${label}: main(--via cursor) must exit 0`);
    assert.ok(cursorOut.trim().length > 0, `${label}: main(--via cursor) must emit JSON deny on stdout instead of failing open (stderr=${cursorErr})`);
    assert.equal(/fail(?:ed|ing) open/i.test(cursorErr), false, `${label}: main(--via cursor) must never fail open on stderr`);
    let cursorParsed: { permission?: unknown; user_message?: unknown; agent_message?: unknown } | undefined;
    assert.doesNotThrow(() => {
      cursorParsed = JSON.parse(cursorOut) as { permission?: unknown; user_message?: unknown; agent_message?: unknown };
    }, `${label}: main(--via cursor) stdout must be valid JSON`);
    assert.ok(cursorParsed !== undefined, `${label}: main(--via cursor) stdout must parse as object`);
    assert.equal(cursorParsed.permission, 'deny', `${label}: main(--via cursor) must emit permission:"deny", never allow`);
    assert.equal(typeof cursorParsed.user_message, 'string', `${label}: main(--via cursor) must emit string user_message`);
    assert.ok((cursorParsed.user_message as string).length > 0, `${label}: main(--via cursor) user_message must be non-empty`);
    for (const f of forbidden) {
      assert.equal((cursorParsed.user_message as string).includes(f), false, `${label} main(--via cursor) user_message must not leak "${f}"`);
    }
    assert.equal(typeof cursorParsed.agent_message, 'string', `${label}: main(--via cursor) must emit string agent_message`);
    assert.match(cursorParsed.agent_message as string, /credential/i, `${label}: main(--via cursor) agent_message must report credential denial`);
    assertSanitizedDenial(cursorParsed.agent_message as string, `${label} main(--via cursor)`, forbidden);
  };

  // 1) Cross-platform >64 parameter-expansion bomb triggers REQ-HRN-071 inside matchCredentialPath on every OS.
  // Single-quoted in the shell command so flags.ts passes the literal string to readValidatedBodyFile/matchCredentialPath.
  const paramBomb = ['$', '{X:-a}'].join('').repeat(65);
  assertFailsClosed('>64 parameter-expansion bomb', paramBomb, `'${paramBomb}'`, ['{X:-a}']);

  // 2) Symlink loop (loop-a -> loop-b -> loop-a) and >40-hop symlink chain (hop-42 -> ... -> hop-0).
  // Guard file-symlink creation on non-admin Windows where EPERM/EACCES prevents file symlinks; macOS/Linux execute 100%.
  let createdSymlinks = false;
  try {
    fs.symlinkSync('loop-b', path.join(repo, 'loop-a'), 'file');
    fs.symlinkSync('loop-a', path.join(repo, 'loop-b'), 'file');
    fs.writeFileSync(path.join(repo, 'hop-0'), validTaskBody(), 'utf8');
    for (let k = 1; k <= 42; k += 1) {
      fs.symlinkSync(`hop-${k - 1}`, path.join(repo, `hop-${k}`), 'file');
    }
    createdSymlinks = true;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (!(process.platform === 'win32' && (code === 'EPERM' || code === 'EACCES'))) throw err;
  }
  if (createdSymlinks) {
    assertFailsClosed('symlink loop (loop-a -> loop-b -> loop-a)', 'loop-a', 'loop-a');
    assertFailsClosed('>40-hop symlink chain (hop-42 -> ... -> hop-0)', 'hop-42', 'hop-42');
  }
});

test('REQ-HOK-603: preserves significant leading and trailing whitespace on --body-file arguments instead of trimming onto a clean sibling file', async (t) => {
  const mod = await loadIssuePreflight();
  const tmp = makeTempDir(t);
  const fakeHome = path.join(tmp, 'fake-home');
  const fakeSshDir = path.join(fakeHome, '.ssh');
  const logDir = path.join(tmp, 'hook-logs');
  const repo = path.join(tmp, 'repo');
  for (const d of [fakeHome, fakeSshDir, repo]) fs.mkdirSync(d, { recursive: true });
  initViewseshRepo(repo, fakeHome);

  const env = cleanEnv({ HOME: fakeHome, USERPROFILE: fakeHome, VIEWSESH_HOOK_LOG_DIR: logDir });

  // Cross-platform: whitespace-only --body-file argument still fails with failureClass 'missing'.
  const blankRes = mod.readValidatedBodyFile('   ', repo, env, repo);
  assert.equal(blankRes.ok, false, 'whitespace-only --body-file must be rejected');
  assert.equal(blankRes.failureClass, 'missing', `whitespace-only --body-file must report failureClass 'missing'; got ${blankRes.failureClass}`);
  assertSanitizedDenial(blankRes.reason, 'whitespace-only --body-file', [fakeHome, repo]);

  // Paired clean regular sibling files 'sym' and 'body.md' succeed cleanly on every OS.
  fs.writeFileSync(path.join(repo, 'sym'), validTaskBody(), 'utf8');
  fs.writeFileSync(path.join(repo, 'body.md'), validTaskBody(), 'utf8');

  const cleanSymDirect = mod.readValidatedBodyFile('sym', repo, env, repo);
  assert.equal(cleanSymDirect.ok, true, `clean sibling "sym" must succeed; got ${cleanSymDirect.ok ? '' : cleanSymDirect.reason}`);
  const cleanSymHook = mod.evaluateIssuePreflight(
    {
      harness: 'claude-code',
      surface: 'cli',
      toolKind: 'shell',
      command: 'gh issue create --type Task --milestone v0.0 --title "governance: clean sym control" --body-file sym',
      cwd: repo,
      env,
    },
    { hookRepoRoot: REPO_ROOT },
  );
  assert.equal(cleanSymHook.decision, 'allow', `clean sibling "sym" hook control must allow; reason=${cleanSymHook.reason ?? ''}`);
  assert.equal(cleanSymHook.exitCode, 0);

  const cleanBodyDirect = mod.readValidatedBodyFile('body.md', repo, env, repo);
  assert.equal(cleanBodyDirect.ok, true, `clean sibling "body.md" must succeed; got ${cleanBodyDirect.ok ? '' : cleanBodyDirect.reason}`);

  // Cross-platform (including Windows): non-existent leading-space ' body.md' beside existing 'body.md'
  // must fail with 'missing' rather than silently trimming onto 'body.md' (catches buggy trimStart()).
  const missingLeadingSpace = mod.readValidatedBodyFile(' body.md', repo, env, repo);
  assert.equal(missingLeadingSpace.ok, false, 'non-existent leading-space " body.md" must not silently trim onto existing "body.md"');
  assert.equal(
    missingLeadingSpace.failureClass,
    'missing',
    `non-existent leading-space " body.md" must report failureClass 'missing'; got ${missingLeadingSpace.failureClass}`,
  );
  assertSanitizedDenial(missingLeadingSpace.reason, 'non-existent leading-space sibling', [fakeHome, repo]);

  // POSIX leading/trailing-whitespace filename semantics (NTFS strips trailing spaces on win32).
  if (process.platform !== 'win32') {
    // Plant a valid Task body inside fakeHome/.ssh/id_rsa so any credential-guard bypass would otherwise pass linting.
    const fakeIdRsa = path.join(fakeSshDir, 'id_rsa');
    fs.writeFileSync(fakeIdRsa, validTaskBody(), 'utf8');
    fs.symlinkSync(fakeIdRsa, path.join(repo, 'sym '), 'file');
    fs.symlinkSync(fakeIdRsa, path.join(repo, ' sym'), 'file');

    const symSpaceDirect = mod.readValidatedBodyFile('sym ', repo, env, repo);
    assert.equal(symSpaceDirect.ok, false, 'trailing-space symlink "sym " must be denied instead of trimming onto clean sibling "sym"');
    assert.equal(
      symSpaceDirect.failureClass,
      'credential',
      `trailing-space symlink "sym " must fail strictly with failureClass 'credential'; got ${symSpaceDirect.failureClass}`,
    );
    assert.match(symSpaceDirect.reason, /credential/i, 'trailing-space symlink "sym " reason must report credential denial');
    assertSanitizedDenial(symSpaceDirect.reason, 'trailing-space symlink direct', [fakeHome, repo]);

    const symSpaceHook = mod.evaluateIssuePreflight(
      {
        harness: 'claude-code',
        surface: 'cli',
        toolKind: 'shell',
        command: 'gh issue create --type Task --milestone v0.0 --title "governance: trailing space check" --body-file "sym "',
        cwd: repo,
        env,
      },
      { hookRepoRoot: REPO_ROOT },
    );
    assert.equal(symSpaceHook.decision, 'deny', 'evaluateIssuePreflight must deny --body-file "sym " instead of trimming onto "sym"');
    assert.equal(symSpaceHook.exitCode, 2, `evaluateIssuePreflight must exit 2 for --body-file "sym "; got ${symSpaceHook.exitCode}`);
    assert.match(symSpaceHook.reason ?? '', /credential/i, 'evaluateIssuePreflight reason for "sym " must report credential denial');
    assertSanitizedDenial(symSpaceHook.reason ?? '', 'trailing-space symlink hook', [fakeHome, repo]);

    const leadingSymDirect = mod.readValidatedBodyFile(' sym', repo, env, repo);
    assert.equal(leadingSymDirect.ok, false, 'leading-space symlink " sym" must be denied instead of trimming onto clean sibling "sym"');
    assert.equal(
      leadingSymDirect.failureClass,
      'credential',
      `leading-space symlink " sym" must fail strictly with failureClass 'credential'; got ${leadingSymDirect.failureClass}`,
    );
    assert.match(leadingSymDirect.reason, /credential/i, 'leading-space symlink " sym" reason must report credential denial');
    assertSanitizedDenial(leadingSymDirect.reason, 'leading-space symlink direct', [fakeHome, repo]);

    const leadingSymHook = mod.evaluateIssuePreflight(
      {
        harness: 'claude-code',
        surface: 'cli',
        toolKind: 'shell',
        command: 'gh issue create --type Task --milestone v0.0 --title "governance: leading space check" --body-file " sym"',
        cwd: repo,
        env,
      },
      { hookRepoRoot: REPO_ROOT },
    );
    assert.equal(leadingSymHook.decision, 'deny', 'evaluateIssuePreflight must deny --body-file " sym" instead of trimming onto "sym"');
    assert.equal(leadingSymHook.exitCode, 2, `evaluateIssuePreflight must exit 2 for --body-file " sym"; got ${leadingSymHook.exitCode}`);
    assert.match(leadingSymHook.reason ?? '', /credential/i, 'evaluateIssuePreflight reason for " sym" must report credential denial');
    assertSanitizedDenial(leadingSymHook.reason ?? '', 'leading-space symlink hook', [fakeHome, repo]);

    // Non-existent 'body.md ' beside clean existing 'body.md' must fail with 'missing', never silently open 'body.md'.
    const missingTrailingSpace = mod.readValidatedBodyFile('body.md ', repo, env, repo);
    assert.equal(missingTrailingSpace.ok, false, 'non-existent "body.md " must not silently trim onto existing "body.md"');
    assert.equal(
      missingTrailingSpace.failureClass,
      'missing',
      `non-existent "body.md " must report failureClass 'missing'; got ${missingTrailingSpace.failureClass}`,
    );
    assertSanitizedDenial(missingTrailingSpace.reason, 'non-existent trailing-space sibling', [fakeHome, repo]);
  }
});
