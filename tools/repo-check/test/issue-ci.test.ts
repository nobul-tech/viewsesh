// Unit tests for GitHub Actions issue lint & comment handlers (`ci:issue-lint`
// and `ci:issue-comment`, RFC-0041 REQ-ISS-012; TC-0041-01, TC-0041-02).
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

const MOD_PATH = path.join(REPO_ROOT, 'tools', 'repo-check', 'src', 'issue-ci.ts');

interface CiLintFinding {
  ruleId: string;
  severity: 'error' | 'warning';
  line: number | null;
  templateId: string;
}

interface CiLintResult {
  schemaVersion: 1;
  issueNumber: number;
  status: 'pass' | 'fail';
  authorClass: 'internal' | 'external';
  findings: CiLintFinding[];
  truncatedFindingsCount?: number;
}

interface GhExecResult {
  status: number | null;
  stdout: string;
  stderr: string;
  error?: Error;
}

interface IssueCiModule {
  runCiLint(opts: { eventFile: string; outputFile?: string; root?: string; io?: { stdout?: (s: string) => void; stderr?: (s: string) => void } }): {
    exitCode: number;
    result?: CiLintResult;
    resultJson?: string;
    shouldComment?: boolean;
  };
  runCiComment(opts: {
    resultJsonRaw: string;
    repo: string;
    execGh?: (args: readonly string[], input?: string) => GhExecResult;
    io?: { stdout?: (s: string) => void; stderr?: (s: string) => void };
  }): { exitCode: number; action: 'skipped' | 'created' | 'updated' | 'noop' | 'error'; commentBody?: string };
  runCli(
    argv: readonly string[],
    deps?: {
      io?: { stdout?: (s: string) => void; stderr?: (s: string) => void };
      env?: NodeJS.ProcessEnv;
      execGh?: (args: readonly string[], input?: string) => GhExecResult;
      root?: string;
    },
  ): number;
}

async function loadIssueCi(): Promise<IssueCiModule> {
  assert.equal(fs.existsSync(MOD_PATH), true, `expected ${MOD_PATH} to exist`);
  const mod = (await import(pathToFileURL(MOD_PATH).href)) as Partial<IssueCiModule>;
  assert.equal(typeof mod.runCiLint, 'function', 'issue-ci.ts must export runCiLint');
  assert.equal(typeof mod.runCiComment, 'function', 'issue-ci.ts must export runCiComment');
  assert.equal(typeof mod.runCli, 'function', 'issue-ci.ts must export runCli');
  return mod as IssueCiModule;
}

function captureIo(): { out: () => string; err: () => string; io: { stdout: (s: string) => void; stderr: (s: string) => void } } {
  let stdout = '';
  let stderr = '';
  return {
    out: () => stdout,
    err: () => stderr,
    io: {
      stdout: (s) => {
        stdout += s;
      },
      stderr: (s) => {
        stderr += s;
      },
    },
  };
}

function makeTempDir(t: { after: (fn: () => void) => void }): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-issue-ci-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  return dir;
}

const VALID_TASK_BODY = [
  'Condensed: Implement GitHub Actions issue lint and comment handlers cleanly.',
  '',
  '## Problem',
  '',
  'Actions needs bounded Job 1 outputs and a gated Job 2 comment handler.',
  '',
  '## Specifications and features',
  '',
  '- **RFCs and requirements:** `RFC-0041` (`REQ-ISS-012`)',
  '',
  '## Definition of done',
  '',
  '- [ ] Handlers emit bounded JSON and upsert static templates cleanly.',
  '',
  'Agent-Session: ses_example0000000000000012',
].join('\n');

