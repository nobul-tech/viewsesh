// Unit tests for `tools/ci/src/red-first.ts` (RFC-0008 REQ-BLD-043, REQ-BLD-044).
// Invokes the CLI as a child process over generated git histories and PR body or
// event files so every test fails by AssertionError while the CLI does not exist.

import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { checkout, cleanEnv, commitFiles, fixtureRepo, head, newBranch, REPO_ROOT, tempDir } from './git-fixture.ts';

const CLI = path.join(REPO_ROOT, 'tools', 'ci', 'src', 'red-first.ts');
const PKG = '{ "type": "module" }\n';

interface Run {
  status: number | null;
  stdout: string;
  stderr: string;
}

function runCli(args: string[], env: Record<string, string | undefined> = cleanEnv()): Run {
  const r = spawnSync(process.execPath, [CLI, ...args], { cwd: REPO_ROOT, env, encoding: 'utf8', timeout: 60_000 });
  assert.equal(r.error, undefined, `CLI did not start: ${r.error?.message ?? ''}`);
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

function runCliAsync(args: string[], env: Record<string, string | undefined> = cleanEnv()): Promise<Run> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [CLI, ...args], { cwd: REPO_ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
    const out: Buffer[] = [];
    const err: Buffer[] = [];
    child.stdout.on('data', (c: Buffer) => out.push(c));
    child.stderr.on('data', (c: Buffer) => err.push(c));
    child.on('error', reject);
    child.on('close', (status) => {
      resolve({ status, stdout: Buffer.concat(out).toString('utf8'), stderr: Buffer.concat(err).toString('utf8') });
    });
  });
}

function show(r: Run): string {
  return `status=${r.status}\nstdout:\n${r.stdout}\nstderr:\n${r.stderr}`;
}

function writeTemp(t: TestContext, name: string, content: string): string {
  const file = path.join(tempDir(t, 'viewsesh-red-first-'), name);
  fs.writeFileSync(file, content);
  return file;
}

function demoTest(id: string): string {
  return [
    "import assert from 'node:assert/strict';",
    "import { test } from 'node:test';",
    "import { answer } from '../src/demo.ts';",
    `test('${id} returns 42', () => {`,
    '  assert.equal(answer(), 42);',
    '});',
    '',
  ].join('\n');
}

function makeRedGreenRepo(t: TestContext, id: string): { repo: string; base: string; red: string; green: string } {
  const repo = fixtureRepo(t, {
    'package.json': PKG,
    'tools/demo/src/demo.ts': 'export function answer(): number { return 0; }\n',
  });
  const base = head(repo);
  newBranch(repo, 'feature/demo');
  const red = commitFiles(repo, { 'tools/demo/test/demo.test.ts': demoTest(id) }, 'test: add failing test');
  const green = commitFiles(repo, { 'tools/demo/src/demo.ts': 'export function answer(): number { return 42; }\n' }, 'feat: make test pass');
  return { repo, base, red, green };
}

test('REQ-BLD-043 a test failing by assertion at its first PR commit and passing at HEAD exits 0 and reports both commits', (t) => {
  const { repo, base, red, green } = makeRedGreenRepo(t, 'REQ-TST-001');
  const r = runCli(['--repo', repo, '--base', base, '--head', green]);
  assert.equal(r.status, 0, show(r));
  assert.ok(r.stdout.includes('REQ-TST-001'), show(r));
  assert.ok(r.stdout.includes(red), `expected red commit ${red} on stdout; ${show(r)}`);
  assert.ok(r.stdout.includes(green), `expected green commit ${green} on stdout; ${show(r)}`);
});

