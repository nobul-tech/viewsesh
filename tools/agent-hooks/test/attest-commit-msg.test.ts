// Tests for RFC-0007 v1.10 REQ-HRN-109, which supersedes REQ-HRN-106 (#161, #431,
// D8efc-004, which supersedes D8326-018):
// - `npm run attest -- agy-trailers`
// - `npm run attest -- commit-msg <file>` (and `lefthook.yml` commit-msg job)
// - `REQ-HRN-109 environment:` real git commit with lefthook commit-msg hook in
//   a disposable repository and linked worktree under strict P14 isolation.
//
// All model IDs, session IDs, and personal email addresses are strictly synthetic.

import assert from 'node:assert/strict';
import { type SpawnSyncReturns, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { cleanGitEnv, prependEnvPath } from '../src/agy-hook.ts';
import { type AttestIo, type ProcResult, runAttest } from '../src/attest/cli.ts';
import { atomicWriteFile, runCommitMsg } from '../src/attest/commit-msg.ts';

const CLI = fileURLToPath(new URL('../src/attest/cli.ts', import.meta.url));
const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const AT = '@';
const AGENT_EMAIL = `info${AT}nobul.tech`;
const HUMAN_EMAIL = `pat.doe${AT}example.com`;
const ROOT_SESSION = '11111111-1111-4111-8111-111111111111';
const SUBAGENT_ID = '22222222-2222-4222-8222-222222222222';
const SUBAGENT_ID_2 = '33333333-3333-4333-8333-333333333333';
const CODEX_SESSION = '44444444-4444-4444-8444-444444444444';
const CLAUDE_SESSION = '55555555-5555-4555-8555-555555555555';

const AMBIENT_HARNESS_PREFIXES = ['ANTIGRAVITY_', 'CURSOR_', 'GROK_', 'VIEWSESH_AGENT_'];
const AMBIENT_HARNESS_KEYS = new Set(['CODEX_THREAD_ID', 'CLAUDECODE', 'OPENCODE_SESSION_ID', 'CI']);

function tempDir(t: TestContext, prefix: string): string {
  const dir = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
  t.after(() => {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  });
  return dir;
}

/** Strict P14 isolated env: temp HOME, GIT_CONFIG_NOSYSTEM=1, stripped GIT_* and ambient harness vars. */
function isolatedEnv(homeDir: string, extra: Record<string, string> = {}): NodeJS.ProcessEnv {
  const env = cleanGitEnv();
  for (const key of Object.keys(env)) {
    if (AMBIENT_HARNESS_KEYS.has(key) || AMBIENT_HARNESS_PREFIXES.some((p) => key.startsWith(p))) {
      delete env[key];
    }
  }
  env.HOME = homeDir;
  env.USERPROFILE = homeDir;
  env.GIT_CONFIG_NOSYSTEM = '1';
  Object.assign(env, extra);
  return env;
}

function runCli(args: string[], cwd: string, env: NodeJS.ProcessEnv): SpawnSyncReturns<string> {
  return spawnSync(process.execPath, [CLI, ...args], { cwd, env, encoding: 'utf8', timeout: 30_000 });
}

function gitRun(cwd: string, args: string[], env: NodeJS.ProcessEnv, input?: string): SpawnSyncReturns<string> {
  return spawnSync('git', args, { cwd, env, input, encoding: 'utf8', timeout: 30_000 });
}

function makeFakeGitIo(cwd: string, gitCommonDir: string, env: NodeJS.ProcessEnv, userEmail = AGENT_EMAIL): { io: AttestIo; out: string[]; err: string[] } {
  const out: string[] = [];
  const err: string[] = [];
  const io: AttestIo = {
    env,
    cwd,
    runGh: (): ProcResult => ({ status: 1, stdout: '', stderr: 'unexpected gh call' }),
    runGit: (args): ProcResult => {
      if (args[0] === 'rev-parse' && args.includes('--git-common-dir')) {
        return { status: 0, stdout: `${gitCommonDir}\n`, stderr: '' };
      }
      if (args[0] === 'config' && args.includes('user.email')) {
        return { status: 0, stdout: `${userEmail}\n`, stderr: '' };
      }
      return { status: 1, stdout: '', stderr: `unexpected git ${args.join(' ')}` };
    },
    readFile: (p) => fs.readFileSync(p, 'utf8'),
    writeFile: (p, data) => fs.writeFileSync(p, data),
    out: (line) => out.push(line),
    err: (line) => err.push(line),
  };
  return { io, out, err };
}

function writeSessionFile(gitCommonDir: string, id: string, data: Record<string, unknown>): string {
  const dir = path.join(gitCommonDir, 'agent-attestation');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${id}.json`);
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  return file;
}

// ---- agy-trailers unit tests (REQ-HRN-109) ----

test('REQ-HRN-109 agy-trailers formats the three RFC-0007 trailers for Antigravity session and subagent and exits 0', (t) => {
  const dir = tempDir(t, 'viewsesh-agy-trailers-');
  const gitCommonDir = path.join(dir, '.git');
  writeSessionFile(gitCommonDir, ROOT_SESSION, {
    conversationId: ROOT_SESSION,
    modelName: 'synthetic-model-medium',
  });
  writeSessionFile(gitCommonDir, SUBAGENT_ID, {
    conversationId: SUBAGENT_ID,
    rootConversationId: ROOT_SESSION,
    model: 'synthetic-model-high',
  });

  const sessionEnv = isolatedEnv(dir, {
    ANTIGRAVITY_AGENT: '1',
    ANTIGRAVITY_LS_VERSION: 'hub-2.42.0',
    ANTIGRAVITY_CONVERSATION_ID: ROOT_SESSION,
  });
  const s = makeFakeGitIo(dir, '.git', sessionEnv);
  assert.equal(runAttest(['agy-trailers'], s.io), 0, s.err.join('\n'));
  const sessionOut = s.out.join('\n');
  assert.match(sessionOut, /^Assisted-by: antigravity-app:synthetic-model-medium$/m);
  assert.match(sessionOut, new RegExp(`^Agent-Session: ${ROOT_SESSION}$`, 'm'));
  assert.match(
    sessionOut,
    /^Agent-Attestation: v=1; harness=antigravity-app\/2\.42\.0; model=synthetic-model-medium; effort=medium; env=local; os=[^;]+; role=session$/m,
  );

  const subEnv = isolatedEnv(dir, {
    ANTIGRAVITY_AGENT: '1',
    ANTIGRAVITY_LS_VERSION: 'cli-1.9.0',
    ANTIGRAVITY_CONVERSATION_ID: SUBAGENT_ID,
    ANTIGRAVITY_SOURCE_METADATA: JSON.stringify({ conversationId: SUBAGENT_ID, rootConversationId: ROOT_SESSION }),
  });
  const sub = makeFakeGitIo(dir, gitCommonDir, subEnv);
  assert.equal(runAttest(['agy-trailers'], sub.io), 0, sub.err.join('\n'));
  const subOut = sub.out.join('\n');
  assert.match(subOut, /^Assisted-by: agy:synthetic-model-high$/m);
  assert.match(subOut, new RegExp(`^Agent-Session: ${ROOT_SESSION}$`, 'm'));
  assert.match(subOut, new RegExp(`role=subagent; agent=${SUBAGENT_ID}`));
});

test('REQ-HRN-109 agy-trailers exits 2 with sanitized recovery when ANTIGRAVITY_AGENT !== 1 or required fields are missing', (t) => {
  const dir = tempDir(t, 'viewsesh-agy-trailers-err-');
  const gitCommonDir = path.join(dir, '.git');
  fs.mkdirSync(gitCommonDir, { recursive: true });

  const notAgy = makeFakeGitIo(dir, gitCommonDir, isolatedEnv(dir));
  assert.equal(runAttest(['agy-trailers'], notAgy.io), 2);
  assert.match(notAgy.err.join('\n'), /ANTIGRAVITY_AGENT/);

  const missingModel = makeFakeGitIo(
    dir,
    gitCommonDir,
    isolatedEnv(dir, {
      ANTIGRAVITY_AGENT: '1',
      ANTIGRAVITY_LS_VERSION: 'hub-2.42.0',
      ANTIGRAVITY_CONVERSATION_ID: ROOT_SESSION,
    }),
  );
  assert.equal(runAttest(['agy-trailers'], missingModel.io), 2);
  const stderr = missingModel.err.join('\n');
  assert.match(stderr, /model/i);
  assert.match(stderr, /<git-common-dir>\/agent-attestation\//);
  assert.equal(stderr.includes(dir), false, `must not leak resolved absolute path: ${stderr}`);
});

// ---- commit-msg unit tests (REQ-HRN-109) ----

test('REQ-HRN-109 commit-msg appends trailers under Antigravity, Codex, and VIEWSESH_AGENT_* / Claude Code / Cursor CLI markers', (t) => {
  const dir = tempDir(t, 'viewsesh-commit-msg-harnesses-');
  const gitCommonDir = path.join(dir, '.git');
  writeSessionFile(gitCommonDir, ROOT_SESSION, { modelName: 'synthetic-model-medium' });

  // 1. Antigravity
  const agyFile = path.join(dir, 'agy-msg.txt');
  fs.writeFileSync(agyFile, 'feat: synthetic agy commit\n', 'utf8');
  const agy = makeFakeGitIo(
    dir,
    gitCommonDir,
    isolatedEnv(dir, {
      ANTIGRAVITY_AGENT: '1',
      ANTIGRAVITY_LS_VERSION: 'hub-2.42.0',
      ANTIGRAVITY_CONVERSATION_ID: ROOT_SESSION,
    }),
  );
  assert.equal(runAttest(['commit-msg', agyFile], agy.io), 0, agy.err.join('\n'));
  const agyText = fs.readFileSync(agyFile, 'utf8');
  assert.match(agyText, /Assisted-by: antigravity-app:synthetic-model-medium/);
  assert.match(agyText, new RegExp(`Agent-Session: ${ROOT_SESSION}`));
  assert.match(agyText, /Agent-Attestation: v=1; harness=antigravity-app\/2\.42\.0; model=synthetic-model-medium/);

  // 2. Codex
  const codexFile = path.join(dir, 'codex-msg.txt');
  fs.writeFileSync(codexFile, 'feat: synthetic codex commit\n', 'utf8');
  const codex = makeFakeGitIo(
    dir,
    gitCommonDir,
    isolatedEnv(dir, {
      CODEX_THREAD_ID: CODEX_SESSION,
      VIEWSESH_AGENT_HARNESS: 'codex/0.119.0',
      VIEWSESH_AGENT_MODEL: 'synthetic-codex-model',
    }),
  );
  assert.equal(runAttest(['commit-msg', codexFile], codex.io), 0, codex.err.join('\n'));
  const codexText = fs.readFileSync(codexFile, 'utf8');
  assert.match(codexText, /Assisted-by: codex:synthetic-codex-model/);
  assert.match(codexText, new RegExp(`Agent-Session: ${CODEX_SESSION}`));
  assert.match(codexText, /Agent-Attestation: v=1; harness=codex\/0\.119\.0; model=synthetic-codex-model/);

  // 3. Claude Code / Cursor CLI / VIEWSESH_AGENT_* (v=1 and os non-self; env/role defaults; whitespace trimmed)
  const ccFile = path.join(dir, 'cc-msg.txt');
  fs.writeFileSync(ccFile, 'feat: synthetic claude commit\n', 'utf8');
  const cc = makeFakeGitIo(
    dir,
    gitCommonDir,
    isolatedEnv(dir, {
      CLAUDECODE: '1',
      VIEWSESH_AGENT_HARNESS: '  claude-code/2.1.339  ',
      VIEWSESH_AGENT_MODEL: ' synthetic-model-high ',
      VIEWSESH_AGENT_SESSION: ` ${CLAUDE_SESSION} `,
      VIEWSESH_AGENT_EFFORT: '   ',
    }),
  );
  assert.equal(runAttest(['commit-msg', ccFile], cc.io), 0, cc.err.join('\n'));
  const ccText = fs.readFileSync(ccFile, 'utf8');
  assert.match(ccText, /Assisted-by: claude-code:synthetic-model-high/);
  assert.match(ccText, new RegExp(`Agent-Session: ${CLAUDE_SESSION}`));
  assert.match(
    ccText,
    /Agent-Attestation: v=1; harness=claude-code\/2\.1\.339; model=synthetic-model-high; env=local; os=[^;]+; role=session; self=harness,model,session$/m,
  );
  assert.doesNotMatch(ccText, /self=[^;\n]*\b(v|os)\b/);
});

test('REQ-HRN-109 commit-msg emits harness-accurate missing-field recovery without modifying the file', (t) => {
  const dir = tempDir(t, 'viewsesh-commit-msg-missing-');
  const gitCommonDir = path.join(dir, '.git');
  fs.mkdirSync(gitCommonDir, { recursive: true });
  const original = 'feat: missing fields\n';

  // Antigravity missing model: mentions SessionStart and literal <git-common-dir>/agent-attestation/<id>.json
  const agyFile = path.join(dir, 'agy.txt');
  fs.writeFileSync(agyFile, original, 'utf8');
  const agy = makeFakeGitIo(
    dir,
    gitCommonDir,
    isolatedEnv(dir, {
      ANTIGRAVITY_AGENT: '1',
      ANTIGRAVITY_LS_VERSION: 'hub-2.42.0',
      ANTIGRAVITY_CONVERSATION_ID: ROOT_SESSION,
    }),
  );
  assert.equal(runAttest(['commit-msg', agyFile], agy.io), 1);
  assert.equal(fs.readFileSync(agyFile, 'utf8'), original, 'file stays untouched on missing fields');
  const agyErr = `${agy.out.join('\n')}\n${agy.err.join('\n')}`;
  assert.match(agyErr, /model/i);
  assert.match(agyErr, /SessionStart|<git-common-dir>\/agent-attestation\//);
  assert.equal(agyErr.includes(dir), false, `must not leak absolute path: ${agyErr}`);

  // Codex missing model: mentions codex-trailers, NOT Antigravity SessionStart file
  const codexFile = path.join(dir, 'codex.txt');
  fs.writeFileSync(codexFile, original, 'utf8');
  const codex = makeFakeGitIo(dir, gitCommonDir, isolatedEnv(dir, { CODEX_THREAD_ID: CODEX_SESSION }));
  assert.equal(runAttest(['commit-msg', codexFile], codex.io), 1);
  assert.equal(fs.readFileSync(codexFile, 'utf8'), original);
  const codexErr = `${codex.out.join('\n')}\n${codex.err.join('\n')}`;
  assert.match(codexErr, /codex-trailers|VIEWSESH_AGENT_/);
  assert.doesNotMatch(codexErr, /SessionStart/);

  // Cursor CLI missing fields: mentions VIEWSESH_AGENT_, NOT Antigravity SessionStart file
  const cursorFile = path.join(dir, 'cursor.txt');
  fs.writeFileSync(cursorFile, original, 'utf8');
  const cursor = makeFakeGitIo(dir, gitCommonDir, isolatedEnv(dir, { CURSOR_CLI: '1' }));
  assert.equal(runAttest(['commit-msg', cursorFile], cursor.io), 1);
  assert.equal(fs.readFileSync(cursorFile, 'utf8'), original);
  const cursorErr = `${cursor.out.join('\n')}\n${cursor.err.join('\n')}`;
  assert.match(cursorErr, /VIEWSESH_AGENT_/);
  assert.doesNotMatch(cursorErr, /SessionStart/);
});

test('REQ-HRN-109 commit-msg preserves existing trailer block, inserts before Git scissors, handles CRLF and empty/comment-only messages', (t) => {
  const dir = tempDir(t, 'viewsesh-commit-msg-layout-');
  const gitCommonDir = path.join(dir, '.git');
  fs.mkdirSync(gitCommonDir, { recursive: true });
  const env = isolatedEnv(dir, {
    CLAUDECODE: '1',
    VIEWSESH_AGENT_HARNESS: 'claude-code/2.1.339',
    VIEWSESH_AGENT_MODEL: 'synthetic-model-medium',
    VIEWSESH_AGENT_SESSION: CLAUDE_SESSION,
  });

  // Existing trailing trailer block (Co-Authored-By:) stays contiguous (no blank line inserted between trailers)
  const existingTrailerFile = path.join(dir, 'trailer.txt');
  fs.writeFileSync(existingTrailerFile, `feat: keep trailer block\n\nCo-Authored-By: Synthetic <noreply${AT}example.com>\n`, 'utf8');
  const r1 = makeFakeGitIo(dir, gitCommonDir, env);
  assert.equal(runAttest(['commit-msg', existingTrailerFile], r1.io), 0, r1.err.join('\n'));
  const t1 = fs.readFileSync(existingTrailerFile, 'utf8');
  assert.match(t1, new RegExp(`Co-Authored-By: Synthetic <noreply${AT}example\\.com>\\nAssisted-by: claude-code:synthetic-model-medium`));

  // Inserts before Git scissors line (# ------------------------ >8 ------------------------)
  const scissorsFile = path.join(dir, 'scissors.txt');
  const scissors = '# ------------------------ >8 ------------------------\n# Do not modify or remove the line above.\ndiff --git a/x b/x\n';
  fs.writeFileSync(scissorsFile, `feat: before scissors\n\nBody text.\n${scissors}`, 'utf8');
  const r2 = makeFakeGitIo(dir, gitCommonDir, env);
  assert.equal(runAttest(['commit-msg', scissorsFile], r2.io), 0, r2.err.join('\n'));
  const t2 = fs.readFileSync(scissorsFile, 'utf8');
  const attestIdx = t2.indexOf('Agent-Attestation:');
  const scissorsIdx = t2.indexOf('# ------------------------ >8 ------------------------');
  assert.ok(attestIdx > 0 && scissorsIdx > attestIdx, `trailers must appear before scissors:\n${t2}`);

  // CRLF-safe parsing and writing
  const crlfFile = path.join(dir, 'crlf.txt');
  fs.writeFileSync(crlfFile, 'feat: crlf subject\r\n\r\nBody line.\r\n', 'utf8');
  const r3 = makeFakeGitIo(dir, gitCommonDir, env);
  assert.equal(runAttest(['commit-msg', crlfFile], r3.io), 0, r3.err.join('\n'));
  const t3 = fs.readFileSync(crlfFile, 'utf8');
  assert.match(t3, /Agent-Attestation:[^\r\n]+\r\n/);

  // Empty and comment-only messages exit 0 untouched
  for (const [name, content] of [
    ['empty.txt', ''],
    ['comments.txt', '# Please enter the commit message.\n# Lines starting with # are ignored.\n'],
  ]) {
    const f = path.join(dir, name);
    fs.writeFileSync(f, content, 'utf8');
    const r = makeFakeGitIo(dir, gitCommonDir, env);
    assert.equal(runAttest(['commit-msg', f], r.io), 0, r.err.join('\n'));
    assert.equal(fs.readFileSync(f, 'utf8'), content);
  }
});

test('REQ-HRN-109 commit-msg is idempotent on valid --amend and exits 1 untouched on malformed or invalid pre-existing Agent-Attestation', (t) => {
  const dir = tempDir(t, 'viewsesh-commit-msg-amend-');
  const gitCommonDir = path.join(dir, '.git');
  fs.mkdirSync(gitCommonDir, { recursive: true });
  const env = isolatedEnv(dir, {
    CLAUDECODE: '1',
    VIEWSESH_AGENT_HARNESS: 'claude-code/2.1.339',
    VIEWSESH_AGENT_MODEL: 'synthetic-model-medium',
    VIEWSESH_AGENT_SESSION: CLAUDE_SESSION,
  });

  const validMsg = [
    'feat: already attested',
    '',
    'Assisted-by: claude-code:synthetic-model-medium',
    `Agent-Session: ${CLAUDE_SESSION}`,
    'Agent-Attestation: v=1; harness=claude-code/2.1.339; model=synthetic-model-medium; env=local; os=darwin-arm64; role=session',
    '',
  ].join('\n');
  const validFile = path.join(dir, 'valid-amend.txt');
  fs.writeFileSync(validFile, validMsg, 'utf8');
  const ok = makeFakeGitIo(dir, gitCommonDir, env);
  assert.equal(runAttest(['commit-msg', validFile], ok.io), 0, ok.err.join('\n'));
  assert.equal(fs.readFileSync(validFile, 'utf8'), validMsg);

  const badCases = [
    [
      'non-canonical-harness.txt',
      `feat: bad harness\n\nAgent-Session: ${CLAUDE_SESSION}\nAgent-Attestation: v=1; harness=antigravity/2.0; model=synthetic-model-medium; env=local; os=darwin-arm64; role=session\n`,
    ],
    [
      'dco-conflict.txt',
      `feat: dco conflict\n\nSigned-off-by: Pat Doe <${HUMAN_EMAIL}>\nAgent-Session: ${CLAUDE_SESSION}\nAgent-Attestation: v=1; harness=claude-code/2.1.339; model=synthetic-model-medium; env=local; os=darwin-arm64; role=session\n`,
    ],
    [
      'subagent-collision.txt',
      `feat: collision\n\nAgent-Session: ${CLAUDE_SESSION}\nAgent-Attestation: v=1; harness=claude-code/2.1.339; model=synthetic-model-medium; env=local; os=darwin-arm64; role=subagent; agent=${CLAUDE_SESSION}\n`,
    ],
  ];
  for (const [name, content] of badCases) {
    const f = path.join(dir, name);
    fs.writeFileSync(f, content, 'utf8');
    const r = makeFakeGitIo(dir, gitCommonDir, env);
    assert.equal(runAttest(['commit-msg', f], r.io), 1, name);
    assert.equal(fs.readFileSync(f, 'utf8'), content, `${name}: file must remain untouched`);
  }
});

test('REQ-HRN-109 commit-msg rejects control, newline, semicolon, and bidi/invisible chars in VIEWSESH_AGENT_* values', (t) => {
  const dir = tempDir(t, 'viewsesh-commit-msg-chars-');
  const gitCommonDir = path.join(dir, '.git');
  fs.mkdirSync(gitCommonDir, { recursive: true });
  const badValues = [
    'synthetic-model\nInjected: true',
    'synthetic-model\rbad',
    'synthetic-model; role=session',
    'synthetic-model\u0007bell',
    'synthetic-model\u202ebidi',
    'synthetic-model\u200bzwsp',
  ];
  for (const [idx, model] of badValues.entries()) {
    const f = path.join(dir, `bad-${idx}.txt`);
    const orig = 'feat: reject unsafe chars\n';
    fs.writeFileSync(f, orig, 'utf8');
    const r = makeFakeGitIo(
      dir,
      gitCommonDir,
      isolatedEnv(dir, {
        CLAUDECODE: '1',
        VIEWSESH_AGENT_HARNESS: 'claude-code/2.1.339',
        VIEWSESH_AGENT_MODEL: model,
        VIEWSESH_AGENT_SESSION: CLAUDE_SESSION,
      }),
    );
    assert.equal(runAttest(['commit-msg', f], r.io), 1, `bad model ${idx}`);
    assert.equal(fs.readFileSync(f, 'utf8'), orig);
    const diag = `${r.out.join('\n')}\n${r.err.join('\n')}`;
    assert.equal(diag.includes('\u202e') || diag.includes('\u200b') || diag.includes('\u0007'), false, 'diagnostics must strip/escape control and bidi chars');
  }
});

test('REQ-HRN-109 commit-msg leaves human commits untouched, rejects unattested info@nobul.tech commits, and honors exit codes 0/2/3', (t) => {
  const dir = tempDir(t, 'viewsesh-commit-msg-human-');
  const gitCommonDir = path.join(dir, '.git');
  fs.mkdirSync(gitCommonDir, { recursive: true });

  // Human commit without harness marker -> exit 0 untouched
  const humanFile = path.join(dir, 'human.txt');
  const humanMsg = `fix: human change\n\nSigned-off-by: Pat Doe <${HUMAN_EMAIL}>\n`;
  fs.writeFileSync(humanFile, humanMsg, 'utf8');
  const human = makeFakeGitIo(dir, gitCommonDir, isolatedEnv(dir), HUMAN_EMAIL);
  assert.equal(runAttest(['commit-msg', humanFile], human.io), 0, human.err.join('\n'));
  assert.equal(fs.readFileSync(humanFile, 'utf8'), humanMsg);

  // info@nobul.tech commit without harness marker and without Agent-Attestation -> exit 1 naming REQ-HRN-021
  const agentFile = path.join(dir, 'agent-bare.txt');
  const agentMsg = 'feat: unattested agent commit\n';
  fs.writeFileSync(agentFile, agentMsg, 'utf8');
  const agent = makeFakeGitIo(dir, gitCommonDir, isolatedEnv(dir), AGENT_EMAIL);
  assert.equal(runAttest(['commit-msg', agentFile], agent.io), 1);
  assert.equal(fs.readFileSync(agentFile, 'utf8'), agentMsg);
  assert.match(`${agent.out.join('\n')}\n${agent.err.join('\n')}`, /REQ-HRN-021/);

  // Exit codes: 0 (--help), 2 (usage / leading-dash file arg), 3 (unreadable file)
  const help = makeFakeGitIo(dir, gitCommonDir, isolatedEnv(dir));
  assert.equal(runAttest(['commit-msg', '--help'], help.io), 0);

  const missingArg = makeFakeGitIo(dir, gitCommonDir, isolatedEnv(dir));
  assert.equal(runAttest(['commit-msg'], missingArg.io), 2);

  const leadingDash = makeFakeGitIo(dir, gitCommonDir, isolatedEnv(dir));
  assert.equal(runAttest(['commit-msg', '-not-a-file'], leadingDash.io), 2);

  const missingFile = makeFakeGitIo(dir, gitCommonDir, isolatedEnv(dir));
  assert.equal(runAttest(['commit-msg', path.join(dir, 'does-not-exist.txt')], missingFile.io), 3);
});

// ---- Environment test (REQ-HRN-109 [environment]) ----

test('REQ-HRN-109 environment: real git commit with lefthook commit-msg in disposable repo', (t) => {
  // 1. Verify repository lefthook.yml defines the commit-msg job with quoted "{1}"
  const lefthookText = fs.readFileSync(path.join(ROOT, 'lefthook.yml'), 'utf8');
  assert.match(lefthookText, /^commit-msg:/m, 'lefthook.yml must define a commit-msg section');
  assert.match(lefthookText, /npm run attest -- commit-msg "\{1\}"/, 'lefthook.yml commit-msg job must quote "{1}"');

  // 2. Disposable repository with a space in its path and a linked worktree under strict P14 isolation
  const top = tempDir(t, 'viewsesh-req-hrn-106-env-');
  const homeDir = path.join(top, 'isolated-home');
  fs.mkdirSync(homeDir, { recursive: true });
  const repoDir = path.join(top, 'repo with spaces');
  const wtDir = path.join(top, 'linked worktree');
  fs.mkdirSync(repoDir, { recursive: true });

  const baseEnv = isolatedEnv(homeDir);
  assert.equal(gitRun(repoDir, ['init', '-q', '-b', 'main'], baseEnv).status, 0);
  assert.equal(gitRun(repoDir, ['config', 'user.name', 'Viewsesh Agent'], baseEnv).status, 0);
  assert.equal(gitRun(repoDir, ['config', 'user.email', AGENT_EMAIL], baseEnv).status, 0);

  // Wire commit-msg hook in the disposable repo to invoke the real attest CLI with quoted "$1"
  const hookPath = path.join(repoDir, '.git', 'hooks', 'commit-msg');
  const hookScript = `#!/bin/sh\nexec "${process.execPath}" "${CLI}" commit-msg "$1"\n`;
  fs.writeFileSync(hookPath, hookScript, { mode: 0o755 });

  const commonGitDir = path.join(repoDir, '.git');
  writeSessionFile(commonGitDir, ROOT_SESSION, { modelName: 'synthetic-model-medium' });
  writeSessionFile(commonGitDir, SUBAGENT_ID, { conversationId: SUBAGENT_ID, rootConversationId: ROOT_SESSION, modelName: 'synthetic-model-high' });
  writeSessionFile(commonGitDir, SUBAGENT_ID_2, { conversationId: SUBAGENT_ID_2, rootConversationId: ROOT_SESSION, modelName: 'synthetic-model-low' });

  // 2a. Antigravity top-level session commit in space-containing main repo
  fs.writeFileSync(path.join(repoDir, 'a.txt'), 'first\n', 'utf8');
  assert.equal(gitRun(repoDir, ['add', 'a.txt'], baseEnv).status, 0);
  const agyCommit = gitRun(
    repoDir,
    ['commit', '-m', 'feat: initial agy commit'],
    isolatedEnv(homeDir, {
      ANTIGRAVITY_AGENT: '1',
      ANTIGRAVITY_LS_VERSION: 'hub-2.42.0',
      ANTIGRAVITY_CONVERSATION_ID: ROOT_SESSION,
    }),
  );
  assert.equal(agyCommit.status, 0, `${agyCommit.stdout}\n${agyCommit.stderr}`);
  const msg1 = gitRun(repoDir, ['log', '-1', '--pretty=%B'], baseEnv).stdout;
  assert.match(msg1, /Assisted-by: antigravity-app:synthetic-model-medium/);
  assert.match(msg1, new RegExp(`Agent-Session: ${ROOT_SESSION}`));

  // 2b. Linked worktree with two distinct children of the same parent session
  assert.equal(gitRun(repoDir, ['worktree', 'add', '-q', '-b', 'feature/wt', wtDir], baseEnv).status, 0);
  for (const [file, childId, model] of [
    ['c1.txt', SUBAGENT_ID, 'synthetic-model-high'],
    ['c2.txt', SUBAGENT_ID_2, 'synthetic-model-low'],
  ] as const) {
    fs.writeFileSync(path.join(wtDir, file), `${childId}\n`, 'utf8');
    assert.equal(gitRun(wtDir, ['add', file], baseEnv).status, 0);
    const r = gitRun(
      wtDir,
      ['commit', '-m', `feat: child ${childId}`],
      isolatedEnv(homeDir, {
        ANTIGRAVITY_AGENT: '1',
        ANTIGRAVITY_LS_VERSION: 'hub-2.42.0',
        ANTIGRAVITY_CONVERSATION_ID: childId,
        ANTIGRAVITY_SOURCE_METADATA: JSON.stringify({ conversationId: childId, rootConversationId: ROOT_SESSION }),
      }),
    );
    assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
    const body = gitRun(wtDir, ['log', '-1', '--pretty=%B'], baseEnv).stdout;
    assert.match(body, new RegExp(`Agent-Session: ${ROOT_SESSION}`));
    assert.match(body, new RegExp(`model=${model}`));
    assert.match(body, new RegExp(`role=subagent; agent=${childId}`));
  }

  // 2c. Human commit under personal address passes untouched
  fs.writeFileSync(path.join(repoDir, 'human.txt'), 'human\n', 'utf8');
  assert.equal(gitRun(repoDir, ['add', 'human.txt'], baseEnv).status, 0);
  const humanCommit = gitRun(repoDir, ['-c', `user.email=${HUMAN_EMAIL}`, '-c', 'user.name=Pat Doe', 'commit', '-s', '-m', 'fix: human commit'], baseEnv);
  assert.equal(humanCommit.status, 0, `${humanCommit.stdout}\n${humanCommit.stderr}`);
  const humanLog = gitRun(repoDir, ['log', '-1', '--pretty=%B'], baseEnv).stdout;
  assert.doesNotMatch(humanLog, /Agent-Attestation:/);

  // 2d. Unattested info@nobul.tech commit without harness marker is rejected
  fs.writeFileSync(path.join(repoDir, 'unattested.txt'), 'bad\n', 'utf8');
  assert.equal(gitRun(repoDir, ['add', 'unattested.txt'], baseEnv).status, 0);
  const unattested = gitRun(repoDir, ['commit', '-m', 'feat: unattested'], baseEnv);
  assert.notEqual(unattested.status, 0, 'unattested info@nobul.tech commit must fail');
  assert.match(`${unattested.stdout}\n${unattested.stderr}`, /REQ-HRN-021/);

  // 2e. Real CLI smoke check on agy-trailers inside the disposable worktree
  const agyCli = runCli(
    ['agy-trailers'],
    wtDir,
    isolatedEnv(homeDir, {
      ANTIGRAVITY_AGENT: '1',
      ANTIGRAVITY_LS_VERSION: 'hub-2.42.0',
      ANTIGRAVITY_CONVERSATION_ID: ROOT_SESSION,
    }),
  );
  assert.equal(agyCli.status, 0, `${agyCli.stdout}\n${agyCli.stderr}`);
  assert.match(agyCli.stdout, /Agent-Attestation: v=1; harness=antigravity-app\/2\.42\.0/);
});