test('REQ-ISS-012: ci:issue-lint reads GITHUB_EVENT_PATH, emits <= 16 KiB single-line ASCII JSON with zero raw text and truncation marker, sets should_comment strictly for internal authors', async (t) => {
  const mod = await loadIssueCi();
  const tmp = makeTempDir(t);

  // Internal failing event: writes result_json + should_comment=true to GITHUB_OUTPUT, exits 1, zero raw text echoed.
  const secretTitleFragment = 'UNIQUE_RAW_TITLE_TOKEN_9944';
  const secretBodyFragment = 'UNIQUE_RAW_BODY_TOKEN_8833';
  const internalFailEvent = path.join(tmp, 'internal-fail.json');
  const ghOutFail = path.join(tmp, 'out-fail.txt');
  fs.writeFileSync(
    internalFailEvent,
    JSON.stringify({
      action: 'opened',
      sender: { login: 'nobul-jose' },
      issue: {
        number: 701,
        title: `governance: ${secretTitleFragment}`,
        body: `Condensed: ${secretBodyFragment} with enough chars.\n\n## Problem\n\nBlocked by: #424\nDue date: 2027-01-10\n`,
        author_association: 'OWNER',
        user: { login: 'nobul-jose' },
        type: { name: 'Task' },
        milestone: { title: 'v0.0', due_on: null },
        labels: [],
      },
    }),
    'utf8',
  );

  const failIo = captureIo();
  const failRes = mod.runCiLint({ eventFile: internalFailEvent, outputFile: ghOutFail, root: REPO_ROOT, io: failIo.io });
  assert.equal(failRes.exitCode, 1);
  assert.equal(failRes.shouldComment, true);
  assert.ok(failRes.resultJson !== undefined);
  assert.equal(failRes.resultJson.includes('\n'), false, 'result_json must be strictly single-line');
  assert.equal(failRes.resultJson.includes('\r'), false, 'result_json must not contain CR');
  assert.equal(/^[\x20-\x7e]+$/.test(failRes.resultJson), true, 'result_json must be strictly printable ASCII');
  assert.ok(Buffer.byteLength(failRes.resultJson, 'utf8') <= 16_384, 'result_json must stay <= 16 KiB');
  assert.equal(failRes.resultJson.includes(secretTitleFragment), false, 'zero raw title text in result_json');
  assert.equal(failRes.resultJson.includes(secretBodyFragment), false, 'zero raw body text in result_json');

  const parsedFail = JSON.parse(failRes.resultJson) as CiLintResult;
  assert.equal(parsedFail.schemaVersion, 1);
  assert.equal(parsedFail.issueNumber, 701);
  assert.equal(parsedFail.status, 'fail');
  assert.equal(parsedFail.authorClass, 'internal');
  assert.ok(parsedFail.findings.length >= 2);
  for (const f of parsedFail.findings) {
    assert.deepEqual(Object.keys(f).sort(), ['line', 'ruleId', 'severity', 'templateId']);
  }

  const outFileText = fs.readFileSync(ghOutFail, 'utf8');
  assert.match(outFileText, /^result_json=\{.*\}$/m);
  assert.match(outFileText, /^should_comment=true$/m);

  // Internal passing event: status pass, should_comment=true (allows fail -> pass comment update), exit 0.
  const internalPassEvent = path.join(tmp, 'internal-pass.json');
  const ghOutPass = path.join(tmp, 'out-pass.txt');
  fs.writeFileSync(
    internalPassEvent,
    JSON.stringify({
      action: 'edited',
      sender: { login: 'nobul-jose' },
      issue: {
        number: 702,
        title: 'governance: clean passing task',
        body: VALID_TASK_BODY,
        author_association: 'OWNER',
        user: { login: 'nobul-jose' },
        type: { name: 'Task' },
        milestone: { title: 'v0.0', due_on: null },
        labels: [],
      },
    }),
    'utf8',
  );
  const passRes = mod.runCiLint({ eventFile: internalPassEvent, outputFile: ghOutPass, root: REPO_ROOT, io: captureIo().io });
  assert.equal(passRes.exitCode, 0);
  assert.equal(passRes.result?.status, 'pass');
  assert.equal(passRes.shouldComment, true);

  // External failing event: authorClass external, should_comment MUST be false so Job 2 never runs.
  const externalFailEvent = path.join(tmp, 'external-fail.json');
  const ghOutExt = path.join(tmp, 'out-ext.txt');
  fs.writeFileSync(
    externalFailEvent,
    JSON.stringify({
      action: 'opened',
      sender: { login: 'outside-user' },
      issue: {
        number: 703,
        title: 'External bug',
        body: 'TBD',
        author_association: 'NONE',
        user: { login: 'outside-user' },
        type: { name: 'Bug' },
        milestone: null,
        labels: ['bug'],
      },
    }),
    'utf8',
  );
  const extRes = mod.runCiLint({ eventFile: externalFailEvent, outputFile: ghOutExt, root: REPO_ROOT, io: captureIo().io });
  assert.equal(extRes.exitCode, 1);
  assert.equal(extRes.result?.authorClass, 'external');
  assert.equal(extRes.shouldComment, false, 'external issues must NEVER set should_comment=true');
  assert.match(fs.readFileSync(ghOutExt, 'utf8'), /^should_comment=false$/m);

  // > 16 KiB findings payload truncates cleanly with truncatedFindingsCount and warns workflow maintainer.
  const manyLines = Array.from({ length: 350 }, (_, i) => `Due date: 2027-01-${String((i % 28) + 1).padStart(2, '0')}`).join('\n');
  const hugeFindingsEvent = path.join(tmp, 'huge-findings.json');
  const ghOutHuge = path.join(tmp, 'out-huge.txt');
  fs.writeFileSync(
    hugeFindingsEvent,
    JSON.stringify({
      action: 'opened',
      sender: { login: 'nobul-jose' },
      issue: {
        number: 704,
        title: 'governance: many findings cap test',
        body: `${VALID_TASK_BODY}\n${manyLines}\n`,
        author_association: 'OWNER',
        user: { login: 'nobul-jose' },
        type: { name: 'Task' },
        milestone: { title: 'v0.0', due_on: null },
        labels: [],
      },
    }),
    'utf8',
  );
  const hugeIo = captureIo();
  const hugeRes = mod.runCiLint({ eventFile: hugeFindingsEvent, outputFile: ghOutHuge, root: REPO_ROOT, io: hugeIo.io });
  assert.equal(hugeRes.exitCode, 1);
  assert.ok(hugeRes.resultJson !== undefined);
  assert.ok(Buffer.byteLength(hugeRes.resultJson, 'utf8') <= 16_384, `expected <= 16384 B, got ${Buffer.byteLength(hugeRes.resultJson, 'utf8')}`);
  const hugeParsed = JSON.parse(hugeRes.resultJson) as CiLintResult;
  assert.ok((hugeParsed.truncatedFindingsCount ?? 0) > 0, 'expected truncatedFindingsCount > 0 when findings exceed 16 KiB');
  assert.match(hugeIo.err(), /workflow maintainer/i);
  assert.match(hugeIo.err(), /npm run check/);

  // Missing GITHUB_EVENT_PATH exits 2.
  const missingIo = captureIo();
  assert.equal(mod.runCli(['--lint'], { io: missingIo.io, env: {}, root: REPO_ROOT }), 2);
});