test('REQ-BLD-044 records red and green commits for each checked test in summary, comment and GITHUB_STEP_SUMMARY', (t) => {
  const { repo, base, red, green } = makeRedGreenRepo(t, 'REQ-TST-002');
  const dir = tempDir(t, 'viewsesh-red-first-out-');
  const summaryFile = path.join(dir, 'summary.md');
  const commentFile = path.join(dir, 'comment.md');
  const r1 = runCli(['--repo', repo, '--base', base, '--head', green, '--summary-file', summaryFile, '--comment-file', commentFile]);
  assert.equal(r1.status, 0, show(r1));
  for (const file of [summaryFile, commentFile]) {
    const text = fs.readFileSync(file, 'utf8');
    assert.ok(text.includes('REQ-TST-002'), `${file}: ${text}`);
    assert.ok(text.includes(red), `${file} missing red ${red}: ${text}`);
    assert.ok(text.includes(green), `${file} missing green ${green}: ${text}`);
  }
  const stepSummary = path.join(dir, 'step-summary.md');
  const r2 = runCli(['--repo', repo, '--base', base, '--head', green], { ...cleanEnv(), GITHUB_STEP_SUMMARY: stepSummary });
  assert.equal(r2.status, 0, show(r2));
  const stepText = fs.readFileSync(stepSummary, 'utf8');
  assert.ok(stepText.includes('REQ-TST-002') && stepText.includes(red) && stepText.includes(green), stepText);
});

test('REQ-BLD-043 a test failing by import error at its first commit fails with remediation and passes when listed in --event-file with a reason', (t) => {
  const repo = fixtureRepo(t, { 'package.json': PKG });
  const base = head(repo);
  newBranch(repo, 'feature/import-err');
  commitFiles(repo, { 'tools/demo/test/demo.test.ts': demoTest('REQ-TST-003') }, 'test: add test before module');
  const green = commitFiles(repo, { 'tools/demo/src/demo.ts': 'export function answer(): number { return 42; }\n' }, 'feat: add module');

  const fail = runCli(['--repo', repo, '--base', base, '--head', green]);
  assert.equal(fail.status, 1, show(fail));
  assert.ok(fail.stderr.includes('REQ-TST-003'), `expected test ID on stderr; ${show(fail)}`);
  assert.match(fail.stderr, /import|compile|assertion/i, show(fail));
  assert.match(fail.stderr, /Remediation/i, show(fail));
  assert.match(fail.stderr, /Test changes/i, show(fail));

  const eventFile = writeTemp(
    t,
    'event.json',
    JSON.stringify({ pull_request: { body: '## Test changes\n\n- REQ-TST-003: module did not exist at first commit during scaffold\n' } }),
  );
  const pass = runCli(['--repo', repo, '--base', base, '--head', green, '--event-file', eventFile]);
  assert.equal(pass.status, 0, show(pass));
});

test('REQ-BLD-043 a test passing at its first commit fails unless listed under Test changes with a reason via --pr-body-file', (t) => {
  const repo = fixtureRepo(t, { 'package.json': PKG });
  const base = head(repo);
  newBranch(repo, 'feature/already-green');
  const first = commitFiles(
    repo,
    {
      'tools/demo/src/demo.ts': 'export function answer(): number { return 42; }\n',
      'tools/demo/test/demo.test.ts': demoTest('REQ-TST-004'),
    },
    'feat: add module and test together',
  );

  const noBody = runCli(['--repo', repo, '--base', base, '--head', first]);
  assert.equal(noBody.status, 1, show(noBody));
  assert.ok(noBody.stderr.includes('REQ-TST-004'), show(noBody));
  assert.match(noBody.stderr, /passed|never failed|assertion/i, show(noBody));
  assert.match(noBody.stderr, /Remediation/i, show(noBody));
  assert.match(noBody.stderr, /Test changes/i, show(noBody));

  const noReason = writeTemp(t, 'no-reason.md', '## Test changes\n\n- REQ-TST-004\n');
  const stillFail = runCli(['--repo', repo, '--base', base, '--head', first, '--pr-body-file', noReason]);
  assert.equal(stillFail.status, 1, show(stillFail));
  assert.match(stillFail.stderr, /reason/i, show(stillFail));
  assert.match(stillFail.stderr, /Remediation/i, show(stillFail));

  const withReason = writeTemp(t, 'with-reason.md', '## Test changes\n\n- REQ-TST-004: backfills coverage for pre-existing helper\n');
  const pass = runCli(['--repo', repo, '--base', base, '--head', first, '--pr-body-file', withReason]);
  assert.equal(pass.status, 0, show(pass));
});