test('REQ-HRN-109 REQ-HRN-071 agy-trailers and commit-msg enforce bounded lstat session-file read and emit sanitized warning on symlink, oversized, or malformed JSON', (t) => {
  const top = tempDir(t, 'viewsesh-agy-lstat-');
  const homeDir = path.join(top, 'isolated-home');
  fs.mkdirSync(homeDir, { recursive: true });
  const repoDir = path.join(top, 'repo');
  fs.mkdirSync(repoDir, { recursive: true });
  const baseEnv = isolatedEnv(homeDir);
  assert.equal(gitRun(repoDir, ['init', '-q', '-b', 'main'], baseEnv).status, 0);
  const attestDir = path.join(repoDir, '.git', 'agent-attestation');
  fs.mkdirSync(attestDir, { recursive: true });

  // 1. Symlink session file pointing outside agent-attestation/
  const outsideTarget = path.join(top, 'outside-secret.json');
  fs.writeFileSync(outsideTarget, JSON.stringify({ modelName: 'synthetic-symlink-target-model' }), 'utf8');
  const symId = '66666666-6666-4666-8666-666666666666';
  fs.symlinkSync(outsideTarget, path.join(attestDir, `${symId}.json`));
  const symEnv = isolatedEnv(homeDir, {
    ANTIGRAVITY_AGENT: '1',
    ANTIGRAVITY_LS_VERSION: 'hub-2.42.0',
    ANTIGRAVITY_CONVERSATION_ID: symId,
  });

  const symAgy = runCli(['agy-trailers'], repoDir, symEnv);
  assert.equal(symAgy.status, 2, `symlink session file must not be followed: ${symAgy.stdout}\n${symAgy.stderr}`);
  assert.equal(symAgy.stdout.includes('synthetic-symlink-target-model'), false, 'must not read model through symlink');
  assert.match(symAgy.stderr, new RegExp(`<git-common-dir>/agent-attestation/${symId}\\.json`));
  assert.match(symAgy.stderr, /symlink|non-regular/i);
  assert.match(symAgy.stderr, /replace|remove|start a fresh session|set VIEWSESH_AGENT_MODEL/i);
  assert.equal(symAgy.stderr.includes(top), false, `must not leak absolute path: ${symAgy.stderr}`);

  const symMsgFile = path.join(top, 'sym-msg.txt');
  fs.writeFileSync(symMsgFile, 'feat: symlink check\n', 'utf8');
  const symCommit = runCli(['commit-msg', symMsgFile], repoDir, symEnv);
  assert.equal(symCommit.status, 1, `commit-msg must not follow symlink session file: ${symCommit.stdout}\n${symCommit.stderr}`);
  assert.match(symCommit.stderr, new RegExp(`<git-common-dir>/agent-attestation/${symId}\\.json`));
  assert.match(symCommit.stderr, /symlink|non-regular/i);
  assert.equal(symCommit.stderr.includes(top), false, `must not leak absolute path: ${symCommit.stderr}`);

  // 2. Oversized (> 65,536 bytes) session file
  const bigId = '77777777-7777-4777-8777-777777777777';
  const bigPayload = JSON.stringify({ modelName: 'synthetic-oversized-model', pad: 'x'.repeat(66_000) });
  fs.writeFileSync(path.join(attestDir, `${bigId}.json`), bigPayload, 'utf8');
  const bigEnv = isolatedEnv(homeDir, {
    ANTIGRAVITY_AGENT: '1',
    ANTIGRAVITY_LS_VERSION: 'hub-2.42.0',
    ANTIGRAVITY_CONVERSATION_ID: bigId,
  });
  const bigAgy = runCli(['agy-trailers'], repoDir, bigEnv);
  assert.equal(bigAgy.status, 2, `oversized session file must be rejected: ${bigAgy.stdout}\n${bigAgy.stderr}`);
  assert.equal(bigAgy.stdout.includes('synthetic-oversized-model'), false, 'must not read oversized session file');
  assert.match(bigAgy.stderr, new RegExp(`<git-common-dir>/agent-attestation/${bigId}\\.json`));
  assert.match(bigAgy.stderr, /oversized|64 KiB|65,536/i);
  assert.match(bigAgy.stderr, /remove|start a fresh session|set VIEWSESH_AGENT_MODEL/i);
  assert.equal(bigAgy.stderr.includes(top), false, `must not leak absolute path: ${bigAgy.stderr}`);

  // 3. Malformed JSON session file (with fallback VIEWSESH_AGENT_MODEL set -> still emits sanitized warning on stderr)
  const badJsonId = '88888888-8888-4888-8888-888888888888';
  fs.writeFileSync(path.join(attestDir, `${badJsonId}.json`), '{not valid json', 'utf8');
  const badJsonEnv = isolatedEnv(homeDir, {
    ANTIGRAVITY_AGENT: '1',
    ANTIGRAVITY_LS_VERSION: 'hub-2.42.0',
    ANTIGRAVITY_CONVERSATION_ID: badJsonId,
    VIEWSESH_AGENT_MODEL: 'synthetic-fallback-model',
  });
  const badJsonAgy = runCli(['agy-trailers'], repoDir, badJsonEnv);
  assert.equal(badJsonAgy.status, 0, `${badJsonAgy.stdout}\n${badJsonAgy.stderr}`);
  assert.match(badJsonAgy.stderr, new RegExp(`<git-common-dir>/agent-attestation/${badJsonId}\\.json`));
  assert.match(badJsonAgy.stderr, /malformed|invalid json/i);
  assert.match(badJsonAgy.stderr, /remove|start a fresh session|repair/i);
  assert.equal(badJsonAgy.stderr.includes(top), false, `must not leak absolute path: ${badJsonAgy.stderr}`);

  const badJsonMsgFile = path.join(top, 'bad-json-msg.txt');
  fs.writeFileSync(badJsonMsgFile, 'feat: malformed session json\n', 'utf8');
  const badJsonCommit = runCli(['commit-msg', badJsonMsgFile], repoDir, badJsonEnv);
  assert.equal(badJsonCommit.status, 0, `${badJsonCommit.stdout}\n${badJsonCommit.stderr}`);
  assert.match(badJsonCommit.stderr, new RegExp(`<git-common-dir>/agent-attestation/${badJsonId}\\.json`));
  assert.match(badJsonCommit.stderr, /malformed|invalid json/i);
  assert.equal(badJsonCommit.stderr.includes(top), false, `must not leak absolute path: ${badJsonCommit.stderr}`);
});