test('REQ-ISS-012: ci:issue-comment validates env RESULT_JSON, skips external authors, renders static templates with neutralized mentions and upserts fail-to-pass comments', async () => {
  const mod = await loadIssueCi();

  // Reject malformed JSON or invalid schema from env: RESULT_JSON.
  for (const badRaw of [
    '',
    '{ not json',
    JSON.stringify({ schemaVersion: 2, issueNumber: 1, status: 'fail', authorClass: 'internal', findings: [] }),
    JSON.stringify({ schemaVersion: 1, issueNumber: -5, status: 'fail', authorClass: 'internal', findings: [] }),
    JSON.stringify({
      schemaVersion: 1,
      issueNumber: 710,
      status: 'fail',
      authorClass: 'internal',
      findings: [{ ruleId: 'UNKNOWN-INJECTED', severity: 'error', line: 1, templateId: 'EVIL @everyone' }],
    }),
  ]) {
    let ghCalled = false;
    const res = mod.runCiComment({
      resultJsonRaw: badRaw,
      repo: 'nobul-tech/viewsesh',
      execGh: () => {
        ghCalled = true;
        return { status: 0, stdout: '[]', stderr: '' };
      },
      io: captureIo().io,
    });
    assert.equal(res.exitCode, 2, `invalid RESULT_JSON must exit 2: ${badRaw}`);
    assert.equal(ghCalled, false, 'invalid RESULT_JSON must never invoke gh');
  }

  // External authorClass skips completely with zero gh calls.
  let extGhCalls = 0;
  const extSkip = mod.runCiComment({
    resultJsonRaw: JSON.stringify({
      schemaVersion: 1,
      issueNumber: 711,
      status: 'fail',
      authorClass: 'external',
      findings: [{ ruleId: 'ISS-UNI-002', severity: 'error', line: 1, templateId: 'ISS-UNI-002' }],
    }),
    repo: 'nobul-tech/viewsesh',
    execGh: () => {
      extGhCalls += 1;
      return { status: 0, stdout: '[]', stderr: '' };
    },
    io: captureIo().io,
  });
  assert.equal(extSkip.exitCode, 0);
  assert.equal(extSkip.action, 'skipped');
  assert.equal(extGhCalls, 0);

  // Internal fail with no existing comment POSTs a new <!-- viewsesh-issue-lint --> comment.
  const calls1: Array<{ args: readonly string[]; input?: string }> = [];
  const createRes = mod.runCiComment({
    resultJsonRaw: JSON.stringify({
      schemaVersion: 1,
      issueNumber: 712,
      status: 'fail',
      authorClass: 'internal',
      findings: [
        { ruleId: 'ISS-DEP-001', severity: 'error', line: 5, templateId: 'ISS-DEP-001' },
        { ruleId: 'ISS-DUE-001', severity: 'error', line: 6, templateId: 'ISS-DUE-001' },
      ],
      truncatedFindingsCount: 2,
    }),
    repo: 'nobul-tech/viewsesh',
    execGh: (args, input) => {
      calls1.push({ args, input });
      if (calls1.length === 1) return { status: 0, stdout: JSON.stringify([{ id: 10, body: 'Unrelated comment' }]), stderr: '' };
      return { status: 0, stdout: '{}', stderr: '' };
    },
    io: captureIo().io,
  });
  assert.equal(createRes.exitCode, 0);
  assert.equal(createRes.action, 'created');
  assert.equal(calls1.length, 2);
  assert.ok(createRes.commentBody !== undefined);
  assert.match(createRes.commentBody, /<!-- viewsesh-issue-lint -->/);
  assert.match(createRes.commentBody, /status:\s*fail/i);
  assert.match(createRes.commentBody, /ISS-DEP-001/);
  assert.match(createRes.commentBody, /ISS-DUE-001/);
  assert.match(createRes.commentBody, /2/);
  // Verify zero unescaped @mention pings outside backticks.
  const withoutCode = createRes.commentBody.replace(/`[^`]*`/g, '');
  assert.doesNotMatch(withoutCode, /(?:^|[\s(])@[A-Za-z0-9][A-Za-z0-9-]*/);

  // Internal pass with existing <!-- viewsesh-issue-lint --> comment updates fail -> pass via PATCH.
  const calls2: Array<{ args: readonly string[]; input?: string }> = [];
  const updatePassRes = mod.runCiComment({
    resultJsonRaw: JSON.stringify({
      schemaVersion: 1,
      issueNumber: 712,
      status: 'pass',
      authorClass: 'internal',
      findings: [],
    }),
    repo: 'nobul-tech/viewsesh',
    execGh: (args, input) => {
      calls2.push({ args, input });
      if (calls2.length === 1) {
        return {
          status: 0,
          stdout: JSON.stringify([{ id: 42, user: { login: 'github-actions[bot]' }, body: '<!-- viewsesh-issue-lint -->\nstatus: fail\n' }]),
          stderr: '',
        };
      }
      return { status: 0, stdout: '{}', stderr: '' };
    },
    io: captureIo().io,
  });
  assert.equal(updatePassRes.exitCode, 0);
  assert.equal(updatePassRes.action, 'updated');
  assert.equal(calls2.length, 2);
  assert.ok(calls2[1].args.includes('PATCH') && calls2[1].args.some((a) => a.includes('/comments/42')));
  assert.match(updatePassRes.commentBody ?? '', /<!-- viewsesh-issue-lint -->/);
  assert.match(updatePassRes.commentBody ?? '', /status:\s*pass/i);

  // Internal pass with NO existing comment performs noop (no POST/PATCH).
  const calls3: Array<{ args: readonly string[] }> = [];
  const noopRes = mod.runCiComment({
    resultJsonRaw: JSON.stringify({
      schemaVersion: 1,
      issueNumber: 713,
      status: 'pass',
      authorClass: 'internal',
      findings: [],
    }),
    repo: 'nobul-tech/viewsesh',
    execGh: (args) => {
      calls3.push({ args });
      return { status: 0, stdout: '[]', stderr: '' };
    },
    io: captureIo().io,
  });
  assert.equal(noopRes.exitCode, 0);
  assert.equal(noopRes.action, 'noop');
  assert.equal(calls3.length, 1);

  // CLI --help exits 0 and invalid flag exits 2.
  const helpSub = spawnSync(process.execPath, [MOD_PATH, '--help'], { cwd: REPO_ROOT, encoding: 'utf8' });
  assert.equal(helpSub.status, 0);
  const badSub = spawnSync(process.execPath, [MOD_PATH, '--unknown'], { cwd: REPO_ROOT, encoding: 'utf8' });
  assert.equal(badSub.status, 2);
});

test('REQ-ISS-012: ci:issue-comment uses --slurp multi-page parsing, ignores spoofed non-bot marker comments, supports GH_REPO fallback, and runs default gh wiring cross-platform', async (t) => {
  const mod = await loadIssueCi();

  // Unit check: runCiComment passes --slurp, ignores non-bot spoofed marker comments, and matches trusted bots.
  const unitCalls: Array<{ args: readonly string[]; input?: string }> = [];
  const spoofUnit = mod.runCiComment({
    resultJsonRaw: JSON.stringify({
      schemaVersion: 1,
      issueNumber: 719,
      status: 'fail',
      authorClass: 'internal',
      findings: [{ ruleId: 'ISS-DEP-001', severity: 'error', line: 3, templateId: 'ISS-DEP-001' }],
    }),
    repo: 'nobul-tech/viewsesh',
    execGh: (args, input) => {
      unitCalls.push({ args, input });
      if (unitCalls.length === 1) {
        // P11-scrubbed multi-page shape recorded from `gh 2.108.0`:
        // `gh api --paginate --slurp "repos/nobul-tech/viewsesh/issues/425/comments?per_page=1"` -> `[[{id,body,user:{login},updated_at}], ...]`
        return {
          status: 0,
          stdout: JSON.stringify([
            [
              {
                id: 801,
                body: '<!-- viewsesh-issue-lint -->\nstatus: fail\n',
                user: { login: 'external-spoof' },
                updated_at: '2026-12-28T00:00:00Z',
              },
            ],
            [
              {
                id: 802,
                body: 'Regular discussion comment.',
                user: { login: 'community-user' },
                updated_at: '2026-12-28T01:00:00Z',
              },
            ],
          ]),
          stderr: '',
        };
      }
      return { status: 0, stdout: '{}', stderr: '' };
    },
    io: captureIo().io,
  });
  assert.equal(spoofUnit.exitCode, 0);
  assert.equal(spoofUnit.action, 'created', 'spoofed non-bot marker comment must be ignored so Job 2 POSTs a new comment');
  assert.deepEqual(unitCalls[0]?.args, ['api', '--paginate', '--slurp', 'repos/nobul-tech/viewsesh/issues/719/comments']);
  assert.deepEqual(unitCalls[1]?.args, ['api', '-X', 'POST', 'repos/nobul-tech/viewsesh/issues/719/comments', '--input', '-']);

  // Real subprocess default spawnSync('gh', ...) wiring via cross-platform POSIX `gh` + Windows `gh.cmd` shim.
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-issue-ci-gh-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5 }));
  const stubDir = path.join(tmp, 'bin');
  fs.mkdirSync(stubDir, { recursive: true });
  const stubJs = path.join(stubDir, 'fake-gh.mjs');
  const logFile = path.join(tmp, 'gh-calls.jsonl');
  const replyFile = path.join(tmp, 'comments-reply.json');

  fs.writeFileSync(
    stubJs,
    [
      "import fs from 'node:fs';",
      'const args = process.argv.slice(2);',
      'const stdinText = args.includes("--input") ? fs.readFileSync(0, "utf8") : "";',
      'fs.appendFileSync(process.env.FAKE_GH_LOG, JSON.stringify({ args, stdinText }) + "\\n", "utf8");',
      'if (args[0] === "api" && args.includes("--paginate")) {',
      '  process.stdout.write(fs.readFileSync(process.env.FAKE_GH_REPLY, "utf8"));',
      '} else {',
      '  process.stdout.write("{}");',
      '}',
    ].join('\n'),
    'utf8',
  );
  fs.writeFileSync(path.join(stubDir, 'gh'), `#!/bin/sh\nexec "${process.execPath}" "${stubJs}" "$@"\n`, { mode: 0o755 });
  fs.writeFileSync(path.join(stubDir, 'gh.cmd'), `@echo off\r\n"${process.execPath}" "${stubJs}" %*\r\n`, 'utf8');

  const pathEnv = `${stubDir}${path.delimiter}${process.env.PATH ?? ''}`;
  const buildEnv = (extra: Record<string, string | undefined>): NodeJS.ProcessEnv => {
    const out: NodeJS.ProcessEnv = {};
    for (const [k, v] of Object.entries(process.env)) {
      if (v === undefined || /^GIT_/i.test(k) || k === 'GITHUB_REPOSITORY' || k === 'GH_REPO' || k === 'RESULT_JSON') continue;
      if (process.platform === 'win32' && k.toLowerCase() === 'path') continue;
      out[k] = v;
    }
    out.PATH = pathEnv;
    if (process.platform === 'win32') out.Path = pathEnv;
    for (const [k, v] of Object.entries(extra)) {
      if (v !== undefined) out[k] = v;
    }
    return out;
  };

  // Case A: GH_REPO fallback (GITHUB_REPOSITORY unset) + multi-page --slurp with spoofed non-bot comment -> POST.
  // Shape recorded from `gh 2.108.0`: `gh api --paginate --slurp "repos/nobul-tech/viewsesh/issues/425/comments?per_page=1"`
  fs.writeFileSync(
    replyFile,
    JSON.stringify([
      [
        {
          id: 901,
          body: '<!-- viewsesh-issue-lint -->\nstatus: fail\n',
          user: { login: 'external-attacker' },
          updated_at: '2026-12-28T00:00:00Z',
        },
      ],
      [
        {
          id: 902,
          body: 'Unrelated follow-up.',
          user: { login: 'another-user' },
          updated_at: '2026-12-28T01:00:00Z',
        },
      ],
    ]),
    'utf8',
  );
  const subA = spawnSync(process.execPath, [MOD_PATH, '--comment'], {
    cwd: REPO_ROOT,
    env: buildEnv({
      GH_REPO: 'nobul-tech/viewsesh',
      FAKE_GH_LOG: logFile,
      FAKE_GH_REPLY: replyFile,
      RESULT_JSON: JSON.stringify({
        schemaVersion: 1,
        issueNumber: 720,
        status: 'fail',
        authorClass: 'internal',
        findings: [{ ruleId: 'ISS-DUE-001', severity: 'error', line: 4, templateId: 'ISS-DUE-001' }],
      }),
    }),
    encoding: 'utf8',
  });
  assert.equal(subA.status, 0, `expected exit 0 with GH_REPO fallback and fake gh; stderr=${subA.stderr}`);
  const callsA = fs
    .readFileSync(logFile, 'utf8')
    .trim()
    .split('\n')
    .map((l) => JSON.parse(l) as { args: string[]; stdinText: string });
  assert.equal(callsA.length, 2, `expected GET + POST calls; got ${JSON.stringify(callsA)}`);
  assert.deepEqual(callsA[0].args, ['api', '--paginate', '--slurp', 'repos/nobul-tech/viewsesh/issues/720/comments']);
  assert.deepEqual(callsA[1].args, ['api', '-X', 'POST', 'repos/nobul-tech/viewsesh/issues/720/comments', '--input', '-']);
  const postPayload = JSON.parse(callsA[1].stdinText) as { body: string };
  assert.match(postPayload.body, /<!-- viewsesh-issue-lint -->/);
  assert.match(postPayload.body, /status:\s*fail/i);

  // Case B: Trusted bot on page 2 after spoofed non-bot on page 1 -> PATCH trusted bot comment #950 to pass.
  fs.writeFileSync(logFile, '', 'utf8');
  fs.writeFileSync(
    replyFile,
    JSON.stringify([
      [
        {
          id: 901,
          body: '<!-- viewsesh-issue-lint -->\nstatus: fail\n',
          user: { login: 'external-attacker' },
          updated_at: '2026-12-28T00:00:00Z',
        },
      ],
      [
        {
          id: 950,
          body: '<!-- viewsesh-issue-lint -->\nstatus: fail\n',
          user: { login: 'viewsesh-bot[bot]' },
          updated_at: '2026-12-28T02:00:00Z',
        },
      ],
    ]),
    'utf8',
  );
  const subB = spawnSync(process.execPath, [MOD_PATH, '--comment'], {
    cwd: REPO_ROOT,
    env: buildEnv({
      GITHUB_REPOSITORY: 'nobul-tech/viewsesh',
      FAKE_GH_LOG: logFile,
      FAKE_GH_REPLY: replyFile,
      RESULT_JSON: JSON.stringify({
        schemaVersion: 1,
        issueNumber: 720,
        status: 'pass',
        authorClass: 'internal',
        findings: [],
      }),
    }),
    encoding: 'utf8',
  });
  assert.equal(subB.status, 0, `expected exit 0 on trusted-bot PATCH; stderr=${subB.stderr}`);
  const callsB = fs
    .readFileSync(logFile, 'utf8')
    .trim()
    .split('\n')
    .map((l) => JSON.parse(l) as { args: string[]; stdinText: string });
  assert.equal(callsB.length, 2);
  assert.deepEqual(callsB[0].args, ['api', '--paginate', '--slurp', 'repos/nobul-tech/viewsesh/issues/720/comments']);
  assert.deepEqual(callsB[1].args, ['api', '-X', 'PATCH', 'repos/nobul-tech/viewsesh/issues/comments/950', '--input', '-']);
  const patchPayload = JSON.parse(callsB[1].stdinText) as { body: string };
  assert.match(patchPayload.body, /<!-- viewsesh-issue-lint -->/);
  assert.match(patchPayload.body, /status:\s*pass/i);
});