test('REQ-BLD-043 a test still failing at HEAD exits 1 with actionable remediation', (t) => {
  const repo = fixtureRepo(t, {
    'package.json': PKG,
    'tools/demo/src/demo.ts': 'export function answer(): number { return 0; }\n',
  });
  const base = head(repo);
  newBranch(repo, 'feature/still-red');
  commitFiles(repo, { 'tools/demo/test/demo.test.ts': demoTest('REQ-TST-005') }, 'test: add failing test');
  const badHead = commitFiles(repo, { 'tools/demo/src/demo.ts': 'export function answer(): number { return 1; }\n' }, 'fix: wrong answer');

  const fail = runCli(['--repo', repo, '--base', base, '--head', badHead]);
  assert.equal(fail.status, 1, show(fail));
  assert.ok(fail.stderr.includes('REQ-TST-005'), show(fail));
  assert.match(fail.stderr, /head/i, show(fail));
  assert.match(fail.stderr, /Remediation/i, show(fail));
});

test('REQ-BLD-043 CLI --help lists all flags and exits 0; missing --base or unknown flag exits 2', () => {
  const help = runCli(['--help']);
  assert.equal(help.status, 0, show(help));
  for (const flag of ['--base', '--head', '--repo', '--pr-body-file', '--event-file', '--summary-file', '--comment-file', '--help']) {
    assert.ok(help.stdout.includes(flag), `expected ${flag} in --help output; ${show(help)}`);
  }

  const missingBase = runCli([]);
  assert.equal(missingBase.status, 2, show(missingBase));
  assert.match(missingBase.stderr, /--base/i, show(missingBase));

  const unknown = runCli(['--base', 'HEAD', '--bogus']);
  assert.equal(unknown.status, 2, show(unknown));
});

test('REQ-BLD-043 ignores decoys in comments/strings/regexes, handles division before test(), uses merge-base, and prints exit-3 remediation', (t) => {
  const repo = fixtureRepo(t, { 'package.json': PKG, 'tools/demo/src/demo.ts': 'export const a = 4;\n' });
  const branchBase = head(repo);
  newBranch(repo, 'feature/decoy-div');
  const decoyCode = [
    "import assert from 'node:assert/strict';",
    "import { test } from 'node:test';",
    "// test('REQ-TST-090 comment', () => {});",
    'const s = "test(\'REQ-TST-091 str\', () => {})";',
    'const r = /\'test("REQ-TST-092 re")/;',
    "const x = 4 / 2; test('REQ-TST-093 after div', () => { assert.ok(s.length + r.source.length + x > 0); }); const y = 6 / 2; void y;",
    '',
  ].join('\n');
  const divTip = commitFiles(repo, { 'tools/demo/test/decoy.test.ts': decoyCode }, 'test: decoy + passing test after division');
  const divFail = runCli(['--repo', repo, '--base', branchBase, '--head', divTip]);
  assert.equal(divFail.status, 1, show(divFail));
  assert.ok(divFail.stderr.includes('REQ-TST-093'), show(divFail));
  for (const id of ['REQ-TST-090', 'REQ-TST-091', 'REQ-TST-092']) assert.ok(!divFail.stderr.includes(id), `decoy ${id} matched; ${show(divFail)}`);

  const cleanRepo = fixtureRepo(t, {
    'package.json': PKG,
    'tools/demo/src/demo.ts': 'export const answer = () => 42;\n',
    'tools/demo/test/a.test.ts': demoTest('REQ-TST-095'),
  });
  newBranch(cleanRepo, 'feature/readme');
  const readmeTip = commitFiles(cleanRepo, { 'README.md': 'hi\n' }, 'docs: touch readme');
  checkout(cleanRepo, 'main');
  const newerMain = commitFiles(cleanRepo, { 'tools/demo/test/a.test.ts': demoTest('REQ-TST-096') }, 'test: rename on main');
  const mbPass = runCli(['--repo', cleanRepo, '--base', newerMain, '--head', readmeTip]);
  assert.equal(mbPass.status, 0, show(mbPass));

  const badRef = runCli(['--repo', cleanRepo, '--base', 'nonexistent-ref-xyz', '--head', readmeTip]);
  assert.equal(badRef.status, 3, show(badRef));
  assert.match(badRef.stderr, /Remediation/i, show(badRef));
});

