// RED tests for RFC-0007 v1.9 REQ-HRN-106 (#161, D8326-018, RFI 8326-23):
// - `npm run attest -- agy-trailers`
// - `npm run attest -- commit-msg <file>` (and `lefthook.yml` commit-msg job)
// - `REQ-HRN-106 environment:` real git commit with lefthook commit-msg hook in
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

import { cleanGitEnv } from '../src/agy-hook.ts';
import { type AttestIo, type ProcResult, runAttest } from '../src/attest/cli.ts';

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

const AMBIENT_HARNESS_PREFIXES = ['ANTIGRAVITY_', 'CURSOR_', 'VIEWSESH_AGENT_'];
const AMBIENT_HARNESS_KEYS = new Set(['CODEX_THREAD_ID', 'CLAUDECODE', 'CI']);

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

// ---- agy-trailers unit tests (REQ-HRN-106) ----

test('REQ-HRN-106 agy-trailers formats the three RFC-0007 trailers for Antigravity session and subagent and exits 0', (t) => {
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

test('REQ-HRN-106 agy-trailers exits 2 with sanitized recovery when ANTIGRAVITY_AGENT !== 1 or required fields are missing', (t) => {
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

// ---- commit-msg unit tests (REQ-HRN-106) ----

test('REQ-HRN-106 commit-msg appends trailers under Antigravity, Codex, and VIEWSESH_AGENT_* / Claude Code / Cursor CLI markers', (t) => {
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
    /Agent-Attestation: v=1; harness=claude-code\/2\.1\.339; model=synthetic-model-high; env=local; os=[^;]+; role=session; self=harness,model$/m,
  );
  assert.doesNotMatch(ccText, /self=[^;\n]*\b(v|os)\b/);
});

test('REQ-HRN-106 commit-msg emits harness-accurate missing-field recovery without modifying the file', (t) => {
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

test('REQ-HRN-106 commit-msg preserves existing trailer block, inserts before Git scissors, handles CRLF and empty/comment-only messages', (t) => {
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

test('REQ-HRN-106 commit-msg is idempotent on valid --amend and exits 1 untouched on malformed or invalid pre-existing Agent-Attestation', (t) => {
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

test('REQ-HRN-106 commit-msg rejects control, newline, semicolon, and bidi/invisible chars in VIEWSESH_AGENT_* values', (t) => {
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

test('REQ-HRN-106 commit-msg leaves human commits untouched, rejects unattested info@nobul.tech commits, and honors exit codes 0/2/3', (t) => {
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

// ---- Environment test (REQ-HRN-106 [environment]) ----

test('REQ-HRN-106 environment: real git commit with lefthook commit-msg in disposable repo', (t) => {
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

test('REQ-HRN-106 REQ-HRN-071 agy-trailers and commit-msg enforce bounded lstat session-file read and emit sanitized warning on symlink, oversized, or malformed JSON', (t) => {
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

test('REQ-HRN-020 REQ-HRN-106 commit-msg rejects appending Agent-Attestation when Signed-off-by is already present', (t) => {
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