test('REQ-ISS-012: ci:issue-comment exits 3 with sanitized stderr and zero writes on non-array comments API payloads or non-array slurped pages', async () => {
  const mod = await loadIssueCi();

  const validFailResult = JSON.stringify({
    schemaVersion: 1,
    issueNumber: 730,
    status: 'fail',
    authorClass: 'internal',
    findings: [{ ruleId: 'ISS-DEP-001', severity: 'error', line: 3, templateId: 'ISS-DEP-001' }],
  });

  const plantedToken = ['gh' + 'p_', '00112233445566778899aabbcc'].join('');
  const nonArrayCases: Array<[string, string]> = [
    ['top-level JSON object', JSON.stringify({ message: `not array ${plantedToken}`, documentation_url: 'https://docs.github.com' })],
    ['top-level JSON string', JSON.stringify(`unexpected string payload ${plantedToken}`)],
    [
      'slurped response with non-array object page',
      JSON.stringify([[{ id: 10, user: { login: 'nobul-jose' }, body: 'ok' }], { message: `rate limit ${plantedToken}` }]),
    ],
    ['slurped response with non-array primitive page', JSON.stringify([[{ id: 10, user: { login: 'nobul-jose' }, body: 'ok' }], `bad-page-${plantedToken}`])],
  ];

  for (const [label, payload] of nonArrayCases) {
    let calls = 0;
    const io = captureIo();
    const res = mod.runCiComment({
      resultJsonRaw: validFailResult,
      repo: 'nobul-tech/viewsesh',
      execGh: () => {
        calls += 1;
        return { status: 0, stdout: payload, stderr: '' };
      },
      io: io.io,
    });
    assert.equal(res.exitCode, 3, `${label}: expected exit 3 to prevent duplicate comment creation; got ${JSON.stringify(res)}`);
    assert.equal(res.action, 'error', `${label}: expected action=error`);
    assert.equal(calls, 1, `${label}: must abort after GET with zero POST/PATCH calls`);
    assert.match(io.err(), /workflow maintainer/i, `${label}: stderr must name workflow maintainer`);
    assert.match(io.err(), /npm run check/, `${label}: stderr must include npm run check retest`);
    assert.match(io.err(), /REQ-HRN-071|array|page|comments/i, `${label}: stderr must describe non-array comments payload`);
    assert.equal(io.err().includes(plantedToken), false, `${label}: zero-echo violated on stderr`);
  }

  // Paired positive control: valid empty slurped pages proceed to POST cleanly with empty stderr.
  const okIo = captureIo();
  const okCalls: Array<readonly string[]> = [];
  const okRes = mod.runCiComment({
    resultJsonRaw: validFailResult,
    repo: 'nobul-tech/viewsesh',
    execGh: (args) => {
      okCalls.push(args);
      if (okCalls.length === 1) return { status: 0, stdout: JSON.stringify([[]]), stderr: '' };
      return { status: 0, stdout: '{}', stderr: '' };
    },
    io: okIo.io,
  });
  assert.equal(okRes.exitCode, 0);
  assert.equal(okRes.action, 'created');
  assert.equal(okCalls.length, 2);
  assert.equal(okIo.err(), '', 'valid empty slurped pages must emit zero stderr');
});