test('REQ-BLD-128 writes red and green commits to GITHUB_STEP_SUMMARY citing REQ-BLD-128, writes --comment-file only when passed, and exits 3 on summary I/O failure', (t) => {
  const { repo, base, red, green } = makeRedGreenRepo(t, 'REQ-TST-128');
  const dir = tempDir(t, 'viewsesh-red-first-128-');
  const stepSummary = path.join(dir, 'step-summary.md');

  const r1 = runCli(['--repo', repo, '--base', base, '--head', green], { ...cleanEnv(), GITHUB_STEP_SUMMARY: stepSummary });
  assert.equal(r1.status, 0, show(r1));
  const stepText = fs.readFileSync(stepSummary, 'utf8');
  assert.ok(stepText.includes('REQ-BLD-128'), `expected REQ-BLD-128 in GITHUB_STEP_SUMMARY: ${stepText}`);
  assert.ok(stepText.includes('REQ-TST-128') && stepText.includes(red) && stepText.includes(green), stepText);
  assert.deepEqual(fs.readdirSync(dir), ['step-summary.md'], 'omits PR comment file when --comment-file is omitted');

  const summaryFile = path.join(dir, 'summary.md');
  const commentFile = path.join(dir, 'comment.md');
  const r2 = runCli(['--repo', repo, '--base', base, '--head', green, '--summary-file', summaryFile, '--comment-file', commentFile]);
  assert.equal(r2.status, 0, show(r2));
  for (const file of [summaryFile, commentFile]) {
    const text = fs.readFileSync(file, 'utf8');
    assert.ok(text.includes('REQ-BLD-128'), `${file} missing REQ-BLD-128: ${text}`);
    assert.ok(text.includes('REQ-TST-128') && text.includes(red) && text.includes(green), `${file}: ${text}`);
  }

  const badDir = path.join(dir, 'unwritable-dir');
  fs.mkdirSync(badDir);
  for (const ioFail of [
    runCli(['--repo', repo, '--base', base, '--head', green], { ...cleanEnv(), GITHUB_STEP_SUMMARY: badDir }),
    runCli(['--repo', repo, '--base', base, '--head', green, '--summary-file', badDir]),
  ]) {
    assert.equal(ioFail.status, 3, show(ioFail));
    assert.match(ioFail.stderr, /EISDIR|EACCES|EPERM|illegal operation|directory/i, show(ioFail));
    assert.match(ioFail.stderr, /Remediation/i, show(ioFail));
    assert.match(ioFail.stderr, /re-?run/i, show(ioFail));
  }
});