test('REQ-HRN-020 REQ-HRN-109 commit-msg rejects appending Agent-Attestation when Signed-off-by is already present', (t) => {
  const dir = tempDir(t, 'viewsesh-commit-msg-dco-');
  const gitCommonDir = path.join(dir, '.git');
  fs.mkdirSync(gitCommonDir, { recursive: true });
  const env = isolatedEnv(dir, {
    CLAUDECODE: '1',
    VIEWSESH_AGENT_HARNESS: 'claude-code/2.1.339',
    VIEWSESH_AGENT_MODEL: 'synthetic-model-medium',
    VIEWSESH_AGENT_SESSION: CLAUDE_SESSION,
  });

  const msgFile = path.join(dir, 'signed.txt');
  const original = `feat: agent commit with dco\n\nSigned-off-by: Pat Doe <${HUMAN_EMAIL}>\n`;
  fs.writeFileSync(msgFile, original, 'utf8');
  const r = makeFakeGitIo(dir, gitCommonDir, env);
  assert.equal(runAttest(['commit-msg', msgFile], r.io), 1, 'must reject appending Agent-Attestation when Signed-off-by is present');
  assert.equal(fs.readFileSync(msgFile, 'utf8'), original, 'file must remain untouched on REQ-HRN-020 rejection');
  const diag = `${r.out.join('\n')}\n${r.err.join('\n')}`;
  assert.match(diag, /REQ-HRN-020/);
  assert.match(diag, /Signed-off-by/);
});

// ---- REQ-HRN-109 (RFC-0007 v1.10, #161, #431, D8efc-004): OpenCode OPENCODE_SESSION_ID, 7-step pipeline, two-view hash handling, pre-trim raw env, multi-marker precedence, bounded <file> read, real pinned lefthook ----

const OPENCODE_ROOT = 'ses_synthetic_opencode_root_001';
const OPENCODE_CHILD = 'ses_synthetic_opencode_child_002';
const OPENCODE_OTHER = 'ses_synthetic_opencode_other_003';

const AMBIENT_LEFTHOOK_KEYS = new Set(['LEFTHOOK', 'LEFTHOOK_CONFIG', 'LEFTHOOK_EXCLUDE', 'LEFTHOOK_BIN']);

function lefthookIsolatedEnv(homeDir: string, extra: Record<string, string> = {}): NodeJS.ProcessEnv {
  const env = isolatedEnv(homeDir);
  const extraUpper = new Set(Object.keys(extra).map((k) => k.toUpperCase()));
  for (const key of Object.keys(env)) {
    const upper = key.toUpperCase();
    if (AMBIENT_LEFTHOOK_KEYS.has(upper) || extraUpper.has(upper)) {
      delete env[key];
    }
  }
  Object.assign(env, extra);
  return prependEnvPath(env, path.join(ROOT, 'node_modules', '.bin'));
}

test('REQ-HRN-109 commit-msg Branch 3 (OPENCODE_SESSION_ID) formats OpenCode session and subagent commits with observed vs self mapping and mismatch warnings', (t) => {
  const dir = tempDir(t, 'viewsesh-req-hrn-109-opencode-');
  const gitCommonDir = path.join(dir, '.git');
  fs.mkdirSync(gitCommonDir, { recursive: true });

  // 1. Top-level OpenCode session commit (observed Agent-Session outside self; harness & model under self; v=1 & os non-self)
  const sessionFile = path.join(dir, 'oc-session.txt');
  fs.writeFileSync(sessionFile, 'feat: opencode session commit\n', 'utf8');
  const sessionRun = makeFakeGitIo(
    dir,
    gitCommonDir,
    isolatedEnv(dir, {
      OPENCODE_SESSION_ID: OPENCODE_ROOT,
      VIEWSESH_AGENT_HARNESS: 'opencode/2.0.0',
      VIEWSESH_AGENT_MODEL: 'synthetic-opencode-model',
      VIEWSESH_AGENT_EFFORT: 'high',
      VIEWSESH_AGENT_MODE: 'plan',
    }),
  );
  assert.equal(runAttest(['commit-msg', sessionFile], sessionRun.io), 0, sessionRun.err.join('\n'));
  assert.deepEqual(sessionRun.out, [], 'normal commit-msg hook run must write zero stdout');
  assert.deepEqual(sessionRun.err, [], 'clean OpenCode commit emits zero stderr warnings');
  const sessionText = fs.readFileSync(sessionFile, 'utf8');
  assert.match(sessionText, /^Assisted-by: opencode:synthetic-opencode-model$/m);
  assert.match(sessionText, new RegExp(`^Agent-Session: ${OPENCODE_ROOT}$`, 'm'));
  assert.match(
    sessionText,
    /^Agent-Attestation: v=1; harness=opencode\/2\.0\.0; model=synthetic-opencode-model; effort=high; mode=plan; env=local; os=[^;]+; role=session; self=harness,model,effort,mode$/m,
  );

  // 2. Bare `opencode` harness + CI=true -> env=ci outside self; same-ID different-case VIEWSESH_AGENT_SESSION emits no warning
  const bareFile = path.join(dir, 'oc-bare.txt');
  fs.writeFileSync(bareFile, 'feat: opencode bare harness in ci\n', 'utf8');
  const bareRun = makeFakeGitIo(
    dir,
    gitCommonDir,
    isolatedEnv(dir, {
      OPENCODE_SESSION_ID: OPENCODE_ROOT,
      VIEWSESH_AGENT_HARNESS: 'opencode',
      VIEWSESH_AGENT_MODEL: 'synthetic-opencode-model',
      VIEWSESH_AGENT_SESSION: OPENCODE_ROOT.toUpperCase(),
      CI: 'true',
    }),
  );
  assert.equal(runAttest(['commit-msg', bareFile], bareRun.io), 0, bareRun.err.join('\n'));
  assert.deepEqual(bareRun.err, [], 'case-insensitively equal VIEWSESH_AGENT_SESSION must not emit mismatch warning');
  const bareText = fs.readFileSync(bareFile, 'utf8');
  assert.match(bareText, /harness=opencode; model=synthetic-opencode-model; env=ci; os=[^;]+; role=session; self=harness,model$/m);

  // 3. role=session with differing VIEWSESH_AGENT_SESSION -> observed OPENCODE_SESSION_ID wins outside self + REQ-HRN-071 stderr warning with zero raw values
  const mismatchFile = path.join(dir, 'oc-mismatch.txt');
  fs.writeFileSync(mismatchFile, 'feat: opencode session mismatch\n', 'utf8');
  const mismatchRun = makeFakeGitIo(
    dir,
    gitCommonDir,
    isolatedEnv(dir, {
      OPENCODE_SESSION_ID: OPENCODE_ROOT,
      VIEWSESH_AGENT_HARNESS: 'opencode/2.0.0',
      VIEWSESH_AGENT_MODEL: 'synthetic-opencode-model',
      VIEWSESH_AGENT_SESSION: OPENCODE_OTHER,
    }),
  );
  assert.equal(runAttest(['commit-msg', mismatchFile], mismatchRun.io), 0, mismatchRun.err.join('\n'));
  assert.deepEqual(mismatchRun.out, []);
  const mismatchText = fs.readFileSync(mismatchFile, 'utf8');
  assert.match(mismatchText, new RegExp(`^Agent-Session: ${OPENCODE_ROOT}$`, 'm'));
  assert.doesNotMatch(mismatchText, /self=[^;\n]*\bsession\b/);
  const mismatchErr = mismatchRun.err.join('\n');
  assert.match(mismatchErr, /REQ-HRN-071/);
  assert.match(mismatchErr, /VIEWSESH_AGENT_SESSION/);
  assert.match(mismatchErr, /OPENCODE_SESSION_ID/);
  assert.match(mismatchErr, /unset VIEWSESH_AGENT_SESSION/);
  assert.match(mismatchErr, /Remove-Item Env:VIEWSESH_AGENT_SESSION/);
  assert.equal(mismatchErr.includes(OPENCODE_ROOT), false, `must not echo raw OPENCODE_SESSION_ID: ${mismatchErr}`);
  assert.equal(mismatchErr.includes(OPENCODE_OTHER), false, `must not echo raw VIEWSESH_AGENT_SESSION: ${mismatchErr}`);

  // 4. role=subagent with differing valid VIEWSESH_AGENT_SESSION -> session in self=, observed OPENCODE_SESSION_ID defaults agent= outside self=
  const subFile = path.join(dir, 'oc-sub.txt');
  fs.writeFileSync(subFile, 'feat: opencode subagent default agent\n', 'utf8');
  const subRun = makeFakeGitIo(
    dir,
    gitCommonDir,
    isolatedEnv(dir, {
      OPENCODE_SESSION_ID: OPENCODE_CHILD,
      VIEWSESH_AGENT_HARNESS: 'opencode/2.0.0',
      VIEWSESH_AGENT_MODEL: 'synthetic-opencode-model',
      VIEWSESH_AGENT_ROLE: 'subagent',
      VIEWSESH_AGENT_SESSION: OPENCODE_ROOT,
    }),
  );
  assert.equal(runAttest(['commit-msg', subFile], subRun.io), 0, subRun.err.join('\n'));
  const subText = fs.readFileSync(subFile, 'utf8');
  assert.match(subText, new RegExp(`^Agent-Session: ${OPENCODE_ROOT}$`, 'm'));
  assert.match(subText, new RegExp(`role=subagent; agent=${OPENCODE_CHILD};`));
  assert.match(subText, /self=[^;\n]*\bsession\b/);
  assert.match(subText, /self=[^;\n]*\brole\b/);
  assert.doesNotMatch(subText, /self=[^;\n]*\bagent\b/, 'observed OPENCODE_SESSION_ID agent= must stay outside self=');

  // 5. role=subagent with explicit VIEWSESH_AGENT_AGENT override -> agent listed under self=
  const overrideFile = path.join(dir, 'oc-sub-override.txt');
  fs.writeFileSync(overrideFile, 'feat: opencode subagent override\n', 'utf8');
  const overrideRun = makeFakeGitIo(
    dir,
    gitCommonDir,
    isolatedEnv(dir, {
      OPENCODE_SESSION_ID: OPENCODE_CHILD,
      VIEWSESH_AGENT_HARNESS: 'opencode/2.0.0',
      VIEWSESH_AGENT_MODEL: 'synthetic-opencode-model',
      VIEWSESH_AGENT_ROLE: 'subagent',
      VIEWSESH_AGENT_SESSION: OPENCODE_ROOT,
      VIEWSESH_AGENT_AGENT: 'M12bb-006-child',
    }),
  );
  assert.equal(runAttest(['commit-msg', overrideFile], overrideRun.io), 0, overrideRun.err.join('\n'));
  const overrideText = fs.readFileSync(overrideFile, 'utf8');
  assert.match(overrideText, new RegExp(`^Agent-Session: ${OPENCODE_ROOT}$`, 'm'));
  assert.match(overrideText, /role=subagent; agent=M12bb-006-child;/);
  assert.match(overrideText, /self=[^;\n]*\bagent\b/);
  assert.match(overrideText, /self=[^;\n]*\bsession\b/);

  // 6. role=subagent when VIEWSESH_AGENT_SESSION is absent (or case-insensitively equal) -> observed Agent-Session outside self=, VIEWSESH_AGENT_AGENT under self=
  const sameRootFile = path.join(dir, 'oc-sub-same.txt');
  fs.writeFileSync(sameRootFile, 'feat: opencode subagent without parent session\n', 'utf8');
  const sameRootRun = makeFakeGitIo(
    dir,
    gitCommonDir,
    isolatedEnv(dir, {
      OPENCODE_SESSION_ID: OPENCODE_CHILD,
      VIEWSESH_AGENT_HARNESS: 'opencode/2.0.0',
      VIEWSESH_AGENT_MODEL: 'synthetic-opencode-model',
      VIEWSESH_AGENT_ROLE: 'subagent',
      VIEWSESH_AGENT_AGENT: 'M12bb-006-child',
    }),
  );
  assert.equal(runAttest(['commit-msg', sameRootFile], sameRootRun.io), 0, sameRootRun.err.join('\n'));
  const sameRootText = fs.readFileSync(sameRootFile, 'utf8');
  assert.match(sameRootText, new RegExp(`^Agent-Session: ${OPENCODE_CHILD}$`, 'm'));
  assert.match(sameRootText, /role=subagent; agent=M12bb-006-child;/);
  assert.doesNotMatch(sameRootText, /self=[^;\n]*\bsession\b/);
  assert.match(sameRootText, /self=[^;\n]*\bagent\b/);
});