test('REQ-ISS-012: ci:issue-comment emits sanitized REQ-HRN-071 stderr notice when skipping malformed non-object comment entries', async () => {
  const mod = await loadIssueCi();

  const validPassResult = JSON.stringify({
    schemaVersion: 1,
    issueNumber: 731,
    status: 'pass',
    authorClass: 'internal',
    findings: [],
  });

  const plantedSecret = ['gh' + 'p_', 'abcdef0123456789abcdef0123'].join('');
  const malformedIo = captureIo();
  const calls: Array<readonly string[]> = [];
  const res = mod.runCiComment({
    resultJsonRaw: validPassResult,
    repo: 'nobul-tech/viewsesh',
    execGh: (args) => {
      calls.push(args);
      if (calls.length === 1) {
        return {
          status: 0,
          stdout: JSON.stringify([
            [null, `corrupt-${plantedSecret}`, 42, { id: 420, user: { login: 'github-actions[bot]' }, body: '<!-- viewsesh-issue-lint -->\nstatus: fail\n' }],
          ]),
          stderr: '',
        };
      }
      return { status: 0, stdout: '{}', stderr: '' };
    },
    io: malformedIo.io,
  });

  assert.equal(res.exitCode, 0, 'skipping malformed entries must still upsert trusted-bot comment cleanly');
  assert.equal(res.action, 'updated');
  assert.equal(calls.length, 2);
  assert.ok(calls[1].includes('PATCH') && calls[1].some((a) => a.includes('/comments/420')));
  assert.match(malformedIo.err(), /REQ-HRN-071/, `expected REQ-HRN-071 stderr notice; got "${malformedIo.err()}"`);
  assert.match(malformedIo.err(), /\b3\b/, `expected skipped count 3 in stderr; got "${malformedIo.err()}"`);
  assert.match(malformedIo.err(), /malformed|skipped/i);
  assert.match(malformedIo.err(), /workflow maintainer/i);
  assert.match(malformedIo.err(), /npm run check/);
  assert.equal(malformedIo.err().includes(plantedSecret), false, 'zero-echo: stderr must never leak raw skipped entry');

  // Paired positive control: clean slurped page emits zero stderr notices.
  const cleanIo = captureIo();
  const cleanRes = mod.runCiComment({
    resultJsonRaw: validPassResult,
    repo: 'nobul-tech/viewsesh',
    execGh: (args) => {
      if (args.includes('--paginate')) {
        return {
          status: 0,
          stdout: JSON.stringify([[{ id: 420, user: { login: 'github-actions[bot]' }, body: '<!-- viewsesh-issue-lint -->\nstatus: fail\n' }]]),
          stderr: '',
        };
      }
      return { status: 0, stdout: '{}', stderr: '' };
    },
    io: cleanIo.io,
  });
  assert.equal(cleanRes.exitCode, 0);
  assert.equal(cleanRes.action, 'updated');
  assert.equal(cleanIo.err(), '', 'clean slurped comments page must emit zero stderr notices');
});