test('REQ-BLD-128 posts PR comment on writable token for same-repo PR, omits comment on fork PR, and logs non-blocking API-status warning preserving job summary on HTTP error', async (t) => {
  const { repo, base, red, green } = makeRedGreenRepo(t, 'REQ-TST-129');
  const dir = tempDir(t, 'viewsesh-red-first-api-');
  const received: Array<{ method: string | undefined; url: string | undefined; auth: string | undefined; body: string }> = [];
  let nextStatus = 201;

  const server = http.createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', () => {
      received.push({
        method: req.method,
        url: req.url,
        auth: req.headers.authorization,
        body: Buffer.concat(chunks).toString('utf8'),
      });
      res.writeHead(nextStatus, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ id: 1 }));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise<void>((resolve) => server.close(() => resolve())));
  const apiUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  // Case A: Same-repo PR with writable token posts comment and writes job summary.
  const sameRepoEvent = writeTemp(
    t,
    'same-repo-event.json',
    JSON.stringify({
      repository: { full_name: 'nobul-tech/viewsesh' },
      pull_request: {
        number: 42,
        body: '',
        head: { repo: { full_name: 'nobul-tech/viewsesh', fork: false } },
        base: { repo: { full_name: 'nobul-tech/viewsesh' } },
      },
    }),
  );
  const summaryA = path.join(dir, 'summary-a.md');
  const resA = await runCliAsync(['--repo', repo, '--base', base, '--head', green, '--event-file', sameRepoEvent], {
    ...cleanEnv(),
    GITHUB_STEP_SUMMARY: summaryA,
    GITHUB_TOKEN: 'test-write-token',
    GITHUB_API_URL: apiUrl,
  });
  assert.equal(resA.status, 0, show(resA));
  const textA = fs.readFileSync(summaryA, 'utf8');
  assert.ok(textA.includes('REQ-TST-129') && textA.includes(red) && textA.includes(green), textA);
  assert.equal(received.length, 1, `expected 1 PR comment POST; ${show(resA)}`);
  assert.equal(received[0]?.method, 'POST');
  assert.equal(received[0]?.url, '/repos/nobul-tech/viewsesh/issues/42/comments');
  assert.equal(received[0]?.auth, 'Bearer test-write-token');
  const payloadA = JSON.parse(received[0]?.body ?? '{}') as { body?: string };
  assert.ok(payloadA.body?.includes('REQ-BLD-128') && payloadA.body?.includes(red) && payloadA.body?.includes(green), received[0]?.body);

  // Case B: Fork PR omits comment (REQ-SEC-160) while still writing job summary.
  received.length = 0;
  const forkEvent = writeTemp(
    t,
    'fork-event.json',
    JSON.stringify({
      repository: { full_name: 'nobul-tech/viewsesh' },
      pull_request: {
        number: 43,
        body: '',
        head: { repo: { full_name: 'contributor/viewsesh', fork: true } },
        base: { repo: { full_name: 'nobul-tech/viewsesh' } },
      },
    }),
  );
  const summaryB = path.join(dir, 'summary-b.md');
  const resB = await runCliAsync(['--repo', repo, '--base', base, '--head', green, '--event-file', forkEvent], {
    ...cleanEnv(),
    GITHUB_STEP_SUMMARY: summaryB,
    GITHUB_TOKEN: 'test-write-token',
    GITHUB_API_URL: apiUrl,
  });
  assert.equal(resB.status, 0, show(resB));
  assert.equal(received.length, 0, `expected 0 PR comment POSTs on fork PR; ${show(resB)}`);
  const textB = fs.readFileSync(summaryB, 'utf8');
  assert.ok(textB.includes('REQ-TST-129') && textB.includes(red) && textB.includes(green), textB);

  // Case C: Comment API failure logs a non-blocking warning naming HTTP status while preserving job summary.
  received.length = 0;
  nextStatus = 403;
  const summaryC = path.join(dir, 'summary-c.md');
  const resC = await runCliAsync(['--repo', repo, '--base', base, '--head', green, '--event-file', sameRepoEvent], {
    ...cleanEnv(),
    GITHUB_STEP_SUMMARY: summaryC,
    GITHUB_TOKEN: 'test-write-token',
    GITHUB_API_URL: apiUrl,
  });
  assert.equal(resC.status, 0, `comment API 403 must remain non-blocking; ${show(resC)}`);
  assert.equal(received.length, 1, `expected 1 attempted comment POST; ${show(resC)}`);
  assert.match(resC.stderr, /warning/i, show(resC));
  assert.match(resC.stderr, /403/, show(resC));
  const textC = fs.readFileSync(summaryC, 'utf8');
  assert.ok(textC.includes('REQ-TST-129') && textC.includes(red) && textC.includes(green), textC);
});