test('REQ-HRN-109 commit-msg Branch 3 (OPENCODE_SESSION_ID) rejects invalid session IDs, subagent fail-closed, non-opencode harness, malformed harness/model, agent on non-subagent, and missing fields', (t) => {
  const dir = tempDir(t, 'viewsesh-req-hrn-109-opencode-err-');
  const gitCommonDir = path.join(dir, '.git');
  writeSessionFile(gitCommonDir, ROOT_SESSION, { modelName: 'synthetic-model-medium' });
  const orig = 'feat: rejected opencode commit\n';

  // 1. Invalid OPENCODE_SESSION_ID (too short, >128, .., PII) rejected under REQ-HRN-109 with zero raw echo
  for (const badId of ['too-short-12', 's'.repeat(129), 'ses_synthetic..traversal_001', `pat.doe${AT}example.com`, '/Users/fixture-user/ses_001']) {
    const f = path.join(dir, `bad-oc-id-${badId.length}.txt`);
    fs.writeFileSync(f, orig, 'utf8');
    const r = makeFakeGitIo(
      dir,
      gitCommonDir,
      isolatedEnv(dir, {
        OPENCODE_SESSION_ID: badId,
        VIEWSESH_AGENT_HARNESS: 'opencode/2.0.0',
        VIEWSESH_AGENT_MODEL: 'synthetic-opencode-model',
      }),
    );
    assert.equal(runAttest(['commit-msg', f], r.io), 1, `bad OPENCODE_SESSION_ID ${badId} must exit 1`);
    assert.equal(fs.readFileSync(f, 'utf8'), orig);
    assert.deepEqual(r.out, []);
    const err = r.err.join('\n');
    assert.match(err, /REQ-HRN-109/);
    assert.match(err, /unset OPENCODE_SESSION_ID/);
    assert.match(err, /Remove-Item Env:OPENCODE_SESSION_ID/);
    assert.equal(err.includes(badId), false, `must not echo raw OPENCODE_SESSION_ID: ${err}`);
  }

  // 2. role=subagent with invalid VIEWSESH_AGENT_SESSION fails closed (exit 1, no fallback to OPENCODE_SESSION_ID, no raw echo)
  const badSubRootFile = path.join(dir, 'bad-sub-root.txt');
  fs.writeFileSync(badSubRootFile, orig, 'utf8');
  const badSubRoot = makeFakeGitIo(
    dir,
    gitCommonDir,
    isolatedEnv(dir, {
      OPENCODE_SESSION_ID: OPENCODE_CHILD,
      VIEWSESH_AGENT_HARNESS: 'opencode/2.0.0',
      VIEWSESH_AGENT_MODEL: 'synthetic-opencode-model',
      VIEWSESH_AGENT_ROLE: 'subagent',
      VIEWSESH_AGENT_SESSION: 'bad-short-root',
    }),
  );
  assert.equal(runAttest(['commit-msg', badSubRootFile], badSubRoot.io), 1, 'invalid VIEWSESH_AGENT_SESSION under subagent must fail closed');
  assert.equal(fs.readFileSync(badSubRootFile, 'utf8'), orig);
  const badSubErr = badSubRoot.err.join('\n');
  assert.match(badSubErr, /REQ-HRN-109/);
  assert.equal(badSubErr.includes('bad-short-root'), false, `must not echo raw invalid VIEWSESH_AGENT_SESSION: ${badSubErr}`);

  // 3. Valid non-opencode harness under OPENCODE_SESSION_ID rejected error-only under REQ-HRN-109 (no duplicate REQ-HRN-071 warning)
  const nonOcFile = path.join(dir, 'non-oc-harness.txt');
  fs.writeFileSync(nonOcFile, orig, 'utf8');
  const nonOc = makeFakeGitIo(
    dir,
    gitCommonDir,
    isolatedEnv(dir, {
      OPENCODE_SESSION_ID: OPENCODE_ROOT,
      VIEWSESH_AGENT_HARNESS: 'claude-code/2.1.339',
      VIEWSESH_AGENT_MODEL: 'synthetic-opencode-model',
    }),
  );
  assert.equal(runAttest(['commit-msg', nonOcFile], nonOc.io), 1);
  assert.equal(fs.readFileSync(nonOcFile, 'utf8'), orig);
  const nonOcErr = nonOc.err.join('\n');
  assert.match(nonOcErr, /REQ-HRN-109/);
  assert.doesNotMatch(nonOcErr, /REQ-HRN-071/, 'Branch 3 non-opencode harness must be error-only without duplicate REQ-HRN-071 warning');
  assert.match(nonOcErr, /unset OPENCODE_SESSION_ID/);
  assert.match(nonOcErr, /Remove-Item Env:OPENCODE_SESSION_ID/);

  // 4. Malformed `opencode/` harness and `<provider>/<model>` or `"auto"` model rejected under REQ-HRN-108
  for (const [label, extra] of [
    ['malformed opencode/', { VIEWSESH_AGENT_HARNESS: 'opencode/', VIEWSESH_AGENT_MODEL: 'synthetic-model' }],
    ['provider/model', { VIEWSESH_AGENT_HARNESS: 'opencode/2.0.0', VIEWSESH_AGENT_MODEL: 'anthropic/claude-opus-5-5' }],
    ['model=auto', { VIEWSESH_AGENT_HARNESS: 'opencode/2.0.0', VIEWSESH_AGENT_MODEL: 'auto' }],
  ] as const) {
    const f = path.join(dir, `bad-${label.replace(/[^a-z0-9]/gi, '_')}.txt`);
    fs.writeFileSync(f, orig, 'utf8');
    const r = makeFakeGitIo(dir, gitCommonDir, isolatedEnv(dir, { OPENCODE_SESSION_ID: OPENCODE_ROOT, ...extra }));
    assert.equal(runAttest(['commit-msg', f], r.io), 1, label);
    assert.equal(fs.readFileSync(f, 'utf8'), orig);
    assert.match(r.err.join('\n'), /REQ-HRN-108/, `${label}: ${r.err.join('\n')}`);
  }

  // 5. VIEWSESH_AGENT_AGENT when role !== subagent rejected across Branches 1, 3, 4 under REQ-HRN-109
  for (const [branch, extra] of [
    [
      'branch1-agy',
      {
        ANTIGRAVITY_AGENT: '1',
        ANTIGRAVITY_LS_VERSION: 'hub-2.42.0',
        ANTIGRAVITY_CONVERSATION_ID: ROOT_SESSION,
        VIEWSESH_AGENT_AGENT: 'stray-agent',
      },
    ],
    [
      'branch3-opencode',
      {
        OPENCODE_SESSION_ID: OPENCODE_ROOT,
        VIEWSESH_AGENT_HARNESS: 'opencode/2.0.0',
        VIEWSESH_AGENT_MODEL: 'synthetic-opencode-model',
        VIEWSESH_AGENT_AGENT: 'stray-agent',
      },
    ],
    [
      'branch4-generic',
      {
        CLAUDECODE: '1',
        VIEWSESH_AGENT_HARNESS: 'claude-code/2.1.339',
        VIEWSESH_AGENT_MODEL: 'synthetic-model',
        VIEWSESH_AGENT_SESSION: CLAUDE_SESSION,
        VIEWSESH_AGENT_AGENT: 'stray-agent',
      },
    ],
  ] as const) {
    const f = path.join(dir, `agent-role-${branch}.txt`);
    fs.writeFileSync(f, orig, 'utf8');
    const r = makeFakeGitIo(dir, gitCommonDir, isolatedEnv(dir, { ...extra }));
    assert.equal(runAttest(['commit-msg', f], r.io), 1, `${branch}: VIEWSESH_AGENT_AGENT on role=session must fail`);
    assert.equal(fs.readFileSync(f, 'utf8'), orig);
    const err = r.err.join('\n');
    assert.match(err, /REQ-HRN-109/, `${branch}: ${err}`);
    assert.match(err, /VIEWSESH_AGENT_ROLE=subagent/, `${branch}: ${err}`);
    assert.match(err, /unset VIEWSESH_AGENT_AGENT/, `${branch}: ${err}`);
    assert.match(err, /Remove-Item Env:VIEWSESH_AGENT_AGENT/, `${branch}: ${err}`);
  }

  // 6. OpenCode missing required fields names REQ-HRN-109, #431, POSIX unset, PowerShell Remove-Item
  const missingFile = path.join(dir, 'oc-missing.txt');
  fs.writeFileSync(missingFile, orig, 'utf8');
  const missing = makeFakeGitIo(dir, gitCommonDir, isolatedEnv(dir, { OPENCODE_SESSION_ID: OPENCODE_ROOT }));
  assert.equal(runAttest(['commit-msg', missingFile], missing.io), 1);
  assert.equal(fs.readFileSync(missingFile, 'utf8'), orig);
  const missingErr = missing.err.join('\n');
  assert.match(missingErr, /REQ-HRN-109/);
  assert.match(missingErr, /#431/);
  assert.match(missingErr, /VIEWSESH_AGENT_HARNESS/);
  assert.match(missingErr, /VIEWSESH_AGENT_MODEL/);
  assert.match(missingErr, /unset OPENCODE_SESSION_ID/);
  assert.match(missingErr, /Remove-Item Env:OPENCODE_SESSION_ID/);
  assert.doesNotMatch(missingErr, /SessionStart/);
});

test('REQ-HRN-109 commit-msg enforces Step 7a Signed-off-by guard first with dual recovery, two-view hash union/intersection, pre-formatted OpenCode --amend, and Step 7b partial-trailer guard', (t) => {
  const dir = tempDir(t, 'viewsesh-req-hrn-109-pipeline-');
  const gitCommonDir = path.join(dir, '.git');
  const attestDir = path.join(gitCommonDir, 'agent-attestation');
  fs.mkdirSync(attestDir, { recursive: true });
  // Plant malformed <id>.json to verify Step 7a runs BEFORE <id>.json I/O and missing-field checks
  fs.writeFileSync(path.join(attestDir, `${ROOT_SESSION}.json`), '{malformed json', 'utf8');

  // 1. Active harness alone (NO VIEWSESH_AGENT_*) + Signed-off-by exits 1 naming REQ-HRN-020 BEFORE missing fields or <id>.json I/O
  for (const [label, varName, envExtra] of [
    ['opencode-alone', 'OPENCODE_SESSION_ID', { OPENCODE_SESSION_ID: OPENCODE_ROOT }],
    ['claudecode-alone', 'CLAUDECODE', { CLAUDECODE: '1' }],
    ['agy-before-json', 'ANTIGRAVITY_AGENT', { ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_LS_VERSION: 'hub-2.42.0', ANTIGRAVITY_CONVERSATION_ID: ROOT_SESSION }],
  ] as const) {
    const f = path.join(dir, `dco-${label}.txt`);
    const content = `fix: human commit from inherited shell\n\nSigned-off-by: Pat Doe <${HUMAN_EMAIL}>\n`;
    fs.writeFileSync(f, content, 'utf8');
    const r = makeFakeGitIo(dir, gitCommonDir, isolatedEnv(dir, { ...envExtra }), HUMAN_EMAIL);
    assert.equal(runAttest(['commit-msg', f], r.io), 1, `${label} must fail on Step 7a`);
    assert.equal(fs.readFileSync(f, 'utf8'), content);
    assert.deepEqual(r.out, []);
    const err = r.err.join('\n');
    assert.match(err, /REQ-HRN-020/, `${label}: ${err}`);
    assert.doesNotMatch(err, /REQ-HRN-071|malformed|REQ-HRN-103/, `${label} must reject in Step 7a before <id>.json I/O or missing fields: ${err}`);
    assert.match(err, /LEFTHOOK_EXCLUDE=attest/, `${label}: ${err}`);
    assert.match(err, new RegExp(`unset ${varName}`), `${label}: ${err}`);
    assert.match(err, new RegExp(`Remove-Item Env:${varName}`), `${label}: ${err}`);
    assert.match(
      err,
      /try\s*\{\s*\$env:LEFTHOOK_EXCLUDE='attest';\s*git commit -s\s*\}\s*finally\s*\{\s*Remove-Item Env:LEFTHOOK_EXCLUDE -ErrorAction SilentlyContinue\s*\}/,
      `${label} must include self-cleaning PowerShell bypass: ${err}`,
    );
  }

  // 2. Two-view `#`-handling union for Step 7a: inline `#` directly above Signed-off-by AND `#`-only subject paragraph
  const ocEnv = isolatedEnv(dir, { OPENCODE_SESSION_ID: OPENCODE_ROOT });
  for (const [name, content] of [
    ['inline-hash-dco.txt', `fix: inline hash above dco\n\n# Note line\nSigned-off-by: Pat Doe <${HUMAN_EMAIL}>\n`],
    ['hash-only-subject-dco.txt', `#431 quick note\n\nSigned-off-by: Pat Doe <${HUMAN_EMAIL}>\n`],
  ]) {
    const f = path.join(dir, name);
    fs.writeFileSync(f, content, 'utf8');
    const r = makeFakeGitIo(dir, gitCommonDir, ocEnv, HUMAN_EMAIL);
    assert.equal(runAttest(['commit-msg', f], r.io), 1, `${name} must trigger Step 7a via two-view union`);
    assert.equal(fs.readFileSync(f, 'utf8'), content);
    assert.match(r.err.join('\n'), /REQ-HRN-020/, `${name}: ${r.err.join('\n')}`);
  }

  // 3. Two-view `#`-handling for Step 4: `#`-only subject paragraph with Agent-Attestation AND inline `#` in trailer paragraph MUST reject (never exit 0)
  const validOcAttest = 'Agent-Attestation: v=1; harness=opencode/2.0.0; model=synthetic-model; env=local; os=darwin-arm64; role=session';
  for (const [name, content] of [
    ['hash-subject-valid-attest.txt', `#431\n\nAssisted-by: opencode:synthetic-model\nAgent-Session: ${OPENCODE_ROOT}\n${validOcAttest}\n`],
    [
      'hash-subject-invalid-attest.txt',
      `#431\n\nAgent-Session: ${OPENCODE_ROOT}\nAgent-Attestation: v=1; harness=OpenCode/2.0; model=synthetic-model; env=local; os=darwin-arm64; role=session\n`,
    ],
    ['inline-hash-attest.txt', `feat: inline hash\n\n# Heading\nAssisted-by: opencode:synthetic-model\nAgent-Session: ${OPENCODE_ROOT}\n${validOcAttest}\n`],
  ]) {
    const f = path.join(dir, name);
    fs.writeFileSync(f, content, 'utf8');
    const r = makeFakeGitIo(dir, gitCommonDir, ocEnv);
    assert.equal(runAttest(['commit-msg', f], r.io), 1, `${name} must fail in Step 4 (never exit 0 untouched)`);
    assert.equal(fs.readFileSync(f, 'utf8'), content);
    assert.match(r.err.join('\n'), /REQ-HRN-(018|108)/, `${name}: ${r.err.join('\n')}`);
  }

  // 4. Pre-formatted valid OpenCode commit (--amend without VIEWSESH_AGENT_HARNESS/MODEL) exits 0 untouched in Step 4
  const preformattedFile = path.join(dir, 'preformatted-oc.txt');
  const preformattedMsg = `feat: preformatted opencode\n\nAssisted-by: opencode:synthetic-model\nAgent-Session: ${OPENCODE_ROOT}\n${validOcAttest}\n`;
  fs.writeFileSync(preformattedFile, preformattedMsg, 'utf8');
  const preRes = makeFakeGitIo(dir, gitCommonDir, ocEnv);
  assert.equal(runAttest(['commit-msg', preformattedFile], preRes.io), 0, preRes.err.join('\n'));
  assert.equal(fs.readFileSync(preformattedFile, 'utf8'), preformattedMsg);

  // 5. `# Heading\nRefs: #431` inserts a separating blank line before newly appended trailers in Step 7g (view (b) has `#`)
  const headingRefsFile = path.join(dir, 'heading-refs.txt');
  fs.writeFileSync(headingRefsFile, 'feat: heading above refs\n\n# Heading\nRefs: #431\n', 'utf8');
  const fullOcEnv = isolatedEnv(dir, {
    OPENCODE_SESSION_ID: OPENCODE_ROOT,
    VIEWSESH_AGENT_HARNESS: 'opencode/2.0.0',
    VIEWSESH_AGENT_MODEL: 'synthetic-model',
  });
  const headingRes = makeFakeGitIo(dir, gitCommonDir, fullOcEnv);
  assert.equal(runAttest(['commit-msg', headingRefsFile], headingRes.io), 0, headingRes.err.join('\n'));
  const headingOut = fs.readFileSync(headingRefsFile, 'utf8');
  assert.match(
    headingOut,
    /# Heading\nRefs: #431\n\nAssisted-by: opencode:synthetic-model/,
    `must insert blank line after #-tainted paragraph:\n${headingOut}`,
  );

  // 6. Step 7b partial pre-existing Assisted-by or Agent-Session without Agent-Attestation exits 1 naming REQ-HRN-109
  for (const [name, content] of [
    ['partial-assisted.txt', 'feat: partial assisted\n\nAssisted-by: opencode:synthetic-model\n'],
    ['partial-session.txt', `feat: partial session\n\nAgent-Session: ${OPENCODE_ROOT}\n`],
  ]) {
    const f = path.join(dir, name);
    fs.writeFileSync(f, content, 'utf8');
    const r = makeFakeGitIo(dir, gitCommonDir, fullOcEnv);
    assert.equal(runAttest(['commit-msg', f], r.io), 1, `${name} must fail in Step 7b`);
    assert.equal(fs.readFileSync(f, 'utf8'), content);
    assert.match(r.err.join('\n'), /REQ-HRN-109/, `${name}: ${r.err.join('\n')}`);
  }
});

test('REQ-HRN-109 commit-msg enforces active-branch pre-trim raw env validation, multi-marker precedence with REQ-HRN-071 warnings, Codex warning forwarding, and Branch 4 session self/validation', (t) => {
  const dir = tempDir(t, 'viewsesh-req-hrn-109-env-');
  const gitCommonDir = path.join(dir, '.git');
  writeSessionFile(gitCommonDir, ROOT_SESSION, { modelName: 'synthetic-model-medium' });
  const orig = 'feat: env validation and precedence\n';

  // 1. Active-branch pre-trim raw env validation across Branches 1-4 (failing under REQ-HRN-108)
  for (const [label, extra, secretValue] of [
    ['branch1-ls-version-bom', { ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_LS_VERSION: '\uFEFFhub-2.42.0', ANTIGRAVITY_CONVERSATION_ID: ROOT_SESSION }, undefined],
    ['branch1-conv-id-alm', { ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_LS_VERSION: 'hub-2.42.0', ANTIGRAVITY_CONVERSATION_ID: `\u061C${ROOT_SESSION}` }, undefined],
    [
      'branch2-codex-c1',
      { CODEX_THREAD_ID: `${CODEX_SESSION}\u009B`, VIEWSESH_AGENT_HARNESS: 'codex/0.119.0', VIEWSESH_AGENT_MODEL: 'synthetic-model' },
      undefined,
    ],
    [
      'branch3-opencode-bom',
      { OPENCODE_SESSION_ID: `\uFEFF${OPENCODE_ROOT}`, VIEWSESH_AGENT_HARNESS: 'opencode/2.0.0', VIEWSESH_AGENT_MODEL: 'synthetic-model' },
      OPENCODE_ROOT,
    ],
    [
      'branch4-model-tab-ls',
      {
        CLAUDECODE: '1',
        VIEWSESH_AGENT_HARNESS: 'claude-code/2.1.339',
        VIEWSESH_AGENT_MODEL: 'synthetic-model\t\u2028',
        VIEWSESH_AGENT_SESSION: CLAUDE_SESSION,
      },
      undefined,
    ],
  ] as const) {
    const f = path.join(dir, `raw-${label}.txt`);
    fs.writeFileSync(f, orig, 'utf8');
    const r = makeFakeGitIo(dir, gitCommonDir, isolatedEnv(dir, { ...extra }));
    assert.equal(runAttest(['commit-msg', f], r.io), 1, `${label} must exit 1`);
    assert.equal(fs.readFileSync(f, 'utf8'), orig);
    const err = r.err.join('\n');
    assert.match(err, /REQ-HRN-108/, `${label}: ${err}`);
    if (secretValue !== undefined) {
      assert.equal(err.includes(secretValue), false, `${label} must not echo raw OPENCODE_SESSION_ID: ${err}`);
    }
  }

  // Unrelated lower-precedence raw-invalid env var MUST NOT break active Branch 1 commit
  const isolatedBranch1File = path.join(dir, 'branch1-unrelated-bad.txt');
  fs.writeFileSync(isolatedBranch1File, orig, 'utf8');
  const branch1Unrelated = makeFakeGitIo(
    dir,
    gitCommonDir,
    isolatedEnv(dir, {
      ANTIGRAVITY_AGENT: '1',
      ANTIGRAVITY_LS_VERSION: 'hub-2.42.0',
      ANTIGRAVITY_CONVERSATION_ID: ROOT_SESSION,
      OPENCODE_SESSION_ID: `bad\u009B${OPENCODE_ROOT}`,
    }),
  );
  assert.equal(runAttest(['commit-msg', isolatedBranch1File], branch1Unrelated.io), 0, branch1Unrelated.err.join('\n'));
  assert.match(fs.readFileSync(isolatedBranch1File, 'utf8'), /harness=antigravity-app\/2\.42\.0/);
  const b1Warn = branch1Unrelated.err.join('\n');
  assert.match(b1Warn, /REQ-HRN-071/);
  assert.match(b1Warn, /OPENCODE_SESSION_ID/);
  assert.equal(b1Warn.includes(OPENCODE_ROOT), false, `multi-marker warning must not echo raw OPENCODE_SESSION_ID: ${b1Warn}`);

  // 2. Multi-marker precedence collisions: CODEX_THREAD_ID + OPENCODE_SESSION_ID -> Codex; OPENCODE_SESSION_ID + CLAUDECODE -> OpenCode
  const codexVsOcFile = path.join(dir, 'prec-codex-oc.txt');
  fs.writeFileSync(codexVsOcFile, orig, 'utf8');
  const codexVsOc = makeFakeGitIo(
    dir,
    gitCommonDir,
    isolatedEnv(dir, {
      CODEX_THREAD_ID: `  ${CODEX_SESSION}  `,
      OPENCODE_SESSION_ID: OPENCODE_ROOT,
      VIEWSESH_AGENT_HARNESS: 'codex/0.119.0',
      VIEWSESH_AGENT_MODEL: 'synthetic-codex-model',
      VIEWSESH_AGENT_SESSION: CLAUDE_SESSION,
    }),
  );
  assert.equal(runAttest(['commit-msg', codexVsOcFile], codexVsOc.io), 0, codexVsOc.err.join('\n'));
  const codexVsOcText = fs.readFileSync(codexVsOcFile, 'utf8');
  assert.match(codexVsOcText, /harness=codex\/0\.119\.0/);
  assert.match(codexVsOcText, new RegExp(`Agent-Session: ${CODEX_SESSION}`));
  const codexWarn = codexVsOc.err.join('\n');
  assert.match(codexWarn, /REQ-HRN-071/);
  assert.match(codexWarn, /OPENCODE_SESSION_ID/);
  assert.match(codexWarn, /VIEWSESH_AGENT_SESSION/, 'Branch 2 must forward conflicting-VIEWSESH_AGENT_SESSION warning to stderr');
  assert.equal(codexWarn.includes(OPENCODE_ROOT), false, 'warning must not echo raw OPENCODE_SESSION_ID');

  const ocVsCcFile = path.join(dir, 'prec-oc-cc.txt');
  fs.writeFileSync(ocVsCcFile, orig, 'utf8');
  const ocVsCc = makeFakeGitIo(
    dir,
    gitCommonDir,
    isolatedEnv(dir, {
      OPENCODE_SESSION_ID: OPENCODE_ROOT,
      CLAUDECODE: '1',
      VIEWSESH_AGENT_HARNESS: 'opencode/2.0.0',
      VIEWSESH_AGENT_MODEL: 'synthetic-opencode-model',
    }),
  );
  assert.equal(runAttest(['commit-msg', ocVsCcFile], ocVsCc.io), 0, ocVsCc.err.join('\n'));
  assert.match(fs.readFileSync(ocVsCcFile, 'utf8'), /harness=opencode\/2\.0\.0/);
  const ocWarn = ocVsCc.err.join('\n');
  assert.match(ocWarn, /REQ-HRN-071/);
  assert.match(ocWarn, /CLAUDECODE/);
  assert.equal(ocWarn.includes(OPENCODE_ROOT), false, 'warning must not echo raw OPENCODE_SESSION_ID');

  // 3. Branch 4 lists `session` in `self=`, rejects invalid VIEWSESH_AGENT_SESSION under REQ-HRN-109 (no raw echo), and emits shared human escape clause on missing fields
  const b4File = path.join(dir, 'branch4-self.txt');
  fs.writeFileSync(b4File, orig, 'utf8');
  const b4 = makeFakeGitIo(
    dir,
    gitCommonDir,
    isolatedEnv(dir, {
      CLAUDECODE: '1',
      VIEWSESH_AGENT_HARNESS: 'claude-code/2.1.339',
      VIEWSESH_AGENT_MODEL: 'synthetic-claude-model',
      VIEWSESH_AGENT_SESSION: CLAUDE_SESSION,
    }),
  );
  assert.equal(runAttest(['commit-msg', b4File], b4.io), 0, b4.err.join('\n'));
  assert.match(
    fs.readFileSync(b4File, 'utf8'),
    /Agent-Attestation: v=1; harness=claude-code\/2\.1\.339; model=synthetic-claude-model; env=local; os=[^;]+; role=session; self=harness,model,session$/m,
  );

  const b4BadSessFile = path.join(dir, 'branch4-bad-sess.txt');
  fs.writeFileSync(b4BadSessFile, orig, 'utf8');
  const b4BadSess = makeFakeGitIo(
    dir,
    gitCommonDir,
    isolatedEnv(dir, {
      CLAUDECODE: '1',
      VIEWSESH_AGENT_HARNESS: 'claude-code/2.1.339',
      VIEWSESH_AGENT_MODEL: 'synthetic-claude-model',
      VIEWSESH_AGENT_SESSION: 'short-bad-sess',
    }),
  );
  assert.equal(runAttest(['commit-msg', b4BadSessFile], b4BadSess.io), 1);
  assert.equal(fs.readFileSync(b4BadSessFile, 'utf8'), orig);
  const b4BadErr = b4BadSess.err.join('\n');
  assert.match(b4BadErr, /REQ-HRN-109/);
  assert.equal(b4BadErr.includes('short-bad-sess'), false, `must not echo raw invalid VIEWSESH_AGENT_SESSION: ${b4BadErr}`);

  // Shared human env-clear recovery clause across missing-field failures in Branches 1, 2, 4
  for (const [label, ruleRe, varName, envExtra] of [
    [
      'branch1-missing',
      /REQ-HRN-103/,
      'ANTIGRAVITY_AGENT',
      { ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_LS_VERSION: 'hub-2.42.0', ANTIGRAVITY_CONVERSATION_ID: SUBAGENT_ID },
    ],
    ['branch2-missing', /REQ-HRN-109/, 'CODEX_THREAD_ID', { CODEX_THREAD_ID: CODEX_SESSION }],
    ['branch4-missing', /REQ-HRN-109/, 'CLAUDECODE', { CLAUDECODE: '1' }],
  ] as const) {
    const f = path.join(dir, `${label}.txt`);
    fs.writeFileSync(f, orig, 'utf8');
    const r = makeFakeGitIo(dir, gitCommonDir, isolatedEnv(dir, { ...envExtra }));
    assert.equal(runAttest(['commit-msg', f], r.io), 1, label);
    const err = r.err.join('\n');
    assert.match(err, ruleRe, `${label}: ${err}`);
    assert.match(err, new RegExp(`unset ${varName}`), `${label}: ${err}`);
    assert.match(err, new RegExp(`Remove-Item Env:${varName}`), `${label}: ${err}`);
  }
});

test('REQ-HRN-109 commit-msg enforces descriptor-guarded <= 16 MiB regular non-symlink <file> read and atomic write leaving no temp orphans', (t) => {
  const top = tempDir(t, 'viewsesh-req-hrn-109-file-guard-');
  const homeDir = path.join(top, 'home');
  const repoDir = path.join(top, 'repo');
  const msgDir = path.join(top, 'msgs');
  fs.mkdirSync(homeDir, { recursive: true });
  fs.mkdirSync(repoDir, { recursive: true });
  fs.mkdirSync(msgDir, { recursive: true });

  const baseEnv = isolatedEnv(homeDir);
  assert.equal(gitRun(repoDir, ['init', '-q', '-b', 'main'], baseEnv).status, 0);
  const ocEnv = isolatedEnv(homeDir, {
    OPENCODE_SESSION_ID: OPENCODE_ROOT,
    VIEWSESH_AGENT_HARNESS: 'opencode/2.0.0',
    VIEWSESH_AGENT_MODEL: 'synthetic-opencode-model',
  });

  // 1. Oversized (> 16 MiB) commit message file exits 3 to stderr without mutating <file>
  const hugeFile = path.join(msgDir, 'huge-msg.txt');
  const hugeBuf = Buffer.alloc(16 * 1024 * 1024 + 16, 0x61);
  fs.writeFileSync(hugeFile, hugeBuf);
  const hugeRes = runCli(['commit-msg', hugeFile], repoDir, ocEnv);
  assert.equal(hugeRes.status, 3, `> 16 MiB <file> must exit 3: stdout=${hugeRes.stdout} stderr=${hugeRes.stderr}`);
  assert.equal(hugeRes.stdout, '', 'exit 3 error must go to stderr, not stdout');
  assert.match(hugeRes.stderr, /16\s*MiB|16,777,216|16777216|size|exceeds/i);
  assert.equal(fs.statSync(hugeFile).size, hugeBuf.length, 'oversized <file> must remain untouched');
  fs.unlinkSync(hugeFile);

  // 2. Symlink (POSIX) / NTFS junction (win32) <file> exits 3 to stderr without mutating target
  const symFile = path.join(msgDir, 'sym-msg.txt');
  const targetFile = path.join(top, 'real-target.txt');
  const targetOrig = 'feat: symlink target\n';
  fs.writeFileSync(targetFile, targetOrig, 'utf8');
  if (process.platform === 'win32') {
    const targetDir = path.join(top, 'junction-target-dir');
    fs.mkdirSync(targetDir, { recursive: true });
    fs.symlinkSync(targetDir, symFile, 'junction');
  } else {
    fs.symlinkSync(targetFile, symFile);
  }
  const symRes = runCli(['commit-msg', symFile], repoDir, ocEnv);
  assert.equal(symRes.status, 3, `symlink/junction <file> must exit 3: stdout=${symRes.stdout} stderr=${symRes.stderr}`);
  assert.equal(symRes.stdout, '');
  assert.match(symRes.stderr, /symlink|non-regular|regular/i);
  assert.equal(fs.readFileSync(targetFile, 'utf8'), targetOrig, 'symlink target must remain untouched');

  // 3. Non-regular directory <file> exits 3 to stderr
  const dirAsFile = path.join(msgDir, 'dir-msg');
  fs.mkdirSync(dirAsFile);
  const dirRes = runCli(['commit-msg', dirAsFile], repoDir, ocEnv);
  assert.equal(dirRes.status, 3, `directory <file> must exit 3: stderr=${dirRes.stderr}`);
  assert.equal(dirRes.stdout, '');

  // 4. Clean atomic write leaves zero orphan temp files in <file>'s directory
  const atomicDir = path.join(top, 'atomic-ok');
  fs.mkdirSync(atomicDir);
  const okFile = path.join(atomicDir, 'COMMIT_EDITMSG');
  fs.writeFileSync(okFile, 'feat: atomic write check\n', 'utf8');
  const okRes = runCli(['commit-msg', okFile], repoDir, ocEnv);
  assert.equal(okRes.status, 0, `${okRes.stdout}\n${okRes.stderr}`);
  assert.equal(okRes.stdout, '');
  assert.deepEqual(fs.readdirSync(atomicDir), ['COMMIT_EDITMSG'], 'atomic write must leave no temp files behind');
  assert.match(fs.readFileSync(okFile, 'utf8'), /harness=opencode\/2\.0\.0/);

  // 5. On non-root POSIX, unwritable parent dir fails atomic temp creation with exit 3 leaving <file> intact
  if (process.platform !== 'win32' && typeof process.getuid === 'function' && process.getuid() !== 0) {
    const roDir = path.join(top, 'atomic-ro');
    fs.mkdirSync(roDir);
    const roFile = path.join(roDir, 'COMMIT_EDITMSG');
    const roOrig = 'feat: preserve on atomic failure\n';
    fs.writeFileSync(roFile, roOrig, 'utf8');
    fs.chmodSync(roDir, 0o555);
    try {
      const roRes = runCli(['commit-msg', roFile], repoDir, ocEnv);
      assert.equal(roRes.status, 3, `unwritable dir atomic write must exit 3: ${roRes.stderr}`);
      assert.equal(fs.readFileSync(roFile, 'utf8'), roOrig, '<file> must stay intact when atomic write fails');
      assert.deepEqual(fs.readdirSync(roDir), ['COMMIT_EDITMSG']);
    } finally {
      try {
        fs.chmodSync(roDir, 0o755);
      } catch {
        // already cleaned
      }
    }
  }
});

test('REQ-HRN-109 environment: real git commit via pinned lefthook commit-msg in disposable repo and linked worktree', (t) => {
  // 1. Verify repository lefthook.yml defines commit-msg job with name: attest and quoted "{1}"
  const repoLefthook = fs.readFileSync(path.join(ROOT, 'lefthook.yml'), 'utf8');
  assert.match(repoLefthook, /^commit-msg:/m);
  assert.match(repoLefthook, /^\s*-\s*name:\s*attest\s*$/m);
  assert.match(repoLefthook, /npm run attest -- commit-msg "\{1\}"/);

  const lefthookBin = path.join(ROOT, 'node_modules', 'lefthook', 'bin', 'index.js');
  assert.ok(fs.existsSync(lefthookBin), 'pinned lefthook CLI must exist in node_modules');

  // 2. Disposable repository with spaces in both repo and linked worktree paths under strict P14 isolation
  const top = tempDir(t, 'viewsesh-req-hrn-109-env-');
  const homeDir = path.join(top, 'isolated-home');
  const repoDir = path.join(top, 'repo with spaces');
  const wtDir = path.join(top, 'linked worktree');
  fs.mkdirSync(homeDir, { recursive: true });
  fs.mkdirSync(repoDir, { recursive: true });

  const baseEnv = lefthookIsolatedEnv(homeDir);
  assert.equal(gitRun(repoDir, ['init', '-q', '-b', 'main'], baseEnv).status, 0);
  assert.equal(gitRun(repoDir, ['config', 'user.name', 'Viewsesh Agent'], baseEnv).status, 0);
  assert.equal(gitRun(repoDir, ['config', 'user.email', AGENT_EMAIL], baseEnv).status, 0);
  assert.equal(gitRun(repoDir, ['config', 'commit.gpgsign', 'false'], baseEnv).status, 0);

  // Configure real lefthook.yml invoking the worktree CLI under job name: attest.
  // Single-quote shell arguments because pinned lefthook@2.2.1 on Windows builds
  // sh.exe CmdLine as `"sh" -c "<cmdstr>"` without escaping embedded double quotes.
  const nodeBin = process.execPath.replaceAll('\\', '/');
  const cliPosix = CLI.replaceAll('\\', '/');
  const shSingleQuote = (value: string): string => `'${value.replaceAll("'", "'\\''")}'`;
  const runCmd = `${shSingleQuote(nodeBin)} ${shSingleQuote(cliPosix)} commit-msg '{1}'`;
  const disposableLefthookYml = ['commit-msg:', '  jobs:', '    - name: attest', `      run: ${JSON.stringify(runCmd)}`, ''].join('\n');
  fs.writeFileSync(path.join(repoDir, 'lefthook.yml'), disposableLefthookYml, 'utf8');

  const lhValidate = spawnSync(process.execPath, [lefthookBin, 'validate'], { cwd: repoDir, env: baseEnv, encoding: 'utf8', timeout: 30_000 });
  assert.equal(lhValidate.status, 0, `lefthook validate failed: ${lhValidate.stdout}\n${lhValidate.stderr}`);
  const lhInstall = spawnSync(process.execPath, [lefthookBin, 'install', '--force'], { cwd: repoDir, env: baseEnv, encoding: 'utf8', timeout: 30_000 });
  assert.equal(lhInstall.status, 0, `lefthook install failed: ${lhInstall.stdout}\n${lhInstall.stderr}`);

  const commonGitDir = path.join(repoDir, '.git');
  writeSessionFile(commonGitDir, ROOT_SESSION, { modelName: 'synthetic-model-medium' });
  writeSessionFile(commonGitDir, SUBAGENT_ID, { conversationId: SUBAGENT_ID, rootConversationId: ROOT_SESSION, modelName: 'synthetic-model-high' });
  writeSessionFile(commonGitDir, SUBAGENT_ID_2, { conversationId: SUBAGENT_ID_2, rootConversationId: ROOT_SESSION, modelName: 'synthetic-model-low' });

  const botsFilePath = path.join(ROOT, '.github', 'bot-authors.json');

  // 2a. Antigravity top-level session commit in space-path main repo (commits lefthook.yml so linked worktrees inherit it)
  fs.writeFileSync(path.join(repoDir, 'a.txt'), 'first\n', 'utf8');
  assert.equal(gitRun(repoDir, ['add', 'lefthook.yml', 'a.txt'], baseEnv).status, 0);
  const agyCommit = gitRun(
    repoDir,
    ['commit', '-m', 'feat: initial agy commit via real lefthook'],
    lefthookIsolatedEnv(homeDir, {
      ANTIGRAVITY_AGENT: '1',
      ANTIGRAVITY_LS_VERSION: 'hub-2.42.0',
      ANTIGRAVITY_CONVERSATION_ID: ROOT_SESSION,
    }),
  );
  assert.equal(agyCommit.status, 0, `${agyCommit.stdout}\n${agyCommit.stderr}`);
  assert.match(gitRun(repoDir, ['log', '-1', '--pretty=%B'], baseEnv).stdout, /Assisted-by: antigravity-app:synthetic-model-medium/);

  // 2b. Linked worktree with spaces in path and fresh hook activation
  assert.equal(gitRun(repoDir, ['worktree', 'add', '-q', '-b', 'feature/wt-109', wtDir], baseEnv).status, 0);

  // Two distinct Antigravity children of one parent session
  for (const [file, childId, model] of [
    ['c1.txt', SUBAGENT_ID, 'synthetic-model-high'],
    ['c2.txt', SUBAGENT_ID_2, 'synthetic-model-low'],
  ] as const) {
    fs.writeFileSync(path.join(wtDir, file), `${childId}\n`, 'utf8');
    assert.equal(gitRun(wtDir, ['add', file], baseEnv).status, 0);
    const r = gitRun(
      wtDir,
      ['commit', '-m', `feat: agy child ${childId}`],
      lefthookIsolatedEnv(homeDir, {
        ANTIGRAVITY_AGENT: '1',
        ANTIGRAVITY_LS_VERSION: 'cli-1.9.0',
        ANTIGRAVITY_CONVERSATION_ID: childId,
        ANTIGRAVITY_SOURCE_METADATA: JSON.stringify({ conversationId: childId, rootConversationId: ROOT_SESSION }),
      }),
    );
    assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
    const body = gitRun(wtDir, ['log', '-1', '--pretty=%B'], baseEnv).stdout;
    assert.match(body, new RegExp(`Agent-Session: ${ROOT_SESSION}`));
    assert.match(body, new RegExp(`model=${model}`));
    assert.match(body, new RegExp(`role=subagent; agent=${childId}`));
  }

  // 2c. Synthetic OpenCode session commit via real lefthook + check-commit validation
  fs.writeFileSync(path.join(wtDir, 'oc-session.txt'), 'opencode session\n', 'utf8');
  assert.equal(gitRun(wtDir, ['add', 'oc-session.txt'], baseEnv).status, 0);
  const ocSessionCommit = gitRun(
    wtDir,
    ['commit', '-m', 'feat: opencode session commit via lefthook'],
    lefthookIsolatedEnv(homeDir, {
      OPENCODE_SESSION_ID: OPENCODE_ROOT,
      VIEWSESH_AGENT_HARNESS: 'opencode/2.0.0',
      VIEWSESH_AGENT_MODEL: 'synthetic-opencode-model',
    }),
  );
  assert.equal(ocSessionCommit.status, 0, `${ocSessionCommit.stdout}\n${ocSessionCommit.stderr}`);
  const ocSessionBody = gitRun(wtDir, ['log', '-1', '--pretty=%B'], baseEnv).stdout;
  assert.match(ocSessionBody, /^Assisted-by: opencode:synthetic-opencode-model$/m);
  assert.match(ocSessionBody, new RegExp(`^Agent-Session: ${OPENCODE_ROOT}$`, 'm'));
  assert.match(ocSessionBody, /harness=opencode\/2\.0\.0; model=synthetic-opencode-model; env=local; os=[^;]+; role=session; self=harness,model$/m);
  assert.equal(runCli(['check-commit', 'HEAD', '--bots', botsFilePath], wtDir, baseEnv).status, 0, 'check-commit must accept OpenCode session commit');

  // 2d. Synthetic OpenCode subagent commit via real lefthook + check-commit validation
  fs.writeFileSync(path.join(wtDir, 'oc-subagent.txt'), 'opencode subagent\n', 'utf8');
  assert.equal(gitRun(wtDir, ['add', 'oc-subagent.txt'], baseEnv).status, 0);
  const ocSubCommit = gitRun(
    wtDir,
    ['commit', '-m', 'feat: opencode subagent commit via lefthook'],
    lefthookIsolatedEnv(homeDir, {
      OPENCODE_SESSION_ID: OPENCODE_CHILD,
      VIEWSESH_AGENT_HARNESS: 'opencode/2.0.0',
      VIEWSESH_AGENT_MODEL: 'synthetic-opencode-model',
      VIEWSESH_AGENT_ROLE: 'subagent',
      VIEWSESH_AGENT_SESSION: OPENCODE_ROOT,
    }),
  );
  assert.equal(ocSubCommit.status, 0, `${ocSubCommit.stdout}\n${ocSubCommit.stderr}`);
  const ocSubBody = gitRun(wtDir, ['log', '-1', '--pretty=%B'], baseEnv).stdout;
  assert.match(ocSubBody, new RegExp(`^Agent-Session: ${OPENCODE_ROOT}$`, 'm'));
  assert.match(ocSubBody, new RegExp(`role=subagent; agent=${OPENCODE_CHILD};`));
  assert.equal(runCli(['check-commit', 'HEAD', '--bots', botsFilePath], wtDir, baseEnv).status, 0, 'check-commit must accept OpenCode subagent commit');

  // 2e. CRLF commit message via git commit -F
  const crlfMsgPath = path.join(top, 'crlf commit msg.txt');
  fs.writeFileSync(crlfMsgPath, 'feat: crlf commit via lefthook\r\n\r\nBody line.\r\n', 'utf8');
  fs.writeFileSync(path.join(wtDir, 'crlf.txt'), 'crlf\n', 'utf8');
  assert.equal(gitRun(wtDir, ['add', 'crlf.txt'], baseEnv).status, 0);
  const crlfCommit = gitRun(
    wtDir,
    ['commit', '-F', crlfMsgPath],
    lefthookIsolatedEnv(homeDir, {
      OPENCODE_SESSION_ID: OPENCODE_ROOT,
      VIEWSESH_AGENT_HARNESS: 'opencode/2.0.0',
      VIEWSESH_AGENT_MODEL: 'synthetic-opencode-model',
    }),
  );
  assert.equal(crlfCommit.status, 0, `${crlfCommit.stdout}\n${crlfCommit.stderr}`);
  assert.match(gitRun(wtDir, ['log', '-1', '--pretty=%B'], baseEnv).stdout, /harness=opencode\/2\.0\.0/);

  // 2f. Simulated env-var parity across Codex, Claude Code, and Cursor agent CLI 2.x
  for (const [label, extra, expectedHarness] of [
    ['codex', { CODEX_THREAD_ID: CODEX_SESSION, VIEWSESH_AGENT_HARNESS: 'codex/0.119.0', VIEWSESH_AGENT_MODEL: 'synthetic-codex-model' }, 'codex/0.119.0'],
    [
      'claude-code',
      {
        CLAUDECODE: '1',
        VIEWSESH_AGENT_HARNESS: 'claude-code/2.1.339',
        VIEWSESH_AGENT_MODEL: 'synthetic-claude-model',
        VIEWSESH_AGENT_SESSION: CLAUDE_SESSION,
      },
      'claude-code/2.1.339',
    ],
    [
      'cursor-cli',
      { CURSOR_CLI: '1', VIEWSESH_AGENT_HARNESS: 'cursor-cli/2.1.0', VIEWSESH_AGENT_MODEL: 'synthetic-cursor-model', VIEWSESH_AGENT_SESSION: CLAUDE_SESSION },
      'cursor-cli/2.1.0',
    ],
  ] as const) {
    fs.writeFileSync(path.join(wtDir, `${label}.txt`), `${label}\n`, 'utf8');
    assert.equal(gitRun(wtDir, ['add', `${label}.txt`], baseEnv).status, 0);
    const r = gitRun(wtDir, ['commit', '-m', `feat: ${label} parity commit`], lefthookIsolatedEnv(homeDir, { ...extra }));
    assert.equal(r.status, 0, `${label}: ${r.stdout}\n${r.stderr}`);
    assert.ok(gitRun(wtDir, ['log', '-1', '--pretty=%B'], baseEnv).stdout.includes(`harness=${expectedHarness}`));
    assert.equal(runCli(['check-commit', 'HEAD', '--bots', botsFilePath], wtDir, baseEnv).status, 0, `${label} check-commit`);
  }

  // 2g. Missing-field OpenCode commit is rejected naming REQ-HRN-109, #431, and POSIX/PowerShell OPENCODE_SESSION_ID clearing
  fs.writeFileSync(path.join(wtDir, 'missing.txt'), 'missing\n', 'utf8');
  assert.equal(gitRun(wtDir, ['add', 'missing.txt'], baseEnv).status, 0);
  const missingOc = gitRun(wtDir, ['commit', '-m', 'feat: opencode missing fields'], lefthookIsolatedEnv(homeDir, { OPENCODE_SESSION_ID: OPENCODE_ROOT }));
  assert.notEqual(missingOc.status, 0, 'OpenCode commit missing harness/model must fail');
  const missingDiag = `${missingOc.stdout}\n${missingOc.stderr}`;
  assert.match(missingDiag, /REQ-HRN-109/);
  assert.match(missingDiag, /#431/);
  assert.match(missingDiag, /unset OPENCODE_SESSION_ID/);
  assert.match(missingDiag, /Remove-Item Env:OPENCODE_SESSION_ID/);

  // 2h. Human commit with OPENCODE_SESSION_ID cleared passes untouched
  const humanClean = gitRun(
    wtDir,
    ['-c', `user.email=${HUMAN_EMAIL}`, '-c', 'user.name=Pat Doe', 'commit', '-s', '-m', 'fix: human commit with cleared env'],
    baseEnv,
  );
  assert.equal(humanClean.status, 0, `${humanClean.stdout}\n${humanClean.stderr}`);
  const humanCleanBody = gitRun(wtDir, ['log', '-1', '--pretty=%B'], baseEnv).stdout;
  assert.match(humanCleanBody, new RegExp(`Signed-off-by: Pat Doe <${HUMAN_EMAIL}>`));
  assert.doesNotMatch(humanCleanBody, /Agent-Attestation:/);

  // 2i. Human commit with inherited OPENCODE_SESSION_ID fails REQ-HRN-020, then succeeds with real pinned lefthook LEFTHOOK_EXCLUDE=attest bypass
  fs.writeFileSync(path.join(wtDir, 'human-bypass.txt'), 'bypass\n', 'utf8');
  assert.equal(gitRun(wtDir, ['add', 'human-bypass.txt'], baseEnv).status, 0);
  const blockedHuman = gitRun(
    wtDir,
    ['-c', `user.email=${HUMAN_EMAIL}`, '-c', 'user.name=Pat Doe', 'commit', '-s', '-m', 'fix: human in inherited opencode shell'],
    lefthookIsolatedEnv(homeDir, { OPENCODE_SESSION_ID: OPENCODE_ROOT }),
  );
  assert.notEqual(blockedHuman.status, 0, 'human git commit -s with inherited OPENCODE_SESSION_ID must fail REQ-HRN-020');
  assert.match(`${blockedHuman.stdout}\n${blockedHuman.stderr}`, /REQ-HRN-020/);
  assert.match(`${blockedHuman.stdout}\n${blockedHuman.stderr}`, /LEFTHOOK_EXCLUDE=attest/);

  const excludedHuman = gitRun(
    wtDir,
    ['-c', `user.email=${HUMAN_EMAIL}`, '-c', 'user.name=Pat Doe', 'commit', '-s', '-m', 'fix: human with LEFTHOOK_EXCLUDE=attest'],
    lefthookIsolatedEnv(homeDir, { OPENCODE_SESSION_ID: OPENCODE_ROOT, LEFTHOOK_EXCLUDE: 'attest' }),
  );
  assert.equal(excludedHuman.status, 0, `LEFTHOOK_EXCLUDE=attest must bypass attest job via real lefthook:\n${excludedHuman.stdout}\n${excludedHuman.stderr}`);
  const excludedBody = gitRun(wtDir, ['log', '-1', '--pretty=%B'], baseEnv).stdout;
  assert.match(excludedBody, new RegExp(`Signed-off-by: Pat Doe <${HUMAN_EMAIL}>`));
  assert.doesNotMatch(excludedBody, /Agent-Attestation:/);

  // 2j. Unattested info@nobul.tech commit without harness marker is rejected naming REQ-HRN-021
  fs.writeFileSync(path.join(wtDir, 'unattested.txt'), 'bad\n', 'utf8');
  assert.equal(gitRun(wtDir, ['add', 'unattested.txt'], baseEnv).status, 0);
  const unattested = gitRun(wtDir, ['commit', '-m', 'feat: unattested agent'], baseEnv);
  assert.notEqual(unattested.status, 0);
  assert.match(`${unattested.stdout}\n${unattested.stderr}`, /REQ-HRN-021/);
});

type AtomicWriteDepsForTest = {
  writeFileSync?: (filePath: string, data: string, options: { encoding: 'utf8'; flag: 'wx' }) => void;
  renameSync?: (oldPath: string, newPath: string) => void;
  unlinkSync?: (filePath: string) => void;
  platform?: NodeJS.Platform;
  sleepMs?: (ms: number) => void;
};

type AttestIoWithAtomicDeps = AttestIo & {
  atomicWriteDeps?: AtomicWriteDepsForTest;
};

test('REQ-HRN-109 atomicWriteFile uses flag wx, retries transient Windows rename errors within 500 ms, and unlinks temp file on exhaustion exiting 3', (t) => {
  const dir = tempDir(t, 'viewsesh-req-hrn-109-atomic-deps-');
  const callAtomicWrite = atomicWriteFile as (filePath: string, data: string, deps?: AtomicWriteDepsForTest) => void;
  const errno = (code: string): NodeJS.ErrnoException => Object.assign(new Error(`simulated ${code}`), { code });

  // (a) Normal call passes { encoding: 'utf8', flag: 'wx' } on a temp path in path.dirname(target), then renameSync(tmpPath, target) once, 0 sleeps, 0 unlinks
  const targetA = path.join(dir, 'COMMIT_EDITMSG_A');
  const writesA: Array<{ filePath: string; data: string; options: { encoding: 'utf8'; flag: 'wx' } }> = [];
  const renamesA: Array<{ oldPath: string; newPath: string }> = [];
  const unlinksA: string[] = [];
  const sleepsA: number[] = [];
  callAtomicWrite(targetA, 'feat: atomic normal\n', {
    writeFileSync: (filePath, data, options) => writesA.push({ filePath, data, options }),
    renameSync: (oldPath, newPath) => renamesA.push({ oldPath, newPath }),
    unlinkSync: (filePath) => unlinksA.push(filePath),
    platform: 'darwin',
    sleepMs: (ms) => sleepsA.push(ms),
  });
  assert.equal(writesA.length, 1, 'atomicWriteFile must invoke writeFileSync once');
  assert.equal(path.dirname(writesA[0].filePath), dir, 'temp file must live in target directory');
  assert.notEqual(writesA[0].filePath, targetA, 'temp file path must differ from target');
  assert.equal(writesA[0].data, 'feat: atomic normal\n');
  assert.deepEqual(writesA[0].options, { encoding: 'utf8', flag: 'wx' });
  assert.deepEqual(renamesA, [{ oldPath: writesA[0].filePath, newPath: targetA }]);
  assert.deepEqual(sleepsA, []);
  assert.deepEqual(unlinksA, []);

  // (b) Simulated win32: renameSync throws EPERM, EACCES, EBUSY on attempts 1-3 then succeeds on attempt 4
  const targetB = path.join(dir, 'COMMIT_EDITMSG_B');
  const transientCodes = ['EPERM', 'EACCES', 'EBUSY'];
  let writtenTmpB = '';
  let renameCallsB = 0;
  const sleepsB: number[] = [];
  const unlinksB: string[] = [];
  callAtomicWrite(targetB, 'feat: atomic win32 retry recover\n', {
    writeFileSync: (filePath) => {
      writtenTmpB = filePath;
    },
    renameSync: () => {
      renameCallsB += 1;
      if (renameCallsB <= transientCodes.length) throw errno(transientCodes[renameCallsB - 1]);
    },
    unlinkSync: (filePath) => unlinksB.push(filePath),
    platform: 'win32',
    sleepMs: (ms) => sleepsB.push(ms),
  });
  assert.ok(writtenTmpB !== '', 'win32 recovery must write temp file');
  assert.equal(renameCallsB, 4, 'win32 must succeed on attempt 4 after 3 transient errors');
  assert.equal(sleepsB.length, 3, 'win32 must sleep once per retry');
  assert.ok(
    sleepsB.every((ms) => ms > 0),
    `every retry sleep must be positive: ${JSON.stringify(sleepsB)}`,
  );
  assert.ok(sleepsB.reduce((sum, ms) => sum + ms, 0) <= 500, `total retry backoff must stay <= 500 ms: ${JSON.stringify(sleepsB)}`);
  assert.deepEqual(unlinksB, [], 'successful retry must not unlink temp file');

  // (c) Simulated win32: renameSync always throws EBUSY -> 6 rename attempts (1 + 5 retries), 5 sleeps <= 500 ms, throws EBUSY, unlinks exact tmpPath
  const targetC = path.join(dir, 'COMMIT_EDITMSG_C');
  let writtenTmpC = '';
  let renameCallsC = 0;
  const sleepsC: number[] = [];
  const unlinksC: string[] = [];
  assert.throws(
    () => {
      callAtomicWrite(targetC, 'feat: atomic win32 exhaust\n', {
        writeFileSync: (filePath) => {
          writtenTmpC = filePath;
        },
        renameSync: () => {
          renameCallsC += 1;
          throw errno('EBUSY');
        },
        unlinkSync: (filePath) => unlinksC.push(filePath),
        platform: 'win32',
        sleepMs: (ms) => sleepsC.push(ms),
      });
    },
    (err: unknown) => (err as { code?: unknown } | null)?.code === 'EBUSY',
  );
  assert.equal(renameCallsC, 6, 'win32 retry exhaustion must attempt rename 6 times (initial + 5 retries)');
  assert.equal(sleepsC.length, 5, 'win32 retry exhaustion must sleep 5 times');
  assert.ok(sleepsC.reduce((sum, ms) => sum + ms, 0) <= 500, `total exhaustion backoff must stay <= 500 ms: ${JSON.stringify(sleepsC)}`);
  assert.ok(writtenTmpC !== '', 'writeFileSync must record temp file path');
  assert.deepEqual(unlinksC, [writtenTmpC], 'exhaustion must unlink exact written temp file once');

  // (d) Simulated darwin: renameSync throws EPERM on attempt 1 -> no retry (1 rename call, 0 sleeps), unlinks tmpPath, rethrows
  const targetD = path.join(dir, 'COMMIT_EDITMSG_D');
  let writtenTmpD = '';
  let renameCallsD = 0;
  const sleepsD: number[] = [];
  const unlinksD: string[] = [];
  assert.throws(
    () => {
      callAtomicWrite(targetD, 'feat: atomic darwin no retry\n', {
        writeFileSync: (filePath) => {
          writtenTmpD = filePath;
        },
        renameSync: () => {
          renameCallsD += 1;
          throw errno('EPERM');
        },
        unlinkSync: (filePath) => unlinksD.push(filePath),
        platform: 'darwin',
        sleepMs: (ms) => sleepsD.push(ms),
      });
    },
    (err: unknown) => (err as { code?: unknown } | null)?.code === 'EPERM',
  );
  assert.equal(renameCallsD, 1, 'darwin must not retry EPERM rename errors');
  assert.deepEqual(sleepsD, [], 'darwin must record zero sleeps');
  assert.deepEqual(unlinksD, [writtenTmpD], 'darwin rename failure must unlink temp file once');

  // (e) End-to-end via runCommitMsg with useRealFs: true and atomicWriteDeps on io
  const e2eDir = path.join(dir, 'e2e');
  const gitCommonDir = path.join(dir, '.git');
  fs.mkdirSync(e2eDir, { recursive: true });
  fs.mkdirSync(gitCommonDir, { recursive: true });
  const e2eFile = path.join(e2eDir, 'COMMIT_EDITMSG');
  const originalText = 'feat: keep intact on atomic retry exhaustion\n';
  fs.writeFileSync(e2eFile, originalText, 'utf8');

  const e2eWrites: string[] = [];
  const e2eUnlinks: string[] = [];
  const e2eSleeps: number[] = [];
  let e2eRenames = 0;
  const baseRun = makeFakeGitIo(
    dir,
    gitCommonDir,
    isolatedEnv(dir, {
      OPENCODE_SESSION_ID: OPENCODE_ROOT,
      VIEWSESH_AGENT_HARNESS: 'opencode/2.0.0',
      VIEWSESH_AGENT_MODEL: 'synthetic-opencode-model',
    }),
  );
  const e2eIo: AttestIoWithAtomicDeps = {
    ...baseRun.io,
    useRealFs: true,
    atomicWriteDeps: {
      writeFileSync: (filePath, data, options) => {
        e2eWrites.push(filePath);
        fs.writeFileSync(filePath, data, options);
      },
      renameSync: () => {
        e2eRenames += 1;
        throw errno('EBUSY');
      },
      unlinkSync: (filePath) => {
        e2eUnlinks.push(filePath);
        fs.unlinkSync(filePath);
      },
      platform: 'win32',
      sleepMs: (ms) => e2eSleeps.push(ms),
    },
  };
  const exitCode = runCommitMsg([e2eFile], e2eIo);
  assert.equal(exitCode, 3, `expected exit 3 on atomic rename retry exhaustion: stderr=${baseRun.err.join('\n')}`);
  assert.match(baseRun.err.join('\n'), /cannot write commit message file.*D40ff-008/);
  assert.equal(e2eRenames, 6, 'end-to-end win32 rename exhaustion must attempt 6 renames');
  assert.equal(e2eSleeps.length, 5, 'end-to-end win32 rename exhaustion must sleep 5 times');
  assert.ok(e2eSleeps.reduce((sum, ms) => sum + ms, 0) <= 500);
  assert.equal(e2eWrites.length, 1, 'end-to-end must create one temp file');
  assert.deepEqual(e2eUnlinks, [e2eWrites[0]], 'end-to-end must unlink the created temp file');
  assert.deepEqual(fs.readdirSync(e2eDir), ['COMMIT_EDITMSG'], 'no orphan temp file may remain on disk');
  assert.equal(fs.readFileSync(e2eFile, 'utf8'), originalText, 'real target file on disk must stay untouched');
});

test('REQ-HRN-109 reports REQ-HRN-071 warnings and D40ff-008 actionable diagnostics across Branches 1 to 4 validators', (t) => {
  const dir = tempDir(t, 'viewsesh-req-hrn-109-diagnostics-');
  const gitCommonDir = path.join(dir, '.git');
  writeSessionFile(gitCommonDir, ROOT_SESSION, { modelName: 'synthetic-model-medium' });
  const orig = 'feat: validator diagnostics check\n';
  const privacyEmail = `pat${AT}example.invalid`;
  const over129 = 'a'.repeat(129);
  const codexThreadId = '019d96f9-a8b1-7f43-8a11-000000000099';
  let seq = 0;
  const runCase = (envExtra: Record<string, string>, content = orig) => {
    seq += 1;
    const f = path.join(dir, `case-${seq}.txt`);
    fs.writeFileSync(f, content, 'utf8');
    const r = makeFakeGitIo(dir, gitCommonDir, isolatedEnv(dir, envExtra));
    const status = runAttest(['commit-msg', f], r.io);
    return { status, out: r.out.join('\n'), err: r.err.join('\n'), text: fs.readFileSync(f, 'utf8') };
  };

  // (a) Step 7d Branch 1 (ANTIGRAVITY_AGENT=1, ANTIGRAVITY_LS_VERSION=hub-2.43.1, valid session file) + conflicting VIEWSESH_AGENT_HARNESS=opencode/2.0.0
  const b1Conflict = runCase({
    ANTIGRAVITY_AGENT: '1',
    ANTIGRAVITY_LS_VERSION: 'hub-2.43.1',
    ANTIGRAVITY_CONVERSATION_ID: ROOT_SESSION,
    VIEWSESH_AGENT_HARNESS: 'opencode/2.0.0',
  });
  assert.equal(b1Conflict.status, 0, b1Conflict.err);
  assert.match(b1Conflict.err, /REQ-HRN-071/);
  assert.match(b1Conflict.err, /VIEWSESH_AGENT_HARNESS/);
  assert.match(b1Conflict.err, /ANTIGRAVITY_AGENT/);
  assert.match(b1Conflict.err, /unset VIEWSESH_AGENT_HARNESS/);
  assert.match(b1Conflict.err, /Remove-Item Env:VIEWSESH_AGENT_HARNESS/);
  assert.equal(b1Conflict.err.includes('opencode/2.0.0'), false, `Step 7d warning must not echo raw opencode/2.0.0: ${b1Conflict.err}`);
  assert.match(b1Conflict.text, /harness=antigravity-app\/2\.43\.1/);

  // (b) Step 7d Branch 2 (CODEX_THREAD_ID, valid VIEWSESH_AGENT_MODEL) + conflicting VIEWSESH_AGENT_HARNESS=opencode/2.0.0
  // codex.ts rejects non-codex VIEWSESH_AGENT_HARNESS (requiring codex/<version>), so Step 7d emits REQ-HRN-071 warning and Branch 2 exits 1 untouched.
  const b2Conflict = runCase({
    CODEX_THREAD_ID: codexThreadId,
    VIEWSESH_AGENT_HARNESS: 'opencode/2.0.0',
    VIEWSESH_AGENT_MODEL: 'synthetic-codex-model',
  });
  assert.equal(b2Conflict.status, 1, `codex.ts requires codex/<version> harness: ${b2Conflict.err}`);
  assert.equal(b2Conflict.text, orig);
  assert.match(b2Conflict.err, /REQ-HRN-071/);
  assert.match(b2Conflict.err, /VIEWSESH_AGENT_HARNESS/);
  assert.match(b2Conflict.err, /CODEX_THREAD_ID/);
  assert.match(b2Conflict.err, /unset VIEWSESH_AGENT_HARNESS/);
  assert.match(b2Conflict.err, /Remove-Item Env:VIEWSESH_AGENT_HARNESS/);
  assert.match(b2Conflict.err, /REQ-HRN-109/);
  assert.match(b2Conflict.err, /D40ff-008/);
  assert.equal(b2Conflict.err.includes('opencode/2.0.0'), false, `Branch 2 conflict diagnostics must not echo raw opencode/2.0.0: ${b2Conflict.err}`);

  // (c) Step 7d Branch 1 (ANTIGRAVITY_AGENT=1, NO ANTIGRAVITY_LS_VERSION, valid session file) + conflicting VIEWSESH_AGENT_HARNESS=opencode/2.0.0
  const b1NoLsConflict = runCase({
    ANTIGRAVITY_AGENT: '1',
    ANTIGRAVITY_CONVERSATION_ID: ROOT_SESSION,
    VIEWSESH_AGENT_HARNESS: 'opencode/2.0.0',
  });
  assert.equal(b1NoLsConflict.status, 1, `Branch 1 without LS version must reject non-Antigravity harness: ${b1NoLsConflict.err}`);
  assert.equal(b1NoLsConflict.text, orig, 'file must stay untouched when Branch 1 rejects non-Antigravity harness');
  assert.equal(b1NoLsConflict.text.includes('harness=opencode/2.0.0'), false);
  assert.match(b1NoLsConflict.err, /REQ-HRN-071/);
  assert.match(b1NoLsConflict.err, /VIEWSESH_AGENT_HARNESS/);
  assert.match(b1NoLsConflict.err, /D40ff-008/);

  // (d) Branch 4 formatGenericTrailers validators
  const b4Base = {
    CLAUDECODE: '1',
    VIEWSESH_AGENT_HARNESS: 'claude-code/2.1.339',
    VIEWSESH_AGENT_MODEL: 'synthetic-claude-model',
    VIEWSESH_AGENT_SESSION: CLAUDE_SESSION,
  };

  for (const [varName, extra] of [
    ['VIEWSESH_AGENT_EFFORT', { VIEWSESH_AGENT_EFFORT: 'bad space' }],
    ['VIEWSESH_AGENT_MODE', { VIEWSESH_AGENT_MODE: 'bad space' }],
    ['VIEWSESH_AGENT_AGENT', { VIEWSESH_AGENT_ROLE: 'subagent', VIEWSESH_AGENT_AGENT: 'bad space' }],
  ] as const) {
    const r = runCase({ ...b4Base, ...extra });
    assert.equal(r.status, 1, `Branch 4 invalid ${varName} must exit 1`);
    assert.equal(r.text, orig);
    assert.match(r.err, /REQ-HRN-108/, `${varName}: ${r.err}`);
    assert.ok(r.err.includes(varName), `${varName} must be named: ${r.err}`);
    assert.match(r.err, new RegExp(`Fix or clear ${varName} and retry \\(D40ff-008\\)`), `${varName}: ${r.err}`);
  }

  for (const [varName, val] of [
    ['VIEWSESH_AGENT_ROLE', 'admin'],
    ['VIEWSESH_AGENT_ENV', 'prod'],
  ] as const) {
    const r = runCase({ ...b4Base, [varName]: val });
    assert.equal(r.status, 1, `Branch 4 invalid ${varName} must exit 1`);
    assert.equal(r.text, orig);
    assert.match(r.err, /REQ-HRN-109/, `${varName}: ${r.err}`);
    assert.ok(r.err.includes(varName), `${varName}: ${r.err}`);
    assert.match(r.err, /D40ff-008/, `${varName}: ${r.err}`);
  }

  for (const varName of ['VIEWSESH_AGENT_HARNESS', 'VIEWSESH_AGENT_MODEL', 'VIEWSESH_AGENT_EFFORT', 'VIEWSESH_AGENT_MODE', 'VIEWSESH_AGENT_AGENT'] as const) {
    const roleExtra: Record<string, string> = varName === 'VIEWSESH_AGENT_AGENT' ? { VIEWSESH_AGENT_ROLE: 'subagent' } : {};
    const pii = runCase({ ...b4Base, ...roleExtra, [varName]: privacyEmail });
    assert.equal(pii.status, 1, `Branch 4 privacy ${varName} must exit 1`);
    assert.equal(pii.text, orig);
    assert.match(pii.err, /REQ-HRN-108/, `${varName} privacy: ${pii.err}`);
    assert.ok(pii.err.includes(varName), `${varName} privacy: ${pii.err}`);
    assert.match(pii.err, /D40ff-008/, `${varName} privacy: ${pii.err}`);
    assert.match(pii.err, /\[redacted per REQ-HRN-024\]/, `${varName} privacy: ${pii.err}`);
    assert.equal(pii.err.includes(privacyEmail), false, `${varName} privacy must not echo email: ${pii.err}`);

    const overflow = runCase({ ...b4Base, ...roleExtra, [varName]: over129 });
    assert.equal(overflow.status, 1, `Branch 4 >128 ${varName} must exit 1`);
    assert.equal(overflow.text, orig);
    assert.match(overflow.err, /REQ-HRN-108/, `${varName} overflow: ${overflow.err}`);
    assert.ok(overflow.err.includes(varName), `${varName} overflow: ${overflow.err}`);
    assert.match(overflow.err, /D40ff-008/, `${varName} overflow: ${overflow.err}`);
  }

  const b4BadHarness = runCase({ ...b4Base, VIEWSESH_AGENT_HARNESS: 'unknown-tool/1.0' });
  assert.equal(b4BadHarness.status, 1);
  assert.equal(b4BadHarness.text, orig);
  assert.match(b4BadHarness.err, /REQ-HRN-108/);
  assert.match(b4BadHarness.err, /D40ff-008/);

  for (const badModel of ['auto', 'openai/gpt-5', '-bad'] as const) {
    const r = runCase({ ...b4Base, VIEWSESH_AGENT_MODEL: badModel });
    assert.equal(r.status, 1, `Branch 4 bad model ${badModel} must exit 1`);
    assert.equal(r.text, orig);
    assert.match(r.err, /REQ-HRN-108/, `${badModel}: ${r.err}`);
    assert.match(r.err, /D40ff-008/, `${badModel}: ${r.err}`);
  }

  // (e) Branch 2 (codex): VIEWSESH_AGENT_AGENT set when role !== subagent
  const b2StrayAgent = runCase({
    CODEX_THREAD_ID: codexThreadId,
    VIEWSESH_AGENT_HARNESS: 'codex/0.119.0',
    VIEWSESH_AGENT_MODEL: 'synthetic-codex-model',
    VIEWSESH_AGENT_AGENT: 'stray-codex-agent',
  });
  assert.equal(b2StrayAgent.status, 1);
  assert.equal(b2StrayAgent.text, orig);
  assert.match(b2StrayAgent.err, /REQ-HRN-109/);
  assert.match(b2StrayAgent.err, /VIEWSESH_AGENT_AGENT/);
  assert.match(b2StrayAgent.err, /D40ff-008/);

  // (f) Branch 3 (opencode) validators
  const b3Base = {
    OPENCODE_SESSION_ID: OPENCODE_ROOT,
    VIEWSESH_AGENT_HARNESS: 'opencode/2.0.0',
    VIEWSESH_AGENT_MODEL: 'synthetic-opencode-model',
  };

  for (const [varName, val] of [
    ['VIEWSESH_AGENT_ROLE', 'owner'],
    ['VIEWSESH_AGENT_ENV', 'staging'],
  ] as const) {
    const r = runCase({ ...b3Base, [varName]: val });
    assert.equal(r.status, 1, `Branch 3 invalid ${varName} must exit 1`);
    assert.equal(r.text, orig);
    assert.match(r.err, /REQ-HRN-109/, `${varName}: ${r.err}`);
    assert.ok(r.err.includes(varName), `${varName}: ${r.err}`);
    assert.match(r.err, /D40ff-008/, `${varName}: ${r.err}`);
  }

  for (const varName of ['VIEWSESH_AGENT_HARNESS', 'VIEWSESH_AGENT_MODEL', 'VIEWSESH_AGENT_EFFORT', 'VIEWSESH_AGENT_MODE', 'VIEWSESH_AGENT_AGENT'] as const) {
    const roleExtra: Record<string, string> = varName === 'VIEWSESH_AGENT_AGENT' ? { VIEWSESH_AGENT_ROLE: 'subagent' } : {};
    const pii = runCase({ ...b3Base, ...roleExtra, [varName]: privacyEmail });
    assert.equal(pii.status, 1, `Branch 3 privacy ${varName} must exit 1`);
    assert.equal(pii.text, orig);
    assert.match(pii.err, /REQ-HRN-108.*REQ-HRN-024/, `${varName} privacy: ${pii.err}`);
    assert.match(pii.err, /\[redacted per REQ-HRN-024\]/, `${varName} privacy: ${pii.err}`);
    assert.equal(pii.err.includes(privacyEmail), false, `${varName} privacy must not echo email: ${pii.err}`);
    assert.match(pii.err, /D40ff-008/, `${varName} privacy: ${pii.err}`);
  }

  for (const varName of ['VIEWSESH_AGENT_EFFORT', 'VIEWSESH_AGENT_MODE', 'VIEWSESH_AGENT_AGENT'] as const) {
    const roleExtra: Record<string, string> = varName === 'VIEWSESH_AGENT_AGENT' ? { VIEWSESH_AGENT_ROLE: 'subagent' } : {};
    for (const badVal of [over129, 'bad space'] as const) {
      const r = runCase({ ...b3Base, ...roleExtra, [varName]: badVal });
      assert.equal(r.status, 1, `Branch 3 bad ${varName} (${badVal.length} chars) must exit 1`);
      assert.equal(r.text, orig);
      assert.match(r.err, /REQ-HRN-108/, `${varName}: ${r.err}`);
      assert.ok(r.err.includes(varName), `${varName}: ${r.err}`);
      assert.match(r.err, /Fix or clear/, `${varName}: ${r.err}`);
      assert.match(r.err, /D40ff-008/, `${varName}: ${r.err}`);
    }
  }

  const collisionSession = 'ses_OpencodeCollision0001';
  const b3Collision = runCase({
    OPENCODE_SESSION_ID: collisionSession,
    VIEWSESH_AGENT_HARNESS: 'opencode/2.0.0',
    VIEWSESH_AGENT_MODEL: 'synthetic-opencode-model',
    VIEWSESH_AGENT_ROLE: 'subagent',
    VIEWSESH_AGENT_AGENT: collisionSession.toUpperCase(),
  });
  assert.equal(b3Collision.status, 1, 'Branch 3 subagent agent == Agent-Session collision must exit 1');
  assert.equal(b3Collision.text, orig);
  assert.match(b3Collision.err, /REQ-HRN-108/);
  assert.equal(
    b3Collision.err.toLowerCase().includes(collisionSession.toLowerCase()),
    false,
    `Branch 3 collision diagnostic must not echo raw session ID: ${b3Collision.err}`,
  );

  // (g) Step 4 pre-existing Agent-Attestation paired with empty Agent-Session:
  for (const emptyLine of ['Agent-Session: ', 'Agent-Session:    '] as const) {
    const msg = [
      'feat: empty pre-existing session trailer',
      '',
      'Assisted-by: opencode:synthetic-model',
      emptyLine,
      'Agent-Attestation: v=1; harness=opencode/2.0.0; model=synthetic-model; env=local; os=darwin-arm64; role=session',
      '',
    ].join('\n');
    const r = runCase({}, msg);
    assert.equal(r.status, 1, `Step 4 must reject empty ${JSON.stringify(emptyLine)}`);
    assert.equal(r.text, msg);
    assert.match(r.err, /REQ-HRN-018|REQ-HRN-109/, r.err);
    assert.match(r.err, /Agent-Session/, r.err);
    assert.match(r.err, /D40ff-008/, r.err);
  }
});

type PrependEnvPath = (env: NodeJS.ProcessEnv, dir: string, delimiter?: string) => NodeJS.ProcessEnv;

test('REQ-HRN-109 prependEnvPath preserves Windows mixed-case Path without duplicate PATH shadowing on cleanGitEnv clones', async () => {
  const mod = (await import('../src/agy-hook.ts')) as { prependEnvPath?: PrependEnvPath };
  assert.equal(typeof mod.prependEnvPath, 'function', 'tools/agent-hooks/src/agy-hook.ts must export prependEnvPath(env, dir, delimiter?)');
  const prepend = mod.prependEnvPath!;
  const pathKeys = (env: NodeJS.ProcessEnv): string[] => Object.keys(env).filter((k) => /^path$/i.test(k));

  // 1. Windows mixed-case Path preservation on a cleanGitEnv clone
  const winBase = cleanGitEnv({
    GIT_DIR: 'D:\\repo\\.git',
    Path: 'C:\\Program Files\\Git\\cmd;C:\\Windows\\System32',
    USERPROFILE: 'C:\\Users\\fixture-user',
  });
  const winUpdated = prepend(winBase, 'D:\\repo\\node_modules\\.bin', ';');
  assert.equal(winUpdated.Path, 'D:\\repo\\node_modules\\.bin;C:\\Program Files\\Git\\cmd;C:\\Windows\\System32');
  assert.equal(Object.hasOwn(winUpdated, 'PATH'), false, 'must not create a duplicate uppercase PATH key alongside Windows Path');
  assert.deepEqual(pathKeys(winUpdated), ['Path']);
  assert.equal(winUpdated.USERPROFILE, 'C:\\Users\\fixture-user');
  assert.equal(Object.hasOwn(winUpdated, 'GIT_DIR'), false);
  assert.equal(winBase.Path, 'C:\\Program Files\\Git\\cmd;C:\\Windows\\System32', 'must not mutate the input env object');

  // 2. Duplicate case-variant key consolidation (preserves all segments under the existing key)
  const dupBase: NodeJS.ProcessEnv = { Path: 'C:\\Git\\cmd', PATH: 'C:\\Tools', HOME: '/tmp/h' };
  const dupUpdated = prepend(dupBase, 'D:\\bin', ';');
  assert.equal(dupUpdated.Path, 'D:\\bin;C:\\Git\\cmd;C:\\Tools');
  assert.deepEqual(pathKeys(dupUpdated), ['Path']);
  assert.equal(Object.hasOwn(dupUpdated, 'PATH'), false);
  assert.equal(dupUpdated.HOME, '/tmp/h');
  assert.equal(dupBase.Path, 'C:\\Git\\cmd');
  assert.equal(dupBase.PATH, 'C:\\Tools');

  // 3. POSIX uppercase PATH preservation on a cleanGitEnv clone
  const posixBase = cleanGitEnv({
    GIT_INDEX_FILE: '/tmp/idx',
    PATH: '/usr/bin:/bin',
    HOME: '/tmp/h',
  });
  const posixUpdated = prepend(posixBase, '/repo/node_modules/.bin', ':');
  assert.equal(posixUpdated.PATH, '/repo/node_modules/.bin:/usr/bin:/bin');
  assert.deepEqual(pathKeys(posixUpdated), ['PATH']);
  assert.equal(Object.hasOwn(posixUpdated, 'GIT_INDEX_FILE'), false);
  assert.equal(posixUpdated.HOME, '/tmp/h');
  assert.equal(posixBase.PATH, '/usr/bin:/bin');

  // 4. Absent PATH/Path, empty Path, and empty dir edge cases
  const absentUpdated = prepend({ HOME: '/tmp/h' }, '/repo/node_modules/.bin', ':');
  assert.equal(absentUpdated.PATH, '/repo/node_modules/.bin');
  assert.deepEqual(pathKeys(absentUpdated), ['PATH']);
  assert.equal(absentUpdated.HOME, '/tmp/h');

  const emptyPathUpdated = prepend({ Path: '' }, 'D:\\bin', ';');
  assert.equal(emptyPathUpdated.Path, 'D:\\bin');
  assert.equal(Object.hasOwn(emptyPathUpdated, 'PATH'), false);
  assert.deepEqual(pathKeys(emptyPathUpdated), ['Path']);

  const emptyDirUpdated = prepend({ Path: 'C:\\Git\\cmd' }, '', ';');
  assert.equal(emptyDirUpdated.Path, 'C:\\Git\\cmd');
  assert.equal(Object.hasOwn(emptyDirUpdated, 'PATH'), false);
  assert.deepEqual(pathKeys(emptyDirUpdated), ['Path']);
});

test('REQ-HRN-109 REQ-HRN-108 REQ-HRN-020 REQ-HRN-071 commit-msg detects GROK_AGENT across Branch 4 trailers, missing-field recovery, Signed-off-by, raw env validation, multi-marker warnings, and real git commits', (t) => {
  const top = tempDir(t, 'viewsesh-req-hrn-109-grok-');
  const homeDir = path.join(top, 'isolated-home');
  const dir = path.join(top, 'unit');
  const gitCommonDir = path.join(dir, '.git');
  fs.mkdirSync(homeDir, { recursive: true });
  fs.mkdirSync(gitCommonDir, { recursive: true });
  const orig = 'feat: grok agent cli commit\n';

  // 1. GROK_AGENT=1 + valid VIEWSESH_AGENT_* appends valid cursor-cli trailers
  const okFile = path.join(dir, 'grok-ok.txt');
  fs.writeFileSync(okFile, orig, 'utf8');
  const okRun = makeFakeGitIo(
    dir,
    gitCommonDir,
    isolatedEnv(homeDir, {
      GROK_AGENT: '1',
      VIEWSESH_AGENT_HARNESS: 'cursor-cli/2.1.0',
      VIEWSESH_AGENT_MODEL: 'synthetic-cursor-model',
      VIEWSESH_AGENT_SESSION: CLAUDE_SESSION,
    }),
  );
  assert.equal(runAttest(['commit-msg', okFile], okRun.io), 0, okRun.err.join('\n'));
  const okText = fs.readFileSync(okFile, 'utf8');
  assert.match(okText, /^Assisted-by: cursor-cli:synthetic-cursor-model$/m);
  assert.match(okText, new RegExp(`^Agent-Session: ${CLAUDE_SESSION}$`, 'm'));
  assert.match(
    okText,
    /^Agent-Attestation: v=1; harness=cursor-cli\/2\.1\.0; model=synthetic-cursor-model; env=local; os=[^;]+; role=session; self=harness,model,session$/m,
  );

  // 2. GROK_AGENT=1 with missing VIEWSESH_AGENT_* exits 1 naming REQ-HRN-109 and GROK_AGENT POSIX/PowerShell clearing
  for (const [label, userEmail] of [
    ['agent-email', AGENT_EMAIL],
    ['human-email', HUMAN_EMAIL],
  ] as const) {
    const missingFile = path.join(dir, `grok-missing-${label}.txt`);
    fs.writeFileSync(missingFile, orig, 'utf8');
    const missingRun = makeFakeGitIo(dir, gitCommonDir, isolatedEnv(homeDir, { GROK_AGENT: '1' }), userEmail);
    assert.equal(runAttest(['commit-msg', missingFile], missingRun.io), 1, `${label}: GROK_AGENT=1 without VIEWSESH_AGENT_* must exit 1`);
    assert.equal(fs.readFileSync(missingFile, 'utf8'), orig, `${label}: file must stay untouched`);
    const missingErr = missingRun.err.join('\n');
    assert.match(missingErr, /REQ-HRN-109/, `${label}: ${missingErr}`);
    assert.match(missingErr, /VIEWSESH_AGENT_/, `${label}: ${missingErr}`);
    assert.match(missingErr, /unset GROK_AGENT/, `${label}: ${missingErr}`);
    assert.match(missingErr, /Remove-Item Env:GROK_AGENT/, `${label}: ${missingErr}`);
    assert.doesNotMatch(missingErr, /SessionStart/, `${label}: ${missingErr}`);
  }

  // 3. Step 7a Signed-off-by guard triggers for GROK_AGENT=1 alone naming REQ-HRN-020 and GROK_AGENT
  const dcoFile = path.join(dir, 'grok-dco.txt');
  const dcoMsg = `fix: human commit from inherited grok shell\n\nSigned-off-by: Pat Doe <${HUMAN_EMAIL}>\n`;
  fs.writeFileSync(dcoFile, dcoMsg, 'utf8');
  const dcoRun = makeFakeGitIo(dir, gitCommonDir, isolatedEnv(homeDir, { GROK_AGENT: '1' }), HUMAN_EMAIL);
  assert.equal(runAttest(['commit-msg', dcoFile], dcoRun.io), 1, 'GROK_AGENT=1 with Signed-off-by must exit 1 in Step 7a');
  assert.equal(fs.readFileSync(dcoFile, 'utf8'), dcoMsg, 'file must stay untouched on Step 7a rejection');
  const dcoErr = dcoRun.err.join('\n');
  assert.match(dcoErr, /REQ-HRN-020/, dcoErr);
  assert.match(dcoErr, /GROK_AGENT/, dcoErr);
  assert.match(dcoErr, /unset GROK_AGENT/, dcoErr);
  assert.match(dcoErr, /Remove-Item Env:GROK_AGENT/, dcoErr);
  assert.match(dcoErr, /LEFTHOOK_EXCLUDE=attest/, dcoErr);

  // 4. Step 7c pre-trim raw env validation rejects unsafe characters in GROK_AGENT under REQ-HRN-108
  for (const [idx, badVal] of ['1\u202ebidi', '1;role=session', '1\nInjected: yes'].entries()) {
    const rawFile = path.join(dir, `grok-raw-${idx}.txt`);
    fs.writeFileSync(rawFile, orig, 'utf8');
    const rawRun = makeFakeGitIo(
      dir,
      gitCommonDir,
      isolatedEnv(homeDir, {
        GROK_AGENT: badVal,
        VIEWSESH_AGENT_HARNESS: 'cursor-cli/2.1.0',
        VIEWSESH_AGENT_MODEL: 'synthetic-cursor-model',
        VIEWSESH_AGENT_SESSION: CLAUDE_SESSION,
      }),
    );
    assert.equal(runAttest(['commit-msg', rawFile], rawRun.io), 1, `bad GROK_AGENT ${idx} must exit 1`);
    assert.equal(fs.readFileSync(rawFile, 'utf8'), orig, `bad GROK_AGENT ${idx} must leave file untouched`);
    const rawErr = rawRun.err.join('\n');
    assert.match(rawErr, /REQ-HRN-108/, rawErr);
    assert.match(rawErr, /GROK_AGENT/, rawErr);
    assert.match(rawErr, /unset GROK_AGENT/, rawErr);
    assert.match(rawErr, /Remove-Item Env:GROK_AGENT/, rawErr);
    assert.equal(rawErr.includes('\u202e'), false, `diagnostics must not echo raw bidi char: ${rawErr}`);
  }

  // 5. Step 7d multi-marker warning when GROK_AGENT=1 is set alongside higher-precedence OPENCODE_SESSION_ID
  const multiFile = path.join(dir, 'grok-multi.txt');
  fs.writeFileSync(multiFile, orig, 'utf8');
  const multiRun = makeFakeGitIo(
    dir,
    gitCommonDir,
    isolatedEnv(homeDir, {
      OPENCODE_SESSION_ID: OPENCODE_ROOT,
      GROK_AGENT: '1',
      VIEWSESH_AGENT_HARNESS: 'opencode/2.0.0',
      VIEWSESH_AGENT_MODEL: 'synthetic-opencode-model',
    }),
  );
  assert.equal(runAttest(['commit-msg', multiFile], multiRun.io), 0, multiRun.err.join('\n'));
  assert.match(fs.readFileSync(multiFile, 'utf8'), /harness=opencode\/2\.0\.0/);
  const multiWarn = multiRun.err.join('\n');
  assert.match(multiWarn, /REQ-HRN-071/, multiWarn);
  assert.match(multiWarn, /OPENCODE_SESSION_ID/, multiWarn);
  assert.match(multiWarn, /GROK_AGENT/, multiWarn);
  assert.match(multiWarn, /unset GROK_AGENT/, multiWarn);
  assert.match(multiWarn, /Remove-Item Env:GROK_AGENT/, multiWarn);
  assert.equal(multiWarn.includes(OPENCODE_ROOT), false, `multi-marker warning must not echo raw OPENCODE_SESSION_ID: ${multiWarn}`);

  // 6. Real spawned CLI and real disposable git commit execution (REQ-HRN-070 Subject: default)
  const repoDir = path.join(top, 'grok-repo');
  fs.mkdirSync(repoDir, { recursive: true });
  const baseEnv = isolatedEnv(homeDir);
  assert.equal(gitRun(repoDir, ['init', '-q', '-b', 'main'], baseEnv).status, 0);
  assert.equal(gitRun(repoDir, ['config', 'user.name', 'Viewsesh Agent'], baseEnv).status, 0);
  assert.equal(gitRun(repoDir, ['config', 'user.email', AGENT_EMAIL], baseEnv).status, 0);
  assert.equal(gitRun(repoDir, ['config', 'commit.gpgsign', 'false'], baseEnv).status, 0);

  const nodeBin = process.execPath.replaceAll('\\', '/');
  const cliPosix = CLI.replaceAll('\\', '/');
  const shSingleQuote = (value: string): string => `'${value.replaceAll("'", "'\\''")}'`;
  const hookPath = path.join(repoDir, '.git', 'hooks', 'commit-msg');
  fs.writeFileSync(hookPath, `#!/bin/sh\nexec ${shSingleQuote(nodeBin)} ${shSingleQuote(cliPosix)} commit-msg "$1"\n`, { mode: 0o755 });

  // Spawned CLI missing-field recovery under GROK_AGENT=1
  const cliMsgFile = path.join(top, 'cli-grok-missing.txt');
  fs.writeFileSync(cliMsgFile, orig, 'utf8');
  const cliMissing = runCli(['commit-msg', cliMsgFile], repoDir, isolatedEnv(homeDir, { GROK_AGENT: '1' }));
  assert.equal(cliMissing.status, 1, `spawned CLI under GROK_AGENT=1 must exit 1: ${cliMissing.stdout}\n${cliMissing.stderr}`);
  assert.match(cliMissing.stderr, /REQ-HRN-109/);
  assert.match(cliMissing.stderr, /unset GROK_AGENT/);

  // Real git commit with GROK_AGENT=1 + valid VIEWSESH_AGENT_* passes commit-msg and check-commit
  const botsFilePath = path.join(ROOT, '.github', 'bot-authors.json');
  fs.writeFileSync(path.join(repoDir, 'grok.txt'), 'grok\n', 'utf8');
  assert.equal(gitRun(repoDir, ['add', 'grok.txt'], baseEnv).status, 0);
  const grokCommit = gitRun(
    repoDir,
    ['commit', '-m', 'feat: real git commit under GROK_AGENT'],
    isolatedEnv(homeDir, {
      GROK_AGENT: '1',
      VIEWSESH_AGENT_HARNESS: 'cursor-cli/2.1.0',
      VIEWSESH_AGENT_MODEL: 'synthetic-cursor-model',
      VIEWSESH_AGENT_SESSION: CLAUDE_SESSION,
    }),
  );
  assert.equal(grokCommit.status, 0, `${grokCommit.stdout}\n${grokCommit.stderr}`);
  const committedBody = gitRun(repoDir, ['log', '-1', '--pretty=%B'], baseEnv).stdout;
  assert.match(committedBody, /Assisted-by: cursor-cli:synthetic-cursor-model/);
  assert.match(committedBody, new RegExp(`Agent-Session: ${CLAUDE_SESSION}`));
  assert.equal(runCli(['check-commit', 'HEAD', '--bots', botsFilePath], repoDir, baseEnv).status, 0);

  // Real git commit -s under HUMAN_EMAIL with inherited GROK_AGENT=1 fails REQ-HRN-020 naming GROK_AGENT
  fs.writeFileSync(path.join(repoDir, 'human-dco.txt'), 'dco\n', 'utf8');
  assert.equal(gitRun(repoDir, ['add', 'human-dco.txt'], baseEnv).status, 0);
  const blockedHuman = gitRun(
    repoDir,
    ['-c', `user.email=${HUMAN_EMAIL}`, '-c', 'user.name=Pat Doe', 'commit', '-s', '-m', 'fix: human commit under inherited GROK_AGENT'],
    isolatedEnv(homeDir, { GROK_AGENT: '1' }),
  );
  assert.notEqual(blockedHuman.status, 0, 'human git commit -s under inherited GROK_AGENT=1 must fail');
  const blockedDiag = `${blockedHuman.stdout}\n${blockedHuman.stderr}`;
  assert.match(blockedDiag, /REQ-HRN-020/);
  assert.match(blockedDiag, /GROK_AGENT/);
});