test('REQ-BLD-043 parses Test changes exemptions beneath nested level-3 subheadings', (t) => {
  const repo = fixtureRepo(t, { 'package.json': PKG });
  const base = head(repo);
  newBranch(repo, 'feature/nested-heading');
  const first = commitFiles(
    repo,
    {
      'tools/demo/src/demo.ts': 'export function answer(): number { return 42; }\n',
      'tools/demo/test/demo.test.ts': demoTest('REQ-TST-130'),
    },
    'feat: add module and test together',
  );
  const nestedBody = writeTemp(
    t,
    'nested-body.md',
    '## Test changes\n\n### Retagged tests\n\n- REQ-TST-130: retagged from superseded requirement per RFC update\n',
  );
  const res = runCli(['--repo', repo, '--base', base, '--head', first, '--pr-body-file', nestedBody]);
  assert.equal(res.status, 0, show(res));
});

test('REQ-BLD-043 matches TAP-escaped hash and backslash characters in requirement test titles without false mismatch', (t) => {
  const repo = fixtureRepo(t, {
    'package.json': PKG,
    'tools/demo/src/demo.ts': 'export function answer(): number { return 0; }\n',
  });
  const base = head(repo);
  newBranch(repo, 'feature/tap-escape');
  const testCode = [
    "import assert from 'node:assert/strict';",
    "import { test } from 'node:test';",
    "import { answer } from '../src/demo.ts';",
    "test('REQ-TST-140 handles #123 hash in title', () => {",
    '  assert.equal(answer(), 42);',
    '});',
    "test('REQ-TST-141 handles # SKIP literal in title without directive split', () => {",
    '  assert.equal(answer(), 42);',
    '});',
    "test('REQ-TST-142 handles literal \\\\ backslash and \\\\# combo', () => {",
    '  assert.equal(answer(), 42);',
    '});',
    '',
  ].join('\n');
  const red = commitFiles(repo, { 'tools/demo/test/demo.test.ts': testCode }, 'test: add hash-titled failing tests');
  const green = commitFiles(repo, { 'tools/demo/src/demo.ts': 'export function answer(): number { return 42; }\n' }, 'feat: make hash-titled tests pass');

  const r = runCli(['--repo', repo, '--base', base, '--head', green]);
  assert.equal(r.status, 0, show(r));
  assert.ok(r.stdout.includes('REQ-TST-140 handles #123 hash in title'), show(r));
  assert.ok(r.stdout.includes('REQ-TST-141 handles # SKIP literal in title without directive split'), show(r));
  assert.ok(r.stdout.includes('REQ-TST-142 handles literal \\ backslash and \\# combo'), show(r));
  assert.ok(r.stdout.includes(red) && r.stdout.includes(green), show(r));

  // Verify real TAP # SKIP directive still registers as skipped after an escaped hash in the title.
  const skipRepo = fixtureRepo(t, { 'package.json': PKG });
  const skipBase = head(skipRepo);
  newBranch(skipRepo, 'feature/tap-escape-skip');
  const skipCode = [
    "import assert from 'node:assert/strict';",
    "import { test } from 'node:test';",
    "test.skip('REQ-TST-143 skipped test with #123 hash in title', () => {",
    '  assert.equal(1, 2);',
    '});',
    '',
  ].join('\n');
  const skipHead = commitFiles(skipRepo, { 'tools/demo/test/skip.test.ts': skipCode }, 'test: add skipped hash-titled test');
  const rSkip = runCli(['--repo', skipRepo, '--base', skipBase, '--head', skipHead]);
  assert.equal(rSkip.status, 1, show(rSkip));
  assert.ok(rSkip.stderr.includes('REQ-TST-143 skipped test with #123 hash in title'), show(rSkip));
  assert.match(rSkip.stderr, /outcome:\s*skipped/i, show(rSkip));
});
