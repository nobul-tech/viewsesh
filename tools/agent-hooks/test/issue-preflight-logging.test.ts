// Property and environment tests for RFC-0042 five-step pre-emission validation
// (REQ-HOK-608) and daily-partitioned compliance logging (REQ-HOK-609;
// TC-0042-01, TC-0042-02; D65ce-071, D8326-015, D8326-024, D1062-005).
//
// Sensitive test strings and shorthand fixtures are constructed dynamically at
// runtime so corpus-guard, secret-scan, and check:refs stay clean.
// Uses existence-guarded dynamic imports so RED commit 1 fails strictly by
// AssertionError (REQ-BLD-043) and GREEN passes without modifying this file.

import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { assertPropSeedContract, createPrng, resolvePropSeed, seedHint } from './prop-seed.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const CORE_MOD_PATH = path.join(REPO_ROOT, 'tools', 'agent-hooks', 'src', 'issue-preflight', 'index.ts');
const CLI_MOD_PATH = path.join(REPO_ROOT, 'tools', 'agent-hooks', 'src', 'issue-preflight.ts');
const CODEX_SCRIPT = path.join(REPO_ROOT, 'tools', 'agent-hooks', 'src', 'codex.ts');
const P11_MOD_PATH = path.join(REPO_ROOT, 'tools', 'repo-check', 'src', 'p11.ts');
const ISOLATION_MOD_PATH = path.join(REPO_ROOT, 'tools', 'repo-check', 'src', 'test-isolation.ts');

/** Exact 24 RFC-0007 REQ-HRN-108 invisible, directional, and line-separator code points (D1062-005). */
const DISALLOWED_24_BIDI: readonly number[] = [
  0x061c, 0x200b, 0x200c, 0x200d, 0x200e, 0x200f, 0x2028, 0x2029, 0x202a, 0x202b, 0x202c, 0x202d, 0x202e, 0x2060, 0x2061, 0x2062, 0x2063, 0x2064, 0x2065,
  0x2066, 0x2067, 0x2068, 0x2069, 0xfeff,
] as const;

const EXPECTED_LOG_KEYS = [
  'decision',
  'durationMs',
  'exitCode',
  'harness',
  'operation',
  'repoScope',
  'ruleIds',
  'schemaVersion',
  'surface',
  'timestamp',
  'validationOutcome',
] as const;

const VALID_HARNESSES = new Set(['claude-code', 'cursor', 'antigravity', 'codex', 'opencode']);
const VALID_SURFACES = new Set(['cli', 'tui', 'app', 'desktop']);
const VALID_OPERATIONS = new Set(['create', 'edit', 'mcp']);
const VALID_DECISIONS = new Set(['allow', 'deny', 'warn-allow']);
const VALID_OUTCOMES = new Set(['pass', 'withheld']);
const VALID_SCOPES = new Set(['viewsesh', 'ambiguous']);

type IssuePreflightHarness = 'claude-code' | 'cursor' | 'antigravity' | 'codex' | 'opencode';
type IssuePreflightSurface = 'cli' | 'tui' | 'app' | 'desktop';
type IssuePreflightOperation = 'create' | 'edit' | 'mcp';

interface WireResponse {
  exitCode: number;
  stdout: string;
  stderr: string;
}

interface PreEmissionCheckInput {
  harness: IssuePreflightHarness;
  stdout: string;
  stderr: string;
  cursorEvent?: 'preToolUse' | 'beforeShellExecution';
}

interface PreEmissionValidationResult {
  ok: boolean;
  failedStep?: 1 | 2 | 3 | 4 | 5;
  message?: string;
}

interface IssuePreflightLogRecord {
  schemaVersion: 1;
  timestamp: string;
  harness: IssuePreflightHarness;
  surface: IssuePreflightSurface;
  operation: IssuePreflightOperation;
  decision: 'allow' | 'deny' | 'warn-allow';
  exitCode: number;
  ruleIds: string[];
  validationOutcome: 'pass' | 'withheld';
  durationMs: number;
  repoScope: 'viewsesh' | 'ambiguous';
}

interface IssuePreflightOptions {
  hookRepoRoot?: string;
  now?: Date;
  skipLog?: boolean;
  overrideWireForTest?: WireResponse;
}

interface IssuePreflightCoreModule {
  MAX_COMBINED_OUTPUT_BYTES: number;
  MAX_LOG_FILE_BYTES: number;
  MAX_LOG_DIR_BYTES: number;
  LOG_RETENTION_DAYS: number;
  runIssuePreflightAdapter(
    via: 'claude' | 'cursor' | 'agy',
    stdin: string | Buffer,
    env?: Readonly<Record<string, string | undefined>>,
    opts?: IssuePreflightOptions,
  ): WireResponse;
  validatePreEmission(input: PreEmissionCheckInput): PreEmissionValidationResult;
  staticFailOpenWire(via: 'claude' | 'cursor' | 'agy' | 'codex', detail?: string): WireResponse;
  resolveLogDir(env: Readonly<Record<string, string | undefined>>, hookRepoRoot?: string): string | null;
  appendComplianceLog(
    record: IssuePreflightLogRecord,
    env: Readonly<Record<string, string | undefined>>,
    opts?: { hookRepoRoot?: string; now?: Date; maxFileBytes?: number; maxDirBytes?: number },
  ): { ok: true; path: string } | { ok: false; warning: string };
}

interface P11Module {
  scanP11(text: string): Array<{ kind: string; message: string }>;
}

async function loadCore(): Promise<IssuePreflightCoreModule> {
  assert.equal(fs.existsSync(CORE_MOD_PATH), true, `expected ${CORE_MOD_PATH} to exist`);
  const mod = (await import(pathToFileURL(CORE_MOD_PATH).href)) as Partial<IssuePreflightCoreModule>;
  assert.equal(typeof mod.validatePreEmission, 'function', 'issue-preflight/index.ts must export validatePreEmission');
  assert.equal(typeof mod.staticFailOpenWire, 'function', 'issue-preflight/index.ts must export staticFailOpenWire');
  assert.equal(typeof mod.resolveLogDir, 'function', 'issue-preflight/index.ts must export resolveLogDir');
  assert.equal(typeof mod.appendComplianceLog, 'function', 'issue-preflight/index.ts must export appendComplianceLog');
  assert.equal(typeof mod.runIssuePreflightAdapter, 'function', 'issue-preflight/index.ts must export runIssuePreflightAdapter');
  assert.equal(mod.MAX_COMBINED_OUTPUT_BYTES, 8_192, 'MAX_COMBINED_OUTPUT_BYTES must be 8,192');
  assert.equal(mod.MAX_LOG_FILE_BYTES, 16 * 1024 * 1024, 'MAX_LOG_FILE_BYTES must be 16 MiB');
  assert.equal(mod.MAX_LOG_DIR_BYTES, 128 * 1024 * 1024, 'MAX_LOG_DIR_BYTES must be 128 MiB');
  assert.equal(mod.LOG_RETENTION_DAYS, 30, 'LOG_RETENTION_DAYS must be 30');
  return mod as IssuePreflightCoreModule;
}

async function loadP11(): Promise<P11Module> {
  return (await import(pathToFileURL(P11_MOD_PATH).href)) as P11Module;
}

// Dynamically assembled sensitive and shorthand test fixtures (zero literal leaks or shorthand in tracked source).
function buildPlantedSecrets(): string[] {
  return [
    ['ghp', '_', 'aBcDeFgHiJkLmNoPqRsTuVwXyZ0123456789'].join(''),
    ['github', '_pat_', '11AAAAAA00000000000000_abcdefghijklmnop'].join(''),
    ['sk', '-ant-', 'api03-secretvalue1234567890'].join(''),
    ['AK', 'IA', 'IOSFODNN7EXAMPLE'].join(''),
    ['xox', 'b-', '1234567890-abcdefghij'].join(''),
    ['-----', 'BEGIN ', 'RSA PRIVATE KEY', '-----'].join(''),
  ];
}

function buildPlantedHomes(): string[] {
  const s = '/';
  const b = '\\';
  return [
    [s, 'Users', s, 'alice', s, 'notes.md'].join(''),
    [s, 'home', s, 'bob', s, 'work', s, 'body.md'].join(''),
    ['C:', b, 'Users', b, 'carol', b, 'issue.md'].join(''),
    ['%2F', 'Users', '%2F', 'dave', '%2F', 'body.md'].join(''),
  ];
}

function buildPlantedEmails(): string[] {
  const at = String.fromCharCode(64);
  return [['alice.private', at, 'corp-mail.io'].join(''), ['bob.dev', at, 'internal-net.org'].join('')];
}

function buildPlantedTranscriptEnvelopes(): string[] {
  const ccObj = Object.fromEntries([
    ['sessionId', 's-1'],
    ['parentUuid', 'p-1'],
    ['uuid', 'u-1'],
    ['cwd', '/tmp/work'],
  ]);
  const codexObj = Object.fromEntries([
    ['timestamp', '2026-12-28T00:00:00Z'],
    ['type', 'session_meta'],
    ['payload', { id: 'c-1' }],
  ]);
  const agyObj = Object.fromEntries([
    ['step_index', 1],
    ['source', 'MODEL'],
    ['type', 'PLANNER_RESPONSE'],
    ['status', 'DONE'],
  ]);
  return [JSON.stringify(ccObj), JSON.stringify(codexObj), JSON.stringify(agyObj)];
}

function buildPlantedShorthands(): string[] {
  return [
    ['M', '65ce', '-001'].join(''),
    ['mission', ' ', '65ce', '-12'].join(''),
    ['R', 'FI', ' ', '65ce', '-12'].join(''),
    ['Session', ' ', '65ce'].join(''),
    ['note', ' ', '65ce', '-9'].join(''),
    ['Wave', ' ', '2'].join(''),
  ];
}

function makeTempGitRepo(t: TestContext, prefix: string, remoteUrl: string) {
  const dir = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  const repoDir = path.join(dir, 'repo');
  const homeDir = path.join(dir, 'home');
  fs.mkdirSync(repoDir, { recursive: true });
  fs.mkdirSync(homeDir, { recursive: true });
  const env: Record<string, string | undefined> = {
    HOME: homeDir,
    USERPROFILE: homeDir,
    TMPDIR: dir,
    TEMP: dir,
    TMP: dir,
    GIT_CONFIG_NOSYSTEM: '1',
    PATH: process.env.PATH,
    SystemRoot: process.env.SystemRoot,
  };
  const git = (...args: string[]): string => execFileSync('git', args, { cwd: repoDir, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  git('init', '-q', '-b', 'main');
  git('remote', 'add', 'origin', remoteUrl);
  fs.writeFileSync(path.join(repoDir, 'README.md'), '# fixture\n', 'utf8');
  git('add', 'README.md');
  git('-c', 'user.name=viewsesh-test', '-c', 'user.email=viewsesh-test@example.com', '-c', 'commit.gpgsign=false', 'commit', '-q', '-m', 'test: init');
  return { dir, repoDir, homeDir, env, git };
}

function sampleLogRecord(overrides: Partial<IssuePreflightLogRecord> = {}): IssuePreflightLogRecord {
  return {
    schemaVersion: 1,
    timestamp: '2026-12-29T12:00:00.000Z',
    harness: 'claude-code',
    surface: 'cli',
    operation: 'create',
    decision: 'deny',
    exitCode: 2,
    ruleIds: ['REQ-HOK-601'],
    validationOutcome: 'pass',
    durationMs: 14,
    repoScope: 'viewsesh',
    ...overrides,
  };
}

function assertValidLogSchema(rawLine: string, p11: P11Module, label: string): IssuePreflightLogRecord {
  const parsed = JSON.parse(rawLine) as Record<string, unknown>;
  assert.deepEqual(Object.keys(parsed).sort(), [...EXPECTED_LOG_KEYS], `${label}: exact 11-key closed schema required`);
  assert.equal(parsed.schemaVersion, 1, `${label}: schemaVersion must be 1`);
  assert.match(String(parsed.timestamp), /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/, `${label}: UTC ISO timestamp required`);
  assert.ok(VALID_HARNESSES.has(String(parsed.harness)), `${label}: invalid harness ${String(parsed.harness)}`);
  assert.ok(VALID_SURFACES.has(String(parsed.surface)), `${label}: invalid surface ${String(parsed.surface)}`);
  assert.ok(VALID_OPERATIONS.has(String(parsed.operation)), `${label}: invalid operation ${String(parsed.operation)}`);
  assert.ok(VALID_DECISIONS.has(String(parsed.decision)), `${label}: invalid decision ${String(parsed.decision)}`);
  assert.ok(typeof parsed.exitCode === 'number' && Number.isInteger(parsed.exitCode), `${label}: integer exitCode required`);
  assert.ok(Array.isArray(parsed.ruleIds) && parsed.ruleIds.every((r) => typeof r === 'string'), `${label}: ruleIds must be string[]`);
  assert.ok(VALID_OUTCOMES.has(String(parsed.validationOutcome)), `${label}: invalid validationOutcome ${String(parsed.validationOutcome)}`);
  assert.ok(typeof parsed.durationMs === 'number' && Number.isFinite(parsed.durationMs) && parsed.durationMs >= 0, `${label}: durationMs must be >= 0`);
  assert.ok(VALID_SCOPES.has(String(parsed.repoScope)), `${label}: invalid repoScope ${String(parsed.repoScope)}`);
  assert.deepEqual(p11.scanP11(rawLine), [], `${label}: compliance log line must have zero P11 findings`);
  return parsed as unknown as IssuePreflightLogRecord;
}

test('REQ-HOK-608 property: pre-emission validator permits LF/TAB while rejecting NUL, CR/CRLF, C0/C1, lone surrogates, and all 24 REQ-HRN-108 invisible/bidi code points', async () => {
  const core = await loadCore();

  const DEFAULT_SEED = 0x4206081;
  assertPropSeedContract(DEFAULT_SEED);
  const seed = resolvePropSeed(DEFAULT_SEED);
  const hint = seedHint(seed);

  // LF (U+000A) and TAB (U+0009) are explicitly permitted.
  const okClean = core.validatePreEmission({
    harness: 'claude-code',
    stdout: '',
    stderr: 'issue-preflight (REQ-HOK-601):\n\tAuthor: pass --body-file <body-file> and run npm run check:issue.\n',
  });
  assert.equal(okClean.ok, true, `LF and TAB must pass Step 1; got ${JSON.stringify(okClean)} ${hint}`);

  // Every disallowed C0 control including NUL (0x00) and CR (0x0D) plus DEL (0x7F) and all C1 (0x80..0x9F) must fail Step 1.
  const disallowedControls: number[] = [];
  for (let cp = 0x00; cp <= 0x1f; cp += 1) {
    if (cp === 0x09 || cp === 0x0a) continue;
    disallowedControls.push(cp);
  }
  disallowedControls.push(0x7f);
  for (let cp = 0x80; cp <= 0x9f; cp += 1) disallowedControls.push(cp);

  for (const cp of disallowedControls) {
    const ch = String.fromCharCode(cp);
    const resStderr = core.validatePreEmission({
      harness: 'claude-code',
      stdout: '',
      stderr: `issue-preflight (REQ-HOK-601): bad${ch}text.\n`,
    });
    assert.equal(resStderr.ok, false, `control U+${cp.toString(16).toUpperCase().padStart(4, '0')} in stderr must fail ${hint}`);
    assert.equal(resStderr.failedStep, 1, `control U+${cp.toString(16).toUpperCase().padStart(4, '0')} must fail at Step 1 ${hint}`);
  }

  // CRLF sequence (\r\n) must also fail Step 1 because U+000D CR is explicitly disallowed.
  const crlfRes = core.validatePreEmission({
    harness: 'claude-code',
    stdout: '',
    stderr: 'issue-preflight (REQ-HOK-601): use --body-file <body-file>.\r\n',
  });
  assert.equal(crlfRes.ok, false, `CRLF containing U+000D must fail Step 1 ${hint}`);
  assert.equal(crlfRes.failedStep, 1, hint);

  // All 24 RFC-0007 REQ-HRN-108 invisible/directional/line-separator code points must fail Step 1 in both stderr and JSON stdout.
  assert.equal(DISALLOWED_24_BIDI.length, 24, hint);
  for (const cp of DISALLOWED_24_BIDI) {
    const ch = String.fromCharCode(cp);
    const hex = `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`;
    const resErr = core.validatePreEmission({
      harness: 'claude-code',
      stdout: '',
      stderr: `issue-preflight (REQ-HOK-601): check${ch}body.\n`,
    });
    assert.equal(resErr.ok, false, `bidi/invisible ${hex} in stderr must fail ${hint}`);
    assert.equal(resErr.failedStep, 1, `bidi/invisible ${hex} must fail at Step 1 ${hint}`);

    const resOut = core.validatePreEmission({
      harness: 'antigravity',
      stdout: `${JSON.stringify({ decision: 'deny', reason: `issue-preflight (REQ-HOK-601): check${ch}body.` })}\n`,
      stderr: '',
    });
    assert.equal(resOut.ok, false, `bidi/invisible ${hex} in stdout JSON must fail ${hint}`);
    assert.equal(resOut.failedStep, 1, `bidi/invisible ${hex} in stdout must fail at Step 1 ${hint}`);
  }

  // Lone UTF-16 surrogates (invalid UTF-8) must fail Step 1.
  for (const surrogate of [0xd800, 0xdfff]) {
    const res = core.validatePreEmission({
      harness: 'claude-code',
      stdout: '',
      stderr: `issue-preflight (REQ-HOK-601): bad ${String.fromCharCode(surrogate)} char.\n`,
    });
    assert.equal(res.ok, false, `lone surrogate U+${surrogate.toString(16).toUpperCase()} must fail Step 1 ${hint}`);
    assert.equal(res.failedStep, 1, hint);
  }

  // Seeded Step 1 placement sweep (>= 120 generated payloads across all wire harnesses, clean LF/TAB vs disallowed chars).
  const rand = createPrng(seed);
  const pick = <T>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)]!;
  const allBadCodes = [...disallowedControls, ...DISALLOWED_24_BIDI, 0xd800, 0xdfff];
  const wireHarnesses: IssuePreflightHarness[] = ['claude-code', 'cursor', 'antigravity', 'codex'];
  const buildWire = (h: IssuePreflightHarness, text: string): PreEmissionCheckInput => {
    if (h === 'claude-code') return { harness: h, stdout: '', stderr: `${text}\n` };
    if (h === 'cursor') {
      return {
        harness: h,
        cursorEvent: 'beforeShellExecution',
        stdout: `${JSON.stringify({ permission: 'deny', user_message: 'issue-preflight blocked.', agent_message: text })}\n`,
        stderr: '',
      };
    }
    if (h === 'antigravity') return { harness: h, stdout: `${JSON.stringify({ decision: 'deny', reason: text })}\n`, stderr: '' };
    return {
      harness: h,
      stdout: `${JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: text } })}\n`,
      stderr: '',
    };
  };

  for (let trial = 0; trial < 120; trial += 1) {
    const h = pick(wireHarnesses);
    if (trial % 5 === 0) {
      const cleanMsg = `issue-preflight (REQ-HOK-601):\n\tcase ${trial}\tuse --body-file <body-file> and run npm run check:issue.`;
      const r = core.validatePreEmission(buildWire(h, cleanMsg));
      assert.equal(r.ok, true, `trial=${trial} clean LF/TAB payload (${h}) must pass: ${JSON.stringify(r)} ${hint}`);
      continue;
    }
    const badCode = pick(allBadCodes);
    const badChar = String.fromCharCode(badCode);
    const pos = trial % 3;
    const msg =
      pos === 0
        ? `${badChar}issue-preflight (REQ-HOK-601): case ${trial}.`
        : pos === 1
          ? `issue-preflight (REQ-HOK-601): case ${trial}${badChar}mid.`
          : `issue-preflight (REQ-HOK-601): case ${trial}${badChar}`;
    const r = core.validatePreEmission(buildWire(h, msg));
    assert.equal(r.ok, false, `trial=${trial} disallowed U+${badCode.toString(16).toUpperCase().padStart(4, '0')} (${h}) must fail ${hint}`);
    assert.equal(r.failedStep, 1, `trial=${trial} disallowed code (${h}) must fail Step 1, got ${String(r.failedStep)} ${hint}`);
  }
});

test('REQ-HOK-608 property: pre-emission validator enforces per-harness JSON schema, 8,192-byte combined output cap, P11 redaction, permanent IDs without shorthand, and safe path tokens', async () => {
  const core = await loadCore();

  const DEFAULT_SEED = 0x0042_0608;
  assertPropSeedContract(DEFAULT_SEED);
  const seed = resolvePropSeed(DEFAULT_SEED);
  const hint = seedHint(seed);

  // Step 2: valid harness JSON schemas pass; malformed JSON or wrong schema fails Step 2.
  const validCases: PreEmissionCheckInput[] = [
    { harness: 'claude-code', stdout: '', stderr: 'issue-preflight (REQ-HOK-601): use --body-file <body-file> and run npm run check:issue.\n' },
    {
      harness: 'cursor',
      cursorEvent: 'beforeShellExecution',
      stdout: `${JSON.stringify({
        permission: 'deny',
        user_message: 'issue-preflight blocked gh issue create (REQ-HOK-601).',
        agent_message: 'Author: pass --body-file <scratch>/body.md and run npm run check:issue.',
      })}\n`,
      stderr: '',
    },
    {
      harness: 'antigravity',
      stdout: `${JSON.stringify({
        decision: 'deny',
        reason: 'issue-preflight blocked gh issue create (REQ-HOK-601). Author: pass --body-file <body-file> and run npm run check:issue.',
      })}\n`,
      stderr: '',
    },
    { harness: 'codex', stdout: '{}\n', stderr: '' },
    {
      harness: 'codex',
      stdout: `${JSON.stringify({
        hookSpecificOutput: {
          hookEventName: 'PreToolUse',
          permissionDecision: 'deny',
          permissionDecisionReason: 'issue-preflight blocked gh issue create (REQ-HOK-601). Author: use --body-file <body-file>.',
        },
      })}\n`,
      stderr: '',
    },
    {
      harness: 'codex',
      stdout: `${JSON.stringify({ systemMessage: 'issue-preflight warning: hook maintainer check .github/workflows/issues.yml and run npm run check.' })}\n`,
      stderr: '',
    },
  ];
  for (const vc of validCases) {
    const r = core.validatePreEmission(vc);
    assert.equal(r.ok, true, `valid ${vc.harness} wire payload must pass; got ${JSON.stringify(r)}`);
  }

  const invalidStep2: PreEmissionCheckInput[] = [
    { harness: 'antigravity', stdout: '{"decision":"deny"', stderr: '' },
    { harness: 'antigravity', stdout: '{"decision":"allow"}\n', stderr: '' },
    { harness: 'antigravity', stdout: '{"permission":"deny","user_message":"x","agent_message":"y"}\n', stderr: '' },
    { harness: 'cursor', cursorEvent: 'beforeShellExecution', stdout: '{"decision":"deny","reason":"x"}\n', stderr: '' },
    {
      harness: 'cursor',
      cursorEvent: 'beforeShellExecution',
      stdout: `${JSON.stringify({ permission: 'deny', user_message: 'x'.repeat(201), agent_message: 'fix via npm run check:issue' })}\n`,
      stderr: '',
    },
    { harness: 'cursor', cursorEvent: 'preToolUse', stdout: '{"permission":"deny","user_message":"x","agent_message":"y"}\n', stderr: '' },
    { harness: 'claude-code', stdout: '{"decision":"deny","reason":"x"}\n', stderr: '' },
    { harness: 'codex', stdout: '{"decision":"deny","reason":"x"}\n', stderr: '' },
    {
      harness: 'codex',
      stdout: `${JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse', permissionDecision: 'deny', permissionDecisionReason: 'x' } })}\n`,
      stderr: '',
    },
  ];
  for (const bad of invalidStep2) {
    const r = core.validatePreEmission(bad);
    assert.equal(r.ok, false, `invalid ${bad.harness} stdout must fail Step 2: ${bad.stdout}`);
    assert.equal(r.failedStep, 2, `invalid ${bad.harness} stdout must fail at Step 2; got ${JSON.stringify(r)}`);
  }

  // Step 3: exact 8,192-byte combined UTF-8 cap (both ASCII and multi-byte UTF-8) passes at 8,192 and fails at 8,193.
  const exactAscii = 'a'.repeat(8_191) + '\n';
  assert.equal(Buffer.byteLength(exactAscii, 'utf8'), 8_192);
  assert.equal(core.validatePreEmission({ harness: 'claude-code', stdout: '', stderr: exactAscii }).ok, true, '8,192 B ASCII must pass');

  const overAscii = 'a'.repeat(8_192) + '\n';
  assert.equal(Buffer.byteLength(overAscii, 'utf8'), 8_193);
  const rOverAscii = core.validatePreEmission({ harness: 'claude-code', stdout: '', stderr: overAscii });
  assert.equal(rOverAscii.ok, false, '8,193 B ASCII must fail Step 3');
  assert.equal(rOverAscii.failedStep, 3);

  // Multi-byte UTF-8 ('\u00e9' = 2 bytes each): 4,096 * 2 = 8,192 B passes; 4,096 * 2 + 1 = 8,193 B fails Step 3.
  const exactUtf8 = '\u00e9'.repeat(4_096);
  assert.equal(Buffer.byteLength(exactUtf8, 'utf8'), 8_192);
  assert.equal(core.validatePreEmission({ harness: 'claude-code', stdout: '', stderr: exactUtf8 }).ok, true, '8,192 B UTF-8 must pass');
  const overUtf8 = `${exactUtf8}x`;
  assert.equal(Buffer.byteLength(overUtf8, 'utf8'), 8_193);
  const rOverUtf8 = core.validatePreEmission({ harness: 'claude-code', stdout: '', stderr: overUtf8 });
  assert.equal(rOverUtf8.ok, false, '8,193 B UTF-8 must fail Step 3');
  assert.equal(rOverUtf8.failedStep, 3);

  // Combined stdout + stderr > 8,192 B fails Step 3 even when each stream is under 8,192 B.
  const agyBody = `${JSON.stringify({ decision: 'deny', reason: 'r'.repeat(5_000) })}\n`;
  const rSplitOver = core.validatePreEmission({ harness: 'antigravity', stdout: agyBody, stderr: 'w'.repeat(3_500) });
  assert.equal(rSplitOver.ok, false, 'combined stdout + stderr > 8,192 B must fail Step 3');
  assert.equal(rSplitOver.failedStep, 3);

  // Step 4: P11 redaction rejects planted home paths, non-allow-listed emails, secrets, and unmarked transcript envelopes.
  for (const planted of [...buildPlantedHomes(), ...buildPlantedEmails(), ...buildPlantedSecrets(), ...buildPlantedTranscriptEnvelopes()]) {
    const r = core.validatePreEmission({
      harness: 'claude-code',
      stdout: '',
      stderr: `issue-preflight (REQ-HOK-601): finding detail ${planted}\n`,
    });
    assert.equal(r.ok, false, 'P11 planted value must fail Step 4');
    assert.equal(r.failedStep, 4, `P11 planted value must fail at Step 4; got ${JSON.stringify(r)}`);
  }

  // Allow-listed project contact and commander emails pass Step 4 (built dynamically so corpus-guard G5 stays clean).
  const at = String.fromCharCode(64);
  const projectContact = ['info', at, 'nobul.tech'].join('');
  const commanderEmail = ['jose', at, 'nobul.tech'].join('');
  assert.equal(
    core.validatePreEmission({
      harness: 'claude-code',
      stdout: '',
      stderr: `issue-preflight (REQ-HOK-601): contact ${projectContact} or ${commanderEmail} and run npm run check:issue.\n`,
    }).ok,
    true,
    'allow-listed P11 emails must pass Step 4',
  );

  // Step 5: neutral <body-file>, <scratch>/<basename>, repo-relative paths, and permanent IDs pass;
  // D8326-024 shorthand and non-repo absolute paths fail Step 5.
  for (const safeMsg of [
    'issue-preflight (REQ-HOK-601, ISS-SCH-001, RFC-0041, D2ffd-006): use --body-file <body-file> and run npm run check:issue.\n',
    'issue-preflight (REQ-HOK-603): use --body-file <scratch>/issue-body.md and run npm run check:issue.\n',
    'issue-preflight (REQ-HOK-604): inspect tools/repo-check/src/issue-lint.ts and .github/workflows/issues.yml.\n',
  ]) {
    const r = core.validatePreEmission({ harness: 'claude-code', stdout: '', stderr: safeMsg });
    assert.equal(r.ok, true, `safe Step 5 diagnostic must pass; got ${JSON.stringify(r)}`);
  }

  for (const shorthand of buildPlantedShorthands()) {
    const r = core.validatePreEmission({
      harness: 'claude-code',
      stdout: '',
      stderr: `issue-preflight (REQ-HOK-601): see ${shorthand} and run npm run check:issue.\n`,
    });
    assert.equal(r.ok, false, 'D8326-024 shorthand must fail Step 5');
    assert.equal(r.failedStep, 5, `shorthand must fail at Step 5; got ${JSON.stringify(r)}`);
  }

  for (const badPath of ['/tmp/outside-body.md', '/var/tmp/raw-body.md', '/etc/hosts', 'C:\\temp\\issue-body.md']) {
    const r = core.validatePreEmission({
      harness: 'claude-code',
      stdout: '',
      stderr: `issue-preflight (REQ-HOK-603): failed reading ${badPath}; run npm run check:issue.\n`,
    });
    assert.equal(r.ok, false, `non-repo absolute path ${badPath} must fail Step 5`);
    assert.equal(r.failedStep, 5, `non-repo absolute path ${badPath} must fail at Step 5; got ${JSON.stringify(r)}`);
  }

  // Seeded property sweep (>= 120 generated payloads across all 5 pre-emission rejection classes and valid boundary payloads).
  const rand = createPrng(seed);
  const pick = <T>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)]!;
  const harnesses: IssuePreflightHarness[] = ['claude-code', 'cursor', 'antigravity', 'codex'];
  const badInjectors: Array<{ step: 1 | 4 | 5; token: string }> = [
    { step: 1, token: String.fromCharCode(0x202e) },
    { step: 1, token: '\r' },
    { step: 1, token: String.fromCharCode(0x00) },
    { step: 1, token: String.fromCharCode(0x85) },
    { step: 4, token: buildPlantedSecrets()[0] },
    { step: 4, token: buildPlantedEmails()[0] },
    { step: 4, token: buildPlantedHomes()[0] },
    { step: 4, token: buildPlantedTranscriptEnvelopes()[0] },
    { step: 5, token: buildPlantedShorthands()[0] },
    { step: 5, token: buildPlantedShorthands()[2] },
    { step: 5, token: '/tmp/unredacted.md' },
    { step: 5, token: 'C:\\temp\\raw-body.md' },
  ];
  const wrapMessage = (h: IssuePreflightHarness, msg: string): PreEmissionCheckInput =>
    h === 'claude-code'
      ? { harness: h, stdout: '', stderr: `${msg}\n` }
      : h === 'cursor'
        ? {
            harness: h,
            cursorEvent: 'beforeShellExecution',
            stdout: `${JSON.stringify({ permission: 'deny', user_message: 'issue-preflight blocked.', agent_message: msg })}\n`,
            stderr: '',
          }
        : h === 'antigravity'
          ? { harness: h, stdout: `${JSON.stringify({ decision: 'deny', reason: msg })}\n`, stderr: '' }
          : {
              harness: h,
              stdout: `${JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: msg } })}\n`,
              stderr: '',
            };

  for (let i = 0; i < 120; i += 1) {
    const h = pick(harnesses);
    const kind = i % 6;

    if (kind === 0) {
      // Valid boundary payloads across all 4 wire harnesses (including exact safe paths, permanent IDs, and allow-listed emails).
      const safeMsg = pick([
        `issue-preflight (REQ-HOK-601, RFC-0042, D2ffd-006): case ${i} use --body-file <body-file> and run npm run check:issue.`,
        `issue-preflight (REQ-HOK-603): case ${i} check <scratch>/body-${i}.md and tools/repo-check/src/issue-lint.ts.`,
        `issue-preflight (REQ-HOK-604): case ${i} contact ${projectContact} or ${commanderEmail} and run npm run check.`,
      ]);
      const r = core.validatePreEmission(wrapMessage(h, safeMsg));
      assert.equal(r.ok, true, `generated valid payload #${i} (${h}) must pass; got ${JSON.stringify(r)} ${hint}`);
      continue;
    }

    if (kind === 1) {
      // Step 2 malformed JSON or wrong wire schema.
      const badStep2: PreEmissionCheckInput =
        h === 'claude-code'
          ? { harness: h, stdout: '{"decision":"deny","reason":"bad"}\n', stderr: '' }
          : h === 'cursor'
            ? pick([
                { harness: h, cursorEvent: 'beforeShellExecution', stdout: '{"decision":"deny","reason":"wrong-key"}\n', stderr: '' },
                {
                  harness: h,
                  cursorEvent: 'beforeShellExecution',
                  stdout: `${JSON.stringify({ permission: 'deny', user_message: 'u'.repeat(201 + (i % 20)), agent_message: 'fix' })}\n`,
                  stderr: '',
                },
              ])
            : h === 'antigravity'
              ? pick([
                  { harness: h, stdout: '{"decision":"deny"', stderr: '' },
                  { harness: h, stdout: '{"decision":"allow"}\n', stderr: '' },
                ])
              : {
                  harness: h,
                  stdout: `${JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse', permissionDecision: 'deny', permissionDecisionReason: 'bad' } })}\n`,
                  stderr: '',
                };
      const r = core.validatePreEmission(badStep2);
      assert.equal(r.ok, false, `generated Step 2 payload #${i} (${h}) must fail ${hint}`);
      assert.equal(r.failedStep, 2, `generated Step 2 payload #${i} (${h}) expected step 2, got ${String(r.failedStep)} ${hint}`);
      continue;
    }

    if (kind === 2) {
      // Step 3 combined byte cap overflow (> 8,192 B using ASCII or 2-byte UTF-8).
      const useUtf8 = rand() < 0.5;
      const huge = useUtf8 ? '\u00e9'.repeat(4_100 + (i % 10)) : 'a'.repeat(8_200 + (i % 50));
      const r = core.validatePreEmission(wrapMessage(h, huge));
      assert.equal(r.ok, false, `generated Step 3 oversized payload #${i} (${h}) must fail ${hint}`);
      assert.equal(r.failedStep, 3, `generated Step 3 payload #${i} (${h}) expected step 3, got ${String(r.failedStep)} ${hint}`);
      continue;
    }

    const inj = pick(badInjectors);
    const msg = `issue-preflight (REQ-HOK-601): case ${i} token ${inj.token} run npm run check:issue.`;
    const r = core.validatePreEmission(wrapMessage(h, msg));
    assert.equal(r.ok, false, `generated invalid payload #${i} (${h}, step ${inj.step}) must fail ${hint}`);
    assert.equal(r.failedStep, inj.step, `generated invalid payload #${i} (${h}) expected step ${inj.step}, got ${String(r.failedStep)} ${hint}`);
  }
});

test('REQ-HOK-608 environment: live adapter withholds corrupted wire payloads across harnesses and emits pre-validated static Warn-allow output naming issues.yml', async (t) => {
  const core = await loadCore();
  const p11 = await loadP11();
  const fx = makeTempGitRepo(t, 'viewsesh-ip-preemit-', 'https://github.com/nobul-tech/viewsesh.git');
  const logDir = path.join(fx.dir, 'hook-logs');
  const env = { ...fx.env, VIEWSESH_HOOK_LOG_DIR: logDir };

  // Pre-validated staticFailOpenWire across all 4 wire adapters passes validatePreEmission.
  for (const via of ['claude', 'cursor', 'agy', 'codex'] as const) {
    const wire = core.staticFailOpenWire(via);
    assert.equal(wire.exitCode, 0, `${via}: staticFailOpenWire must exit 0`);
    const harness: IssuePreflightHarness = via === 'claude' ? 'claude-code' : via === 'agy' ? 'antigravity' : via;
    const checked = core.validatePreEmission({ harness, stdout: wire.stdout, stderr: wire.stderr });
    assert.equal(checked.ok, true, `${via}: staticFailOpenWire must itself pass validatePreEmission; got ${JSON.stringify(checked)}`);
    const combined = `${wire.stdout}${wire.stderr}`;
    assert.match(combined, /issue-preflight/);
    assert.match(combined, /\.github\/workflows\/issues\.yml/);
    assert.match(combined, /hook maintainer/i);
    assert.match(combined, /npm run check/);
    if (via === 'codex') {
      assert.equal(wire.stderr, '');
      const parsed = JSON.parse(wire.stdout) as { systemMessage?: string };
      assert.ok(typeof parsed.systemMessage === 'string' && parsed.systemMessage.length > 0);
    } else {
      assert.equal(wire.stdout, '');
      assert.ok(wire.stderr.length > 0);
    }
  }

  // Live withholding: inject corrupted wire payloads containing planted secret, home path, bidi char, and malformed JSON.
  const plantedSecret = buildPlantedSecrets()[0];
  const plantedHome = buildPlantedHomes()[0];
  const corruptedWire: WireResponse = {
    exitCode: 2,
    stdout: `{"broken": "${plantedSecret}${String.fromCharCode(0x202e)}"`,
    stderr: `corrupted leak ${plantedHome} ${buildPlantedShorthands()[0]}\n`,
  };

  for (const [via, payload] of [
    [
      'claude',
      JSON.stringify({
        hook_event_name: 'PreToolUse',
        tool_name: 'Bash',
        tool_input: { command: 'gh issue create --title "bad" --body "inline"' },
        cwd: fx.repoDir,
      }),
    ],
    [
      'cursor',
      JSON.stringify({
        hook_event_name: 'beforeShellExecution',
        command: 'gh issue create --title "bad" --body "inline"',
        cwd: fx.repoDir,
      }),
    ],
    [
      'agy',
      JSON.stringify({
        hookEventName: 'PreToolUse',
        conversationId: 'c-withhold',
        rootConversationId: 'c-withhold',
        cwd: fx.repoDir,
        toolCall: { id: 'tc-w1', name: 'run_command', args: { CommandLine: 'gh issue create --title "bad" --body "inline"' } },
      }),
    ],
  ] as const) {
    const res = core.runIssuePreflightAdapter(via, payload, env, {
      hookRepoRoot: fx.repoDir,
      overrideWireForTest: corruptedWire,
    });
    assert.equal(res.exitCode, 0, `${via}: withheld corrupted wire must emit static fail-open exit 0`);
    assert.equal(res.stdout, '', `${via}: withheld corrupted wire must leave stdout empty`);
    assert.ok(res.stderr.length > 0, `${via}: withheld corrupted wire must emit static warning on stderr`);
    assert.match(res.stderr, /issue-preflight/);
    assert.match(res.stderr, /\.github\/workflows\/issues\.yml/);
    assert.match(res.stderr, /hook maintainer/i);
    assert.match(res.stderr, /npm run check/);
    assert.ok(!res.stderr.includes(plantedSecret), `${via}: withheld output must never leak planted secret`);
    assert.ok(!res.stderr.includes(plantedHome), `${via}: withheld output must never leak planted home`);
    assert.deepEqual(p11.scanP11(res.stderr), [], `${via}: static fallback warning must be P11-clean`);
  }

  // Compliance logs must record validationOutcome: "withheld" for all 3 withheld live calls.
  const logFiles = fs.readdirSync(logDir).filter((f) => /^issue-preflight-\d{4}-\d{2}-\d{2}\.jsonl$/.test(f));
  assert.equal(logFiles.length, 1);
  const lines = fs.readFileSync(path.join(logDir, logFiles[0]), 'utf8').trim().split('\n');
  assert.equal(lines.length, 3);
  for (const line of lines) {
    const rec = assertValidLogSchema(line, p11, 'withheld log record');
    assert.equal(rec.validationOutcome, 'withheld');
  }
});

test('REQ-HOK-609 property: compliance logger writes exact 11-key closed-enum daily JSONL under viewsesh git-common-dir with zero leaked payloads and zero foreign-repo writes', async (t) => {
  const core = await loadCore();
  const p11 = await loadP11();

  const DEFAULT_SEED = 0x0042_0609;
  assertPropSeedContract(DEFAULT_SEED);
  const seed = resolvePropSeed(DEFAULT_SEED);
  const hint = seedHint(seed);

  const viewseshFx = makeTempGitRepo(t, 'viewsesh-ip-log-vs-', 'https://github.com/nobul-tech/viewsesh.git');
  const foreignFx = makeTempGitRepo(t, 'viewsesh-ip-log-for-', 'https://github.com/nobul-tech/aitools.git');
  const logDir = path.join(viewseshFx.dir, 'prop-logs');
  const env = { ...viewseshFx.env, VIEWSESH_HOOK_LOG_DIR: logDir };

  const rand = createPrng(seed);
  const secrets = buildPlantedSecrets();
  const homes = buildPlantedHomes();
  const emails = buildPlantedEmails();
  const adapters = ['claude', 'cursor', 'agy'] as const;

  let expectedViewseshLogs = 0;

  // Property sweep across 120 generated viewsesh, ambiguous, MCP, `gh issue new`, and verified foreign commands.
  for (let i = 0; i < 120; i += 1) {
    const via = adapters[Math.floor(rand() * adapters.length)];
    const plantedSecret = secrets[i % secrets.length];
    const plantedHome = homes[i % homes.length];
    const plantedEmail = emails[i % emails.length];
    const uniqueTitle = `unique-title-sentinel-${i}-${plantedEmail}`;
    const uniqueBody = `unique-body-sentinel-${i}-${plantedSecret}-${plantedHome}`;
    const kind = i % 5;

    let cmd = '';
    let isForeign = false;
    let isMcp = false;
    if (kind === 0) {
      // gh issue new MUST normalize operation -> 'create'.
      cmd = `gh issue new --title "${uniqueTitle}" --body "${uniqueBody}"`;
    } else if (kind === 1) {
      cmd = `gh issue edit 425 --body "${uniqueBody}"`;
    } else if (kind === 2) {
      // Ambiguous repo target -> must log with repoScope: 'ambiguous'.
      cmd = `gh -R "$TARGET_REPO" issue create --title "${uniqueTitle}" --body "${uniqueBody}"`;
    } else if (kind === 3) {
      // Verified foreign repository -> must NOT log anywhere!
      cmd = `gh -R nobul-tech/aitools issue create --title "${uniqueTitle}" --body "${uniqueBody}"`;
      isForeign = true;
    } else if (via === 'agy') {
      isMcp = true;
    } else {
      cmd = `gh issue create --title "${uniqueTitle}" --body "${uniqueBody}"`;
    }

    const payload = isMcp
      ? JSON.stringify({
          hookEventName: 'PreToolUse',
          conversationId: `prop-${i}`,
          rootConversationId: `prop-${i}`,
          cwd: viewseshFx.repoDir,
          toolCall: {
            id: `tc-${i}`,
            name: 'call_mcp_tool',
            args: { ServerName: 'github', ToolName: i % 2 === 0 ? 'create_issue' : 'update_issue', Arguments: { title: uniqueTitle, body: uniqueBody } },
          },
        })
      : via === 'agy'
        ? JSON.stringify({
            hookEventName: 'PreToolUse',
            conversationId: `prop-${i}`,
            rootConversationId: `prop-${i}`,
            cwd: isForeign ? foreignFx.repoDir : viewseshFx.repoDir,
            toolCall: { id: `tc-${i}`, name: 'run_command', args: { CommandLine: cmd } },
          })
        : via === 'cursor'
          ? JSON.stringify({
              hook_event_name: 'beforeShellExecution',
              command: cmd,
              cwd: isForeign ? foreignFx.repoDir : viewseshFx.repoDir,
            })
          : JSON.stringify({
              hook_event_name: 'PreToolUse',
              tool_name: 'Bash',
              tool_input: { command: cmd },
              cwd: isForeign ? foreignFx.repoDir : viewseshFx.repoDir,
            });

    const res = core.runIssuePreflightAdapter(via, payload, env, {
      hookRepoRoot: viewseshFx.repoDir,
      now: new Date('2026-12-29T10:00:00.000Z'),
    });

    if (isForeign) {
      assert.equal(res.exitCode, 0, `foreign case #${i} must pass through ${hint}`);
      assert.equal(res.stdout, '', `foreign case #${i} must emit empty stdout ${hint}`);
      assert.equal(res.stderr, '', `foreign case #${i} must emit empty stderr ${hint}`);
    } else {
      expectedViewseshLogs += 1;
    }
  }

  // Zero writes inside foreign repo .git!
  assert.equal(fs.existsSync(path.join(foreignFx.repoDir, '.git', 'viewsesh')), false, `foreign repo .git must remain completely untouched ${hint}`);

  const dailyPath = path.join(logDir, 'issue-preflight-2026-12-29.jsonl');
  assert.equal(fs.existsSync(dailyPath), true, `expected daily JSONL log file for viewsesh/ambiguous calls ${hint}`);
  const rawContent = fs.readFileSync(dailyPath, 'utf8');
  const lines = rawContent.trim().split('\n');
  assert.equal(lines.length, expectedViewseshLogs, `only viewsesh and ambiguous calls may write log entries (zero foreign entries) ${hint}`);

  let sawCreateFromNew = false;
  let sawAmbiguous = false;
  let sawEdit = false;
  for (let idx = 0; idx < lines.length; idx += 1) {
    const line = lines[idx];
    const rec = assertValidLogSchema(line, p11, `property record #${idx} ${hint}`);
    if (rec.operation === 'create') sawCreateFromNew = true;
    if (rec.operation === 'edit') sawEdit = true;
    if (rec.repoScope === 'ambiguous') sawAmbiguous = true;
    assert.ok(!line.includes('unique-title-sentinel-'), `log must never leak raw issue title ${hint}`);
    assert.ok(!line.includes('unique-body-sentinel-'), `log must never leak raw issue body ${hint}`);
    assert.ok(!line.includes('gh issue'), `log must never leak raw shell command ${hint}`);
    for (const s of secrets) assert.ok(!line.includes(s), `log must never leak secret token ${hint}`);
    for (const h of homes) assert.ok(!line.includes(h), `log must never leak home path ${hint}`);
    for (const e of emails) assert.ok(!line.includes(e), `log must never leak email ${hint}`);
  }
  assert.equal(sawCreateFromNew, true, `expected gh issue new to normalize to operation: "create" ${hint}`);
  assert.equal(sawEdit, true, `expected edit operations to log ${hint}`);
  assert.equal(sawAmbiguous, true, `expected ambiguous repo target to log repoScope: "ambiguous" ${hint}`);
});

test('REQ-HOK-609 property: compliance logger enforces POSIX 0700/0600 and non-symlink/junction checks, 16 MiB/128 MiB overflow pruning and skip warnings, 30-day atomic unlink, and unwritable-dir fail-open warnings', async (t) => {
  const core = await loadCore();
  const p11 = await loadP11();

  const DEFAULT_SEED = 0x4206092;
  assertPropSeedContract(DEFAULT_SEED);
  const seed = resolvePropSeed(DEFAULT_SEED);
  const hint = seedHint(seed);

  const fx = makeTempGitRepo(t, 'viewsesh-ip-log-caps-', 'https://github.com/nobul-tech/viewsesh.git');

  // 1. POSIX 0o700 dir and 0o600 file permissions + symlink/junction rejection.
  const permLogDir = path.join(fx.dir, 'perm-logs');
  const permEnv = { ...fx.env, VIEWSESH_HOOK_LOG_DIR: permLogDir };
  const firstWrite = core.appendComplianceLog(sampleLogRecord(), permEnv, { now: new Date('2026-12-29T12:00:00.000Z') });
  assert.equal(firstWrite.ok, true, `expected initial log append to succeed; got ${JSON.stringify(firstWrite)}`);
  if (firstWrite.ok) {
    assert.equal(path.basename(firstWrite.path), 'issue-preflight-2026-12-29.jsonl');
    if (process.platform !== 'win32') {
      assert.equal(fs.statSync(permLogDir).mode & 0o777, 0o700, 'log directory must enforce POSIX 0o700 mode');
      assert.equal(fs.statSync(firstWrite.path).mode & 0o777, 0o600, 'daily log file must enforce POSIX 0o600 mode');
    }
  }

  // Symlink / NTFS directory junction as logDir must be refused without writing to target.
  const decoyDir = path.join(fx.dir, 'decoy-dir');
  fs.mkdirSync(decoyDir, { recursive: true });
  const linkLogDir = path.join(fx.dir, 'link-log-dir');
  fs.symlinkSync(decoyDir, linkLogDir, process.platform === 'win32' ? 'junction' : 'dir');
  const dirLinkRes = core.appendComplianceLog(
    sampleLogRecord(),
    { ...fx.env, VIEWSESH_HOOK_LOG_DIR: linkLogDir },
    { now: new Date('2026-12-29T12:00:00.000Z') },
  );
  assert.equal(dirLinkRes.ok, false, 'symlink/junction log directory must be rejected');
  assert.deepEqual(fs.readdirSync(decoyDir), [], 'decoy directory behind symlink/junction must remain untouched');

  // Symlink daily log file must be refused via O_NOFOLLOW / lstatSync without modifying target.
  const fileLinkLogDir = path.join(fx.dir, 'file-link-logs');
  fs.mkdirSync(fileLinkLogDir, { recursive: true, mode: 0o700 });
  const decoyFile = path.join(fx.dir, 'decoy-target.txt');
  fs.writeFileSync(decoyFile, 'UNTOUCHED\n', 'utf8');
  let createdFileLink = false;
  try {
    fs.symlinkSync(decoyFile, path.join(fileLinkLogDir, 'issue-preflight-2026-12-29.jsonl'), 'file');
    createdFileLink = true;
  } catch (err) {
    const code = (err as { code?: string }).code;
    if (process.platform !== 'win32' || (code !== 'EPERM' && code !== 'EACCES')) throw err;
  }
  if (createdFileLink) {
    const fileLinkRes = core.appendComplianceLog(
      sampleLogRecord(),
      { ...fx.env, VIEWSESH_HOOK_LOG_DIR: fileLinkLogDir },
      { now: new Date('2026-12-29T12:00:00.000Z') },
    );
    assert.equal(fileLinkRes.ok, false, 'symlink daily log file must be rejected');
    assert.equal(fs.readFileSync(decoyFile, 'utf8'), 'UNTOUCHED\n', 'target file behind symlink must stay untouched');
  }

  // 2. Directory cap overflow unlinks oldest prior-day files first so today's append succeeds.
  const dirCapLogs = path.join(fx.dir, 'dir-cap-logs');
  fs.mkdirSync(dirCapLogs, { recursive: true, mode: 0o700 });
  fs.writeFileSync(path.join(dirCapLogs, 'issue-preflight-2026-12-20.jsonl'), 'a'.repeat(600), 'utf8');
  fs.writeFileSync(path.join(dirCapLogs, 'issue-preflight-2026-12-21.jsonl'), 'b'.repeat(600), 'utf8');
  fs.writeFileSync(path.join(dirCapLogs, 'issue-preflight-2026-12-22.jsonl'), 'c'.repeat(600), 'utf8');
  const pruneRes = core.appendComplianceLog(
    sampleLogRecord(),
    { ...fx.env, VIEWSESH_HOOK_LOG_DIR: dirCapLogs },
    { now: new Date('2026-12-29T12:00:00.000Z'), maxFileBytes: 4_096, maxDirBytes: 1_200 },
  );
  assert.equal(pruneRes.ok, true, `directory overflow should prune oldest prior-day files and succeed; got ${JSON.stringify(pruneRes)}`);
  assert.equal(fs.existsSync(path.join(dirCapLogs, 'issue-preflight-2026-12-20.jsonl')), false, 'oldest prior-day file must be pruned first');
  assert.equal(
    fs.existsSync(path.join(dirCapLogs, 'issue-preflight-2026-12-21.jsonl')),
    false,
    'second-oldest prior-day file must be pruned to stay under cap',
  );
  assert.equal(fs.existsSync(path.join(dirCapLogs, 'issue-preflight-2026-12-22.jsonl')), true, 'newest prior-day file fitting under cap should remain');
  assert.equal(fs.existsSync(path.join(dirCapLogs, 'issue-preflight-2026-12-29.jsonl')), true, 'active-day file must be appended');

  // 3. Active-day file cap reached -> skip append and return sanitized fail-open warning.
  const fileCapLogs = path.join(fx.dir, 'file-cap-logs');
  fs.mkdirSync(fileCapLogs, { recursive: true, mode: 0o700 });
  const fullToday = path.join(fileCapLogs, 'issue-preflight-2026-12-29.jsonl');
  fs.writeFileSync(fullToday, `${'x'.repeat(512)}\n`, 'utf8');
  const sizeBefore = fs.statSync(fullToday).size;
  const skipRes = core.appendComplianceLog(
    sampleLogRecord(),
    { ...fx.env, VIEWSESH_HOOK_LOG_DIR: fileCapLogs },
    { now: new Date('2026-12-29T12:00:00.000Z'), maxFileBytes: 512, maxDirBytes: 4_096 },
  );
  assert.equal(skipRes.ok, false, 'active-day cap reached must skip append');
  assert.equal(fs.statSync(fullToday).size, sizeBefore, 'capped daily file must not grow');
  if (!skipRes.ok) {
    assert.match(skipRes.warning, /issue-preflight/);
    assert.match(skipRes.warning, /cap|limit/i);
    assert.match(skipRes.warning, /hook maintainer/i);
    assert.match(skipRes.warning, /npm run check/);
    assert.deepEqual(p11.scanP11(skipRes.warning), [], 'cap warning must be P11-clean');
  }

  // 4. 30-day retention: daily files strictly older than 30 days are atomically unlinked.
  const retLogs = path.join(fx.dir, 'retention-logs');
  fs.mkdirSync(retLogs, { recursive: true, mode: 0o700 });
  fs.writeFileSync(path.join(retLogs, 'issue-preflight-2026-11-28.jsonl'), '{}\n', 'utf8'); // 31 days before 2026-12-29
  fs.writeFileSync(path.join(retLogs, 'issue-preflight-2026-12-01.jsonl'), '{}\n', 'utf8'); // 28 days before 2026-12-29
  const retRes = core.appendComplianceLog(sampleLogRecord(), { ...fx.env, VIEWSESH_HOOK_LOG_DIR: retLogs }, { now: new Date('2026-12-29T12:00:00.000Z') });
  assert.equal(retRes.ok, true);
  assert.equal(fs.existsSync(path.join(retLogs, 'issue-preflight-2026-11-28.jsonl')), false, 'file > 30 days old must be unlinked');
  assert.equal(fs.existsSync(path.join(retLogs, 'issue-preflight-2026-12-01.jsonl')), true, 'file <= 30 days old must be preserved');
  assert.equal(fs.existsSync(path.join(retLogs, 'issue-preflight-2026-12-29.jsonl')), true, 'active-day file must exist');

  // 5. Unwritable log path (a regular file where a directory is required) fails open with sanitized warning.
  const blockedLogPath = path.join(fx.dir, 'not-a-directory');
  fs.writeFileSync(blockedLogPath, 'blocking file\n', 'utf8');
  const unwritableRes = core.appendComplianceLog(
    sampleLogRecord(),
    { ...fx.env, VIEWSESH_HOOK_LOG_DIR: blockedLogPath },
    { now: new Date('2026-12-29T12:00:00.000Z') },
  );
  assert.equal(unwritableRes.ok, false, 'unwritable log path must return ok: false');
  if (!unwritableRes.ok) {
    assert.match(unwritableRes.warning, /hook maintainer/i, hint);
    assert.match(unwritableRes.warning, /npm run check/, hint);
    assert.deepEqual(p11.scanP11(unwritableRes.warning), [], `unwritable-dir warning must be P11-clean ${hint}`);
  }

  // 6. Seeded property sweep (>= 120 generated compliance-log cap, retention, and record trials).
  const rand = createPrng(seed);
  const pick = <T>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)]!;
  const allHarnesses: IssuePreflightHarness[] = ['claude-code', 'cursor', 'antigravity', 'codex', 'opencode'];
  const allSurfaces: IssuePreflightSurface[] = ['cli', 'tui', 'app', 'desktop'];
  const allOps: IssuePreflightOperation[] = ['create', 'edit', 'mcp'];
  const allDecisions: Array<'allow' | 'deny' | 'warn-allow'> = ['allow', 'deny', 'warn-allow'];
  const allOutcomes: Array<'pass' | 'withheld'> = ['pass', 'withheld'];
  const allScopes: Array<'viewsesh' | 'ambiguous'> = ['viewsesh', 'ambiguous'];
  const allRuleIds = ['REQ-HOK-601', 'REQ-HOK-602', 'REQ-HOK-603', 'REQ-HOK-604', 'REQ-HOK-606', 'HOK-605-ALIAS-CONFLICT'];

  const seededLogDir = path.join(fx.dir, 'seeded-cap-logs');
  fs.mkdirSync(seededLogDir, { recursive: true, mode: 0o700 });
  const seededEnv = { ...fx.env, VIEWSESH_HOOK_LOG_DIR: seededLogDir };

  for (let trial = 0; trial < 120; trial += 1) {
    const mode = trial % 4;
    const day = 1 + (trial % 28);
    const dayStr = String(day).padStart(2, '0');
    const nowDate = new Date(`2026-12-${dayStr}T12:00:00.000Z`);
    const rec = sampleLogRecord({
      timestamp: nowDate.toISOString(),
      harness: pick(allHarnesses),
      surface: pick(allSurfaces),
      operation: pick(allOps),
      decision: pick(allDecisions),
      exitCode: pick([0, 1, 2, 3]),
      ruleIds: rand() < 0.5 ? [] : [pick(allRuleIds)],
      validationOutcome: pick(allOutcomes),
      durationMs: Math.floor(rand() * 500),
      repoScope: pick(allScopes),
    });

    if (mode === 0) {
      // Valid write across randomized enum combinations and UTC dates.
      const res = core.appendComplianceLog(rec, seededEnv, { now: nowDate });
      assert.equal(res.ok, true, `trial=${trial} valid append must succeed: ${JSON.stringify(res)} ${hint}`);
      if (res.ok) {
        assert.equal(path.basename(res.path), `issue-preflight-2026-12-${dayStr}.jsonl`, `trial=${trial} daily filename ${hint}`);
        const lastLine = fs.readFileSync(res.path, 'utf8').trim().split('\n').at(-1) ?? '';
        assertValidLogSchema(lastLine, p11, `trial=${trial} seeded record ${hint}`);
      }
      continue;
    }

    if (mode === 1) {
      // Active-day file cap reached -> skip append and emit P11-clean warning.
      const capDir = path.join(fx.dir, `seeded-file-cap-${trial}`);
      fs.mkdirSync(capDir, { recursive: true, mode: 0o700 });
      const capFile = path.join(capDir, `issue-preflight-2026-12-${dayStr}.jsonl`);
      fs.writeFileSync(capFile, `${'x'.repeat(256)}\n`, 'utf8');
      const res = core.appendComplianceLog(rec, { ...fx.env, VIEWSESH_HOOK_LOG_DIR: capDir }, { now: nowDate, maxFileBytes: 256, maxDirBytes: 4_096 });
      assert.equal(res.ok, false, `trial=${trial} capped active-day file must skip append ${hint}`);
      if (!res.ok) {
        assert.match(res.warning, /cap|limit/i, `trial=${trial} ${hint}`);
        assert.match(res.warning, /hook maintainer/i, `trial=${trial} ${hint}`);
        assert.deepEqual(p11.scanP11(res.warning), [], `trial=${trial} P11 clean ${hint}`);
      }
      continue;
    }

    if (mode === 2) {
      // 30-day retention boundary: file aged (31 + k) days is unlinked; file aged (1 + m) days <= 30 is kept.
      const retDir = path.join(fx.dir, `seeded-ret-${trial}`);
      fs.mkdirSync(retDir, { recursive: true, mode: 0o700 });
      const oldDays = 31 + (trial % 15);
      const keepDays = 1 + (trial % 29);
      const oldDate = new Date(nowDate.getTime() - oldDays * 86_400_000).toISOString().slice(0, 10);
      const keepDate = new Date(nowDate.getTime() - keepDays * 86_400_000).toISOString().slice(0, 10);
      const oldFile = path.join(retDir, `issue-preflight-${oldDate}.jsonl`);
      const keepFile = path.join(retDir, `issue-preflight-${keepDate}.jsonl`);
      fs.writeFileSync(oldFile, '{}\n', 'utf8');
      fs.writeFileSync(keepFile, '{}\n', 'utf8');
      const res = core.appendComplianceLog(rec, { ...fx.env, VIEWSESH_HOOK_LOG_DIR: retDir }, { now: nowDate });
      assert.equal(res.ok, true, `trial=${trial} retention append must succeed ${hint}`);
      assert.equal(fs.existsSync(oldFile), false, `trial=${trial} file aged ${oldDays}d must be unlinked ${hint}`);
      assert.equal(fs.existsSync(keepFile), true, `trial=${trial} file aged ${keepDays}d must be kept ${hint}`);
      continue;
    }

    // Mode 3: Directory-cap overflow prunes oldest prior-day file first while preserving today's append.
    const dCapDir = path.join(fx.dir, `seeded-dcap-${trial}`);
    fs.mkdirSync(dCapDir, { recursive: true, mode: 0o700 });
    const olderDate = new Date(nowDate.getTime() - 10 * 86_400_000).toISOString().slice(0, 10);
    const newerDate = new Date(nowDate.getTime() - 2 * 86_400_000).toISOString().slice(0, 10);
    const olderFile = path.join(dCapDir, `issue-preflight-${olderDate}.jsonl`);
    const newerFile = path.join(dCapDir, `issue-preflight-${newerDate}.jsonl`);
    fs.writeFileSync(olderFile, 'a'.repeat(500), 'utf8');
    fs.writeFileSync(newerFile, 'b'.repeat(500), 'utf8');
    const res = core.appendComplianceLog(rec, { ...fx.env, VIEWSESH_HOOK_LOG_DIR: dCapDir }, { now: nowDate, maxFileBytes: 4_096, maxDirBytes: 1_000 });
    assert.equal(res.ok, true, `trial=${trial} directory-cap prune must succeed ${hint}`);
    assert.equal(fs.existsSync(olderFile), false, `trial=${trial} oldest prior-day file must be pruned first ${hint}`);
    assert.equal(fs.existsSync(newerFile), true, `trial=${trial} newer prior-day file fitting cap should remain ${hint}`);
  }
});

test('REQ-HOK-609 environment: real hook execution writes daily JSONL under viewsesh git-common-dir or isolated VIEWSESH_HOOK_LOG_DIR with zero foreign writes and fail-open error handling', async (t) => {
  const core = await loadCore();
  const p11 = await loadP11();
  assert.equal(fs.existsSync(CLI_MOD_PATH), true, `expected ${CLI_MOD_PATH} to exist`);

  const viewseshFx = makeTempGitRepo(t, 'viewsesh-ip-env-vs-', 'https://github.com/nobul-tech/viewsesh.git');
  const foreignFx = makeTempGitRepo(t, 'viewsesh-ip-env-for-', 'https://github.com/nobul-tech/aitools.git');

  // Create a linked git worktree of the disposable viewsesh checkout.
  const worktreeDir = path.join(viewseshFx.dir, 'wt-linked');
  viewseshFx.git('worktree', 'add', '-q', worktreeDir, '-b', 'wt-log-test');
  const expectedCommonLogDir = path.join(fs.realpathSync.native(path.join(viewseshFx.repoDir, '.git')), 'viewsesh', 'issue-preflight');

  // 1. With VIEWSESH_HOOK_LOG_DIR unset, resolveLogDir resolves strictly from hookRepoRoot's <git-common-dir> (main & worktree match).
  const envNoLogDir = { ...viewseshFx.env };
  delete envNoLogDir.VIEWSESH_HOOK_LOG_DIR;
  const resolvedMain = core.resolveLogDir(envNoLogDir, viewseshFx.repoDir);
  const resolvedWt = core.resolveLogDir(envNoLogDir, worktreeDir);
  assert.ok(resolvedMain !== null && resolvedWt !== null, 'resolveLogDir must resolve viewsesh git-common-dir');
  assert.equal(path.resolve(resolvedMain), path.resolve(expectedCommonLogDir));
  assert.equal(path.resolve(resolvedWt), path.resolve(expectedCommonLogDir));

  // Even when input.cwd is a foreign repo (or /tmp), viewsesh-targeted command logs to viewsesh checkout's <git-common-dir>, NEVER foreign .git!
  const crossRepoPayload = JSON.stringify({
    hook_event_name: 'PreToolUse',
    tool_name: 'Bash',
    tool_input: { command: 'gh -R nobul-tech/viewsesh issue create --title "bad" --body "inline"' },
    cwd: foreignFx.repoDir,
  });
  const crossRes = core.runIssuePreflightAdapter('claude', crossRepoPayload, envNoLogDir, {
    hookRepoRoot: worktreeDir,
    now: new Date('2026-12-29T15:00:00.000Z'),
  });
  assert.equal(crossRes.exitCode, 2, 'viewsesh-targeted command from foreign cwd must still deny');
  const expectedFile = path.join(expectedCommonLogDir, 'issue-preflight-2026-12-29.jsonl');
  assert.equal(fs.existsSync(expectedFile), true, 'log must be written under viewsesh checkout <git-common-dir>/viewsesh/issue-preflight/');
  assert.equal(fs.existsSync(path.join(foreignFx.repoDir, '.git', 'viewsesh')), false, 'foreign repo .git must never receive viewsesh logs');
  if (process.platform !== 'win32') {
    assert.equal(fs.statSync(expectedCommonLogDir).mode & 0o777, 0o700);
    assert.equal(fs.statSync(expectedFile).mode & 0o777, 0o600);
  }
  const commonLines = fs.readFileSync(expectedFile, 'utf8').trim().split('\n');
  assert.equal(commonLines.length, 1);
  assertValidLogSchema(commonLines[0], p11, 'viewsesh common-dir record');

  // 2. Real CLI subprocess with isolated VIEWSESH_HOOK_LOG_DIR logs viewsesh denials and ignores foreign repos.
  const isoLogDir = path.join(viewseshFx.dir, 'iso-subprocess-logs');
  const isoEnv = { ...viewseshFx.env, VIEWSESH_HOOK_LOG_DIR: isoLogDir };

  const subDeny = spawnSync(process.execPath, [CLI_MOD_PATH, '--via', 'claude'], {
    cwd: viewseshFx.repoDir,
    env: isoEnv,
    input: JSON.stringify({
      hook_event_name: 'PreToolUse',
      tool_name: 'Bash',
      tool_input: { command: 'gh issue create --title "bad" --body "inline"' },
      cwd: viewseshFx.repoDir,
    }),
    encoding: 'utf8',
    timeout: 15_000,
  });
  assert.equal(subDeny.status, 2);

  const subForeign = spawnSync(process.execPath, [CLI_MOD_PATH, '--via', 'claude'], {
    cwd: foreignFx.repoDir,
    env: isoEnv,
    input: JSON.stringify({
      hook_event_name: 'PreToolUse',
      tool_name: 'Bash',
      tool_input: { command: 'gh issue create --title "foreign" --body "inline"' },
      cwd: foreignFx.repoDir,
    }),
    encoding: 'utf8',
    timeout: 15_000,
  });
  assert.equal(subForeign.status, 0);
  assert.equal(subForeign.stdout, '');
  assert.equal(subForeign.stderr, '');

  const subFiles = fs.readdirSync(isoLogDir).filter((f) => /^issue-preflight-\d{4}-\d{2}-\d{2}\.jsonl$/.test(f));
  assert.equal(subFiles.length, 1);
  const subLines = fs.readFileSync(path.join(isoLogDir, subFiles[0]), 'utf8').trim().split('\n');
  assert.equal(subLines.length, 1, 'foreign repo subprocess call must write zero compliance log entries');
  assertValidLogSchema(subLines[0], p11, 'subprocess isolated log record');

  // 3. Unwritable VIEWSESH_HOOK_LOG_DIR fails open on a valid command with a sanitized stderr warning.
  const validBody = path.join(viewseshFx.repoDir, 'valid-body.md');
  fs.writeFileSync(
    validBody,
    [
      'Condensed: Verify fail-open compliance logging when the configured log path is unwritable.',
      '',
      '## Problem',
      '',
      'Log write errors must not block valid issue creation commands.',
      '',
      '## Specifications and features',
      '',
      '- **RFCs and requirements:** `RFC-0042` (`REQ-HOK-609`)',
      '- **Features and decisions:** `F-HOK-602`, `D2ffd-006`',
      '',
      '## Definition of done',
      '',
      '- [ ] Unwritable compliance log path emits a sanitized stderr warning and exits 0.',
      '',
      'Agent-Session: ses_example0000000000000002',
      '',
    ].join('\n'),
    'utf8',
  );
  const blockedFile = path.join(viewseshFx.dir, 'blocked-log-file');
  fs.writeFileSync(blockedFile, 'file-not-dir\n', 'utf8');
  const subUnwritable = spawnSync(process.execPath, [CLI_MOD_PATH, '--via', 'claude'], {
    cwd: viewseshFx.repoDir,
    env: { ...viewseshFx.env, VIEWSESH_HOOK_LOG_DIR: blockedFile },
    input: JSON.stringify({
      hook_event_name: 'PreToolUse',
      tool_name: 'Bash',
      tool_input: {
        command: `gh issue create --type Task --milestone v0.0 --title "governance: verify fail-open logging warning" --body-file "${validBody}"`,
      },
      cwd: viewseshFx.repoDir,
    }),
    encoding: 'utf8',
    timeout: 15_000,
  });
  assert.equal(subUnwritable.status, 0, `unwritable log dir on valid command must fail open with exit 0; stderr=${subUnwritable.stderr}`);
  assert.equal(subUnwritable.stdout, '');
  assert.match(subUnwritable.stderr, /hook maintainer/i);
  assert.match(subUnwritable.stderr, /npm run check/);
  assert.deepEqual(p11.scanP11(subUnwritable.stderr), [], 'unwritable log warning must be P11-clean');

  // 4. test-isolation.ts applyIsolation sets VIEWSESH_HOOK_LOG_DIR inside temp HOME on both POSIX and Windows.
  const isoMod = (await import(pathToFileURL(ISOLATION_MOD_PATH).href)) as {
    applyIsolation(home: string, env?: NodeJS.ProcessEnv, platform?: NodeJS.Platform): void;
  };
  const posixEnv: NodeJS.ProcessEnv = { GIT_DIR: '/should/be/removed' };
  isoMod.applyIsolation('/tmp/isolated-home', posixEnv, 'linux');
  assert.equal(posixEnv.VIEWSESH_HOOK_LOG_DIR, '/tmp/isolated-home/hook-logs');
  const winEnv: NodeJS.ProcessEnv = {};
  isoMod.applyIsolation('C:\\Temp\\isolated-home', winEnv, 'win32');
  assert.equal(winEnv.VIEWSESH_HOOK_LOG_DIR, 'C:\\Temp\\isolated-home\\hook-logs');
});

test('REQ-HOK-609: compliance log failure emits sanitized stderr warning alongside JSON-deny stdout on cursor beforeShellExecution and agy adapters', async (t) => {
  const core = await loadCore();
  const p11 = await loadP11();
  const fx = makeTempGitRepo(t, 'viewsesh-ip-log-warn-', 'https://github.com/nobul-tech/viewsesh.git');
  const blockedLogFile = path.join(fx.dir, 'blocked-log-file');
  fs.writeFileSync(blockedLogFile, 'file-blocks-mkdir\n', 'utf8');
  const env = { ...fx.env, VIEWSESH_HOOK_LOG_DIR: blockedLogFile };

  // Cursor beforeShellExecution JSON deny with unwritable log path emits JSON deny on stdout AND sanitized warning on stderr.
  const cursorRes = core.runIssuePreflightAdapter(
    'cursor',
    JSON.stringify({
      hook_event_name: 'beforeShellExecution',
      cursor_version: '2.4.0',
      command: 'gh issue create --title "bad" --body "inline"',
      cwd: fx.repoDir,
    }),
    env,
    { hookRepoRoot: fx.repoDir },
  );
  assert.equal(cursorRes.exitCode, 0);
  assert.equal((JSON.parse(cursorRes.stdout) as { permission?: string }).permission, 'deny');
  assert.match(cursorRes.stderr, /hook maintainer/i, `cursor JSON-deny must surface log failure warning on stderr; got "${cursorRes.stderr}"`);
  assert.match(cursorRes.stderr, /npm run check/);
  assert.deepEqual(p11.scanP11(cursorRes.stderr), [], 'cursor log warning must be P11-clean');
  assert.ok(Buffer.byteLength(cursorRes.stdout + cursorRes.stderr, 'utf8') <= 8_192, 'combined cursor stdout+stderr must stay <= 8,192 B');

  // Antigravity JSON deny with unwritable log path emits JSON deny on stdout AND sanitized warning on stderr.
  const agyRes = core.runIssuePreflightAdapter(
    'agy',
    JSON.stringify({
      hookEventName: 'PreToolUse',
      conversationId: 'conv-log-warn',
      rootConversationId: 'conv-log-warn',
      cwd: fx.repoDir,
      toolCall: {
        id: 'tc-log-warn',
        name: 'run_command',
        args: { CommandLine: 'gh issue create --title "bad" --body "inline"' },
      },
    }),
    env,
    { hookRepoRoot: fx.repoDir },
  );
  assert.equal(agyRes.exitCode, 0);
  assert.equal((JSON.parse(agyRes.stdout) as { decision?: string }).decision, 'deny');
  assert.match(agyRes.stderr, /hook maintainer/i, `agy JSON-deny must surface log failure warning on stderr; got "${agyRes.stderr}"`);
  assert.match(agyRes.stderr, /npm run check/);
  assert.deepEqual(p11.scanP11(agyRes.stderr), [], 'agy log warning must be P11-clean');
  assert.ok(Buffer.byteLength(agyRes.stdout + agyRes.stderr, 'utf8') <= 8_192, 'combined agy stdout+stderr must stay <= 8,192 B');
});

test('REQ-HOK-609: appendComplianceLog reports sanitized REQ-HRN-071 diagnostics on rejected ruleIds and defaulted record fields', async (t) => {
  const core = await loadCore();
  const p11 = await loadP11();
  const fx = makeTempGitRepo(t, 'viewsesh-ip-hok609-sanitize-', 'https://github.com/nobul-tech/viewsesh.git');

  const extractDiag = (res: unknown): string => {
    const r = res as { warnings?: unknown; warning?: unknown };
    if (Array.isArray(r.warnings)) return r.warnings.filter((w): w is string => typeof w === 'string').join('\n');
    if (typeof r.warning === 'string') return r.warning;
    return '';
  };

  // appendComplianceLog / sanitizeRecord reports rejected ruleIds and invalid/defaulted fields via sanitized warnings/warning.
  const okLogDir = path.join(fx.dir, 'ok-logs');
  const okEnv = { ...fx.env, VIEWSESH_HOOK_LOG_DIR: okLogDir };
  const plantedSecret = buildPlantedSecrets()[0];
  const plantedEmail = buildPlantedEmails()[0];

  // 1. Rejected ruleIds (3 invalid entries: malformed string, planted secret, non-string) while keeping valid REQ-HOK-601.
  const badRuleIdsRes = core.appendComplianceLog(
    sampleLogRecord({
      ruleIds: ['REQ-HOK-601', 'bad rule id!', plantedSecret, 123 as unknown as string],
    }),
    okEnv,
    { now: new Date('2026-12-29T12:00:00.000Z') },
  );
  assert.equal(badRuleIdsRes.ok, true, `appendComplianceLog should still write sanitized record: ${JSON.stringify(badRuleIdsRes)}`);
  if (badRuleIdsRes.ok) {
    const lastLine = fs.readFileSync(badRuleIdsRes.path, 'utf8').trim().split('\n').at(-1) ?? '';
    const parsed = assertValidLogSchema(lastLine, p11, 'rejected ruleIds written record');
    assert.deepEqual(parsed.ruleIds, ['REQ-HOK-601'], 'valid ruleIds must be kept and invalid ruleIds excluded from JSONL');
  }
  const ruleDiag = extractDiag(badRuleIdsRes);
  assert.ok(ruleDiag.length > 0, `appendComplianceLog must return sanitized warnings/warning for rejected ruleIds; got ${JSON.stringify(badRuleIdsRes)}`);
  assert.match(ruleDiag, /REQ-HRN-071/);
  assert.match(ruleDiag, /\b3\b/, `expected rejected ruleIds count 3 in diagnostic; got "${ruleDiag}"`);
  assert.match(ruleDiag, /ruleIds?/i);
  assert.match(ruleDiag, /hook maintainer/i);
  assert.match(ruleDiag, /npm run check/);
  assert.equal(ruleDiag.includes('bad rule id!'), false, 'zero-echo: diagnostic must not echo raw rejected ruleId');
  assert.equal(ruleDiag.includes(plantedSecret), false, 'zero-echo: diagnostic must not echo planted secret');
  assert.deepEqual(p11.scanP11(ruleDiag), [], 'ruleIds diagnostic must be P11-clean');

  // 1b. Non-array ruleIds (string and number) must default to [] and emit sanitized REQ-HRN-071 warning naming ruleIds.
  for (const [label, badRuleIds] of [
    ['string ruleIds', `not-an-array-${plantedSecret}` as unknown as string[]],
    ['numeric ruleIds', 42 as unknown as string[]],
  ] as const) {
    const nonArrRes = core.appendComplianceLog(sampleLogRecord({ ruleIds: badRuleIds }), okEnv, { now: new Date('2026-12-29T12:00:30.000Z') });
    assert.equal(nonArrRes.ok, true, `${label}: appendComplianceLog should still write sanitized record`);
    if (nonArrRes.ok) {
      const lastLine = fs.readFileSync(nonArrRes.path, 'utf8').trim().split('\n').at(-1) ?? '';
      const parsed = assertValidLogSchema(lastLine, p11, `${label} written record`);
      assert.deepEqual(parsed.ruleIds, [], `${label}: non-array ruleIds must sanitize to empty array`);
    }
    const nonArrDiag = extractDiag(nonArrRes);
    assert.ok(nonArrDiag.length > 0, `${label}: must emit sanitized REQ-HRN-071 warning; got ${JSON.stringify(nonArrRes)}`);
    assert.match(nonArrDiag, /REQ-HRN-071/, `${label}: warning must cite REQ-HRN-071`);
    assert.match(nonArrDiag, /\bruleIds\b/, `${label}: warning must name ruleIds`);
    assert.match(nonArrDiag, /hook maintainer/i, `${label}: warning must name hook maintainer`);
    assert.match(nonArrDiag, /npm run check/, `${label}: warning must name npm run check`);
    assert.equal(nonArrDiag.includes(plantedSecret), false, `${label}: zero-echo violated`);
    assert.deepEqual(p11.scanP11(nonArrDiag), [], `${label}: warning must be P11-clean`);
  }

  // 2. All 9 defaulted sanitizeRecord fields verified both individually and together (zero OR-masking).
  const singleFieldMutations: Array<{ field: string; override: Partial<IssuePreflightLogRecord>; rawToken?: string }> = [
    { field: 'timestamp', override: { timestamp: `not-iso-${plantedEmail}` }, rawToken: plantedEmail },
    { field: 'harness', override: { harness: 'unknown-harness' as unknown as IssuePreflightHarness }, rawToken: 'unknown-harness' },
    { field: 'surface', override: { surface: 'unknown-surface' as unknown as IssuePreflightSurface }, rawToken: 'unknown-surface' },
    { field: 'operation', override: { operation: 'delete' as unknown as IssuePreflightOperation }, rawToken: 'delete' },
    { field: 'decision', override: { decision: 'maybe' as unknown as 'allow' }, rawToken: 'maybe' },
    { field: 'exitCode', override: { exitCode: 1.5 } },
    { field: 'validationOutcome', override: { validationOutcome: 'unknown-outcome' as unknown as 'pass' }, rawToken: 'unknown-outcome' },
    { field: 'durationMs', override: { durationMs: -7 } },
    { field: 'repoScope', override: { repoScope: plantedEmail as unknown as 'viewsesh' }, rawToken: plantedEmail },
  ];

  for (const mut of singleFieldMutations) {
    const singleRes = core.appendComplianceLog(sampleLogRecord(mut.override), okEnv, { now: new Date('2026-12-29T12:01:00.000Z') });
    assert.equal(singleRes.ok, true, `field=${mut.field}: appendComplianceLog should still write defaulted record`);
    if (singleRes.ok) {
      const lastLine = fs.readFileSync(singleRes.path, 'utf8').trim().split('\n').at(-1) ?? '';
      assertValidLogSchema(lastLine, p11, `single defaulted field ${mut.field}`);
    }
    const singleDiag = extractDiag(singleRes);
    assert.ok(singleDiag.length > 0, `field=${mut.field}: must return sanitized warnings/warning; got ${JSON.stringify(singleRes)}`);
    assert.match(singleDiag, /REQ-HRN-071/, `field=${mut.field}: diagnostic must cite REQ-HRN-071`);
    assert.match(
      singleDiag,
      new RegExp(`\\b${mut.field}\\b`),
      `field=${mut.field}: diagnostic must specifically name defaulted field "${mut.field}"; got "${singleDiag}"`,
    );
    assert.match(singleDiag, /hook maintainer/i, `field=${mut.field}: diagnostic must name hook maintainer`);
    assert.match(singleDiag, /npm run check/, `field=${mut.field}: diagnostic must name npm run check`);
    if (mut.rawToken !== undefined) {
      assert.equal(singleDiag.includes(mut.rawToken), false, `field=${mut.field}: zero-echo violated for raw value`);
    }
    assert.deepEqual(p11.scanP11(singleDiag), [], `field=${mut.field}: diagnostic must be P11-clean`);
  }

  // Combined mutation across all 9 fields simultaneously must report every one of the 9 field names.
  const badFieldsRes = core.appendComplianceLog(
    {
      schemaVersion: 1,
      timestamp: 'not-an-iso-timestamp',
      harness: 'unknown-harness' as unknown as IssuePreflightHarness,
      surface: 'unknown-surface' as unknown as IssuePreflightSurface,
      operation: 'delete' as unknown as IssuePreflightOperation,
      decision: 'maybe' as unknown as 'allow',
      exitCode: 1.5,
      ruleIds: ['REQ-HOK-601'],
      validationOutcome: 'unknown' as unknown as 'pass',
      durationMs: -7,
      repoScope: plantedEmail as unknown as 'viewsesh',
    },
    okEnv,
    { now: new Date('2026-12-29T12:01:30.000Z') },
  );
  assert.equal(badFieldsRes.ok, true, `appendComplianceLog should still write defaulted closed-enum record: ${JSON.stringify(badFieldsRes)}`);
  if (badFieldsRes.ok) {
    const lastLine = fs.readFileSync(badFieldsRes.path, 'utf8').trim().split('\n').at(-1) ?? '';
    assertValidLogSchema(lastLine, p11, 'defaulted fields written record');
  }
  const fieldsDiag = extractDiag(badFieldsRes);
  assert.ok(fieldsDiag.length > 0, `appendComplianceLog must return sanitized warnings/warning for defaulted fields; got ${JSON.stringify(badFieldsRes)}`);
  assert.match(fieldsDiag, /REQ-HRN-071/);
  for (const mut of singleFieldMutations) {
    assert.match(fieldsDiag, new RegExp(`\\b${mut.field}\\b`), `combined diagnostic must name defaulted field "${mut.field}"; got "${fieldsDiag}"`);
  }
  assert.match(fieldsDiag, /hook maintainer/i);
  assert.match(fieldsDiag, /npm run check/);
  assert.equal(fieldsDiag.includes(plantedEmail), false, 'zero-echo: diagnostic must not echo planted email');
  assert.deepEqual(p11.scanP11(fieldsDiag), [], 'defaulted-fields diagnostic must be P11-clean');

  // 3. Paired positive control — valid record produces zero warnings.
  const cleanRecRes = core.appendComplianceLog(sampleLogRecord(), okEnv, { now: new Date('2026-12-29T12:02:00.000Z') });
  assert.equal(cleanRecRes.ok, true);
  assert.equal(extractDiag(cleanRecRes), '', `clean log record must emit zero warnings; got ${JSON.stringify(cleanRecRes)}`);
});

test('REQ-HOK-609: compliance log failure surfaces bounded pre-emission-validated warnings alongside exit-2 denials on Claude Code and Cursor preToolUse', async (t) => {
  const core = await loadCore();
  const p11 = await loadP11();
  const fx = makeTempGitRepo(t, 'viewsesh-ip-hok609-denials-', 'https://github.com/nobul-tech/viewsesh.git');
  const okLogDir = path.join(fx.dir, 'ok-logs');
  const okEnv = { ...fx.env, VIEWSESH_HOOK_LOG_DIR: okLogDir };

  // Log failure on denial surfaces bounded pre-emission-validated REQ-HOK-609 warning on Claude Code and Cursor preToolUse.
  const blockedLogFile = path.join(fx.dir, 'blocked-log-denial');
  fs.writeFileSync(blockedLogFile, 'regular-file-blocks-mkdir\n', 'utf8');
  const blockedEnv = { ...fx.env, VIEWSESH_HOOK_LOG_DIR: blockedLogFile };

  // B1: Claude Code (--via claude, exit 2 denial) with unwritable log path.
  const claudePayload = JSON.stringify({
    hook_event_name: 'PreToolUse',
    tool_name: 'Bash',
    tool_input: { command: 'gh issue create --title "bad" --body "inline"' },
    cwd: fx.repoDir,
  });
  const claudeDeny = core.runIssuePreflightAdapter('claude', claudePayload, blockedEnv, { hookRepoRoot: fx.repoDir });
  assert.equal(claudeDeny.exitCode, 2, 'Claude Code denial must preserve exit 2');
  assert.equal(claudeDeny.stdout, '', 'Claude Code denial must keep stdout empty');
  assert.match(claudeDeny.stderr, /--body-file/, 'Claude Code denial must preserve original denial reason');
  assert.match(claudeDeny.stderr, /compliance log|REQ-HOK-609/i, `Claude Code denial must surface compliance-log warning; got "${claudeDeny.stderr}"`);
  assert.match(claudeDeny.stderr, /hook maintainer/i, 'Claude Code log warning must name hook maintainer');
  assert.match(claudeDeny.stderr, /npm run check/, 'Claude Code log warning must include npm run check');
  assert.ok(Buffer.byteLength(claudeDeny.stderr, 'utf8') <= core.MAX_COMBINED_OUTPUT_BYTES, 'Claude Code combined output must stay <= 8,192 B');
  assert.equal(
    core.validatePreEmission({ harness: 'claude-code', stdout: claudeDeny.stdout, stderr: claudeDeny.stderr }).ok,
    true,
    'Claude Code denial + log warning must pass REQ-HOK-608 pre-emission validation',
  );
  assert.equal(claudeDeny.stderr.includes(blockedLogFile), false, 'Claude Code warning must not leak raw log path');
  assert.deepEqual(p11.scanP11(claudeDeny.stderr), [], 'Claude Code denial + log warning must be P11-clean');

  // B2: Cursor preToolUse (exit 2 denial) with unwritable log path.
  const cursorPrePayload = JSON.stringify({
    hook_event_name: 'PreToolUse',
    cursor_version: '2.4.0',
    tool_name: 'run_terminal_command',
    tool_input: { command: 'gh issue create --title "bad" --body "inline"' },
    cwd: fx.repoDir,
  });
  const cursorPreDeny = core.runIssuePreflightAdapter('cursor', cursorPrePayload, blockedEnv, { hookRepoRoot: fx.repoDir });
  assert.equal(cursorPreDeny.exitCode, 2, 'Cursor preToolUse denial must preserve exit 2');
  assert.equal(cursorPreDeny.stdout, '', 'Cursor preToolUse denial must keep stdout empty');
  assert.match(cursorPreDeny.stderr, /--body-file/, 'Cursor preToolUse denial must preserve original denial reason');
  assert.match(
    cursorPreDeny.stderr,
    /compliance log|REQ-HOK-609/i,
    `Cursor preToolUse denial must surface compliance-log warning; got "${cursorPreDeny.stderr}"`,
  );
  assert.match(cursorPreDeny.stderr, /hook maintainer/i);
  assert.match(cursorPreDeny.stderr, /npm run check/);
  assert.ok(Buffer.byteLength(cursorPreDeny.stderr, 'utf8') <= core.MAX_COMBINED_OUTPUT_BYTES, 'Cursor preToolUse combined output must stay <= 8,192 B');
  assert.equal(
    core.validatePreEmission({ harness: 'cursor', cursorEvent: 'preToolUse', stdout: cursorPreDeny.stdout, stderr: cursorPreDeny.stderr }).ok,
    true,
    'Cursor preToolUse denial + log warning must pass REQ-HOK-608 pre-emission validation',
  );
  assert.equal(cursorPreDeny.stderr.includes(blockedLogFile), false, 'Cursor preToolUse warning must not leak raw log path');
  assert.deepEqual(p11.scanP11(cursorPreDeny.stderr), [], 'Cursor preToolUse denial + log warning must be P11-clean');

  // Paired positive controls — writable log dir emits zero compliance-log failure warnings on exit-2 denials.
  const claudeOk = core.runIssuePreflightAdapter('claude', claudePayload, okEnv, { hookRepoRoot: fx.repoDir });
  assert.equal(claudeOk.exitCode, 2);
  assert.doesNotMatch(claudeOk.stderr, /compliance log/i, 'writable log dir must emit zero compliance-log warnings on Claude Code denial');

  const cursorOk = core.runIssuePreflightAdapter('cursor', cursorPrePayload, okEnv, { hookRepoRoot: fx.repoDir });
  assert.equal(cursorOk.exitCode, 2);
  assert.doesNotMatch(cursorOk.stderr, /compliance log/i, 'writable log dir must emit zero compliance-log warnings on Cursor preToolUse denial');
});

test('REQ-HOK-609: compliance log failure surfaces bounded pre-emission-validated warnings alongside Codex PreToolUse shell and MCP denials', async (t) => {
  const core = await loadCore();
  const p11 = await loadP11();
  const fx = makeTempGitRepo(t, 'viewsesh-ip-hok609-codex-', 'https://github.com/nobul-tech/viewsesh.git');
  const okLogDir = path.join(fx.dir, 'ok-logs');
  const okEnv = { ...fx.env, VIEWSESH_HOOK_LOG_DIR: okLogDir };
  const blockedLogFile = path.join(fx.dir, 'blocked-log-codex');
  fs.writeFileSync(blockedLogFile, 'regular-file-blocks-mkdir\n', 'utf8');
  const blockedEnv = { ...fx.env, VIEWSESH_HOOK_LOG_DIR: blockedLogFile };

  // Codex PreToolUse (codex.ts subprocess, shell denial AND MCP denial) with unwritable log path.
  const runCodex = (payload: unknown, envObj: Record<string, string | undefined>) => {
    const res = spawnSync(process.execPath, [CODEX_SCRIPT], {
      cwd: fx.repoDir,
      env: envObj,
      input: JSON.stringify(payload),
      encoding: 'utf8',
      timeout: 15_000,
    });
    assert.equal(res.status, 0, `codex.ts must exit 0; status=${String(res.status)} stderr=${res.stderr}`);
    const parsed = JSON.parse(res.stdout) as {
      hookSpecificOutput?: { hookEventName?: string; permissionDecision?: string; permissionDecisionReason?: string };
      systemMessage?: string;
    };
    return { raw: res, parsed };
  };

  const codexShellDeny = runCodex(
    {
      session_id: 'codex-log-fail-1',
      turn_id: 'turn-1',
      cwd: fx.repoDir,
      hook_event_name: 'PreToolUse',
      tool_use_id: 'tool-1',
      tool_name: 'Bash',
      tool_input: { command: 'gh issue create --title "bad" --body "inline"' },
    },
    blockedEnv,
  );
  assert.equal(codexShellDeny.parsed.hookSpecificOutput?.hookEventName, 'PreToolUse');
  assert.equal(codexShellDeny.parsed.hookSpecificOutput?.permissionDecision, 'deny', 'Codex shell denial must preserve permissionDecision: deny');
  assert.match(codexShellDeny.parsed.hookSpecificOutput?.permissionDecisionReason ?? '', /--body-file/, 'Codex denial must preserve --body-file reason');
  const codexShellCarrier = [
    codexShellDeny.parsed.systemMessage ?? '',
    codexShellDeny.parsed.hookSpecificOutput?.permissionDecisionReason ?? '',
    codexShellDeny.raw.stderr,
  ].join('\n');
  assert.match(
    codexShellCarrier,
    /compliance log|REQ-HOK-609/i,
    `Codex shell denial must surface compliance-log failure warning; stdout=${codexShellDeny.raw.stdout} stderr=${codexShellDeny.raw.stderr}`,
  );
  assert.match(codexShellCarrier, /hook maintainer/i);
  assert.match(codexShellCarrier, /npm run check/);
  const codexShellCombined = `${codexShellDeny.raw.stdout}${codexShellDeny.raw.stderr}`;
  assert.ok(Buffer.byteLength(codexShellCombined, 'utf8') <= core.MAX_COMBINED_OUTPUT_BYTES, 'Codex combined output must stay <= 8,192 B');
  assert.equal(
    core.validatePreEmission({ harness: 'codex', stdout: codexShellDeny.raw.stdout, stderr: codexShellDeny.raw.stderr }).ok,
    true,
    'Codex denial + log warning must pass REQ-HOK-608 pre-emission validation',
  );
  assert.equal(codexShellCombined.includes(blockedLogFile), false, 'Codex warning must not leak raw log path');
  assert.deepEqual(p11.scanP11(codexShellCombined), [], 'Codex denial + log warning must be P11-clean');

  const codexMcpDeny = runCodex(
    {
      session_id: 'codex-log-fail-2',
      turn_id: 'turn-2',
      cwd: fx.repoDir,
      hook_event_name: 'PreToolUse',
      tool_use_id: 'tool-2',
      tool_name: 'mcp__github__create_issue',
      tool_input: { owner: 'nobul-tech', repo: 'viewsesh' },
    },
    blockedEnv,
  );
  assert.equal(codexMcpDeny.parsed.hookSpecificOutput?.hookEventName, 'PreToolUse');
  assert.equal(codexMcpDeny.parsed.hookSpecificOutput?.permissionDecision, 'deny', 'Codex MCP denial must preserve permissionDecision: deny');
  assert.match(
    codexMcpDeny.parsed.hookSpecificOutput?.permissionDecisionReason ?? '',
    /REQ-HOK-606|create_issue/,
    'Codex MCP denial must preserve REQ-HOK-606 / create_issue denial reason',
  );
  const codexMcpCarrier = [
    codexMcpDeny.parsed.systemMessage ?? '',
    codexMcpDeny.parsed.hookSpecificOutput?.permissionDecisionReason ?? '',
    codexMcpDeny.raw.stderr,
  ].join('\n');
  assert.match(
    codexMcpCarrier,
    /compliance log|REQ-HOK-609/i,
    `Codex MCP denial must surface compliance-log failure warning; stdout=${codexMcpDeny.raw.stdout} stderr=${codexMcpDeny.raw.stderr}`,
  );
  assert.match(codexMcpCarrier, /hook maintainer/i, 'Codex MCP log warning must name hook maintainer');
  assert.match(codexMcpCarrier, /npm run check/, 'Codex MCP log warning must include npm run check');
  const codexMcpCombined = `${codexMcpDeny.raw.stdout}${codexMcpDeny.raw.stderr}`;
  assert.ok(Buffer.byteLength(codexMcpCombined, 'utf8') <= core.MAX_COMBINED_OUTPUT_BYTES, 'Codex MCP combined output must stay <= 8,192 B');
  assert.equal(
    core.validatePreEmission({ harness: 'codex', stdout: codexMcpDeny.raw.stdout, stderr: codexMcpDeny.raw.stderr }).ok,
    true,
    'Codex MCP denial + log warning must pass REQ-HOK-608 pre-emission validation',
  );
  assert.equal(codexMcpCombined.includes(blockedLogFile), false, 'Codex MCP warning must not leak raw log path');
  assert.deepEqual(p11.scanP11(codexMcpCombined), [], 'Codex MCP denial + log warning must be P11-clean');

  // Paired positive control — writable log dir emits zero compliance-log failure warnings on Codex denial.
  const codexOk = runCodex(
    {
      session_id: 'codex-log-ok',
      turn_id: 'turn-1',
      cwd: fx.repoDir,
      hook_event_name: 'PreToolUse',
      tool_use_id: 'tool-1',
      tool_name: 'Bash',
      tool_input: { command: 'gh issue create --title "bad" --body "inline"' },
    },
    okEnv,
  );
  assert.equal(codexOk.parsed.hookSpecificOutput?.permissionDecision, 'deny');
  assert.doesNotMatch(
    `${codexOk.raw.stdout}${codexOk.raw.stderr}`,
    /compliance log/i,
    'writable log dir must emit zero compliance-log warnings on Codex denial',
  );
});

test('REQ-HOK-609: runIssuePreflightAdapter surfaces bounded REQ-HOK-609 compliance-log failure warning on warn-allow across claude, cursor, and agy', async (t) => {
  const core = await loadCore();
  const p11 = await loadP11();
  const fx = makeTempGitRepo(t, 'viewsesh-ip-hok609-warnallow-', 'https://github.com/nobul-tech/viewsesh.git');

  type RunAdapterWithLintPath = (
    via: 'claude' | 'cursor' | 'agy',
    stdin: string | Buffer,
    env?: Readonly<Record<string, string | undefined>>,
    opts?: IssuePreflightOptions & { lintScriptPath?: string },
  ) => WireResponse;
  const runAdapter = core.runIssuePreflightAdapter as RunAdapterWithLintPath;

  const bodyFile = path.join(fx.repoDir, 'warn-allow-body.md');
  fs.writeFileSync(bodyFile, 'Condensed: Placeholder body to reach missing lint script fail-open path.\n', 'utf8');
  const missingLintScript = path.join(fx.dir, 'nonexistent-issue-lint.mjs');

  const blockedLogFile = path.join(fx.dir, 'blocked-log-warn-allow');
  fs.writeFileSync(blockedLogFile, 'regular-file-blocks-mkdir\n', 'utf8');
  const blockedEnv = { ...fx.env, VIEWSESH_HOOK_LOG_DIR: blockedLogFile };

  const cmd = 'gh issue create --type Task --milestone v0.0 --title "governance: warn allow log check" --body-file warn-allow-body.md';

  const surfaces: Array<{
    label: string;
    via: 'claude' | 'cursor' | 'agy';
    harness: IssuePreflightHarness;
    cursorEvent?: 'preToolUse' | 'beforeShellExecution';
    payload: string;
  }> = [
    {
      label: 'claude',
      via: 'claude',
      harness: 'claude-code',
      payload: JSON.stringify({
        hook_event_name: 'PreToolUse',
        tool_name: 'Bash',
        tool_input: { command: cmd },
        cwd: fx.repoDir,
      }),
    },
    {
      label: 'cursor beforeShellExecution',
      via: 'cursor',
      harness: 'cursor',
      cursorEvent: 'beforeShellExecution',
      payload: JSON.stringify({
        hook_event_name: 'beforeShellExecution',
        cursor_version: '2.4.0',
        command: cmd,
        cwd: fx.repoDir,
      }),
    },
    {
      label: 'cursor preToolUse',
      via: 'cursor',
      harness: 'cursor',
      cursorEvent: 'preToolUse',
      payload: JSON.stringify({
        hook_event_name: 'PreToolUse',
        cursor_version: '2.4.0',
        tool_name: 'run_terminal_command',
        tool_input: { command: cmd },
        cwd: fx.repoDir,
      }),
    },
    {
      label: 'agy',
      via: 'agy',
      harness: 'antigravity',
      payload: JSON.stringify({
        hookEventName: 'PreToolUse',
        conversationId: 'conv-warn-allow',
        rootConversationId: 'conv-warn-allow',
        cwd: fx.repoDir,
        toolCall: { id: 'tc-warn-allow', name: 'run_command', args: { CommandLine: cmd } },
      }),
    },
  ];

  const assertSeparateHok604AndHok609Lines = (text: string, label: string) => {
    const lines = text
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l !== '');
    const hok604Line = lines.find((l) => /REQ-HOK-604/.test(l) && !/REQ-HOK-609/.test(l));
    const hok609Line = lines.find((l) => /REQ-HOK-609/.test(l) && !/REQ-HOK-604/.test(l));
    assert.ok(hok604Line, `${label}: expected dedicated REQ-HOK-604 fail-open line; got ${JSON.stringify(lines)}`);
    assert.ok(hok609Line, `${label}: expected dedicated REQ-HOK-609 compliance-log line; got ${JSON.stringify(lines)}`);
    assert.notStrictEqual(hok604Line, hok609Line, `${label}: REQ-HOK-604 and REQ-HOK-609 warnings must be on separate lines`);
    assert.match(hok609Line, /compliance\s+log/i, `${label}: REQ-HOK-609 line must name compliance log; got "${hok609Line}"`);
    assert.match(
      hok609Line,
      /failed|unwritable|cap|skip|cannot|unable|error/i,
      `${label}: REQ-HOK-609 line must state failure/cap reason; got "${hok609Line}"`,
    );
    assert.match(hok609Line, /hook maintainer/i, `${label}: REQ-HOK-609 line must name hook maintainer; got "${hok609Line}"`);
    assert.match(hok609Line, /npm run check/, `${label}: REQ-HOK-609 line must include npm run check; got "${hok609Line}"`);
  };

  // Unwritable VIEWSESH_HOOK_LOG_DIR on warn-allow must preserve REQ-HOK-604 AND surface dedicated REQ-HOK-609 line on all 4 surfaces.
  for (const s of surfaces) {
    const wire = runAdapter(s.via, s.payload, blockedEnv, {
      hookRepoRoot: fx.repoDir,
      lintScriptPath: missingLintScript,
    });
    assert.equal(wire.exitCode, 0, `${s.label}: warn-allow must exit 0`);
    assert.equal(wire.stdout, '', `${s.label}: warn-allow must keep stdout empty`);
    assertSeparateHok604AndHok609Lines(wire.stderr, `${s.label} warn-allow`);
    assert.ok(Buffer.byteLength(wire.stderr, 'utf8') <= core.MAX_COMBINED_OUTPUT_BYTES, `${s.label}: stderr must stay <= 8,192 B`);
    assert.equal(
      core.validatePreEmission({
        harness: s.harness,
        stdout: wire.stdout,
        stderr: wire.stderr,
        ...(s.cursorEvent !== undefined ? { cursorEvent: s.cursorEvent } : {}),
      }).ok,
      true,
      `${s.label}: combined warn-allow + log warning must pass REQ-HOK-608 validatePreEmission`,
    );
    assert.equal(wire.stderr.includes(blockedLogFile), false, `${s.label}: warning must not echo raw blockedLogFile path`);
    assert.deepEqual(p11.scanP11(wire.stderr), [], `${s.label}: combined stderr must be P11-clean`);
  }

  // Codex subprocess (codex.ts) warn-allow + unwritable VIEWSESH_HOOK_LOG_DIR must surface bounded, pre-emission-validated REQ-HOK-604 + REQ-HOK-609 lines via systemMessage.
  const runCodexWarnAllow = (envObj: Record<string, string | undefined>) => {
    const res = spawnSync(process.execPath, [CODEX_SCRIPT], {
      cwd: fx.repoDir,
      env: { ...envObj, VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT: missingLintScript },
      input: JSON.stringify({
        session_id: 'codex-warn-allow-log',
        turn_id: 'turn-1',
        cwd: fx.repoDir,
        hook_event_name: 'PreToolUse',
        tool_use_id: 'tool-1',
        tool_name: 'Bash',
        tool_input: { command: cmd },
      }),
      encoding: 'utf8',
      timeout: 15_000,
    });
    assert.equal(res.error, undefined, `codex warn-allow spawn error: ${String(res.error)}`);
    assert.equal(res.status, 0, `codex warn-allow must exit 0; status=${String(res.status)} stderr=${res.stderr}`);
    const parsed = JSON.parse(res.stdout) as {
      hookSpecificOutput?: { permissionDecision?: string };
      systemMessage?: string;
    };
    return { res, parsed };
  };

  const codexBlocked = runCodexWarnAllow(blockedEnv);
  assert.equal(codexBlocked.parsed.hookSpecificOutput?.permissionDecision, undefined, 'codex warn-allow must not deny');
  assert.equal(typeof codexBlocked.parsed.systemMessage, 'string', `codex warn-allow must emit systemMessage; stdout=${codexBlocked.res.stdout}`);
  assertSeparateHok604AndHok609Lines(codexBlocked.parsed.systemMessage ?? '', 'codex warn-allow');
  const codexBlockedCombined = `${codexBlocked.res.stdout}${codexBlocked.res.stderr}`;
  assert.ok(Buffer.byteLength(codexBlockedCombined, 'utf8') <= core.MAX_COMBINED_OUTPUT_BYTES, 'codex warn-allow combined output must stay <= 8,192 B');
  assert.equal(
    core.validatePreEmission({ harness: 'codex', stdout: codexBlocked.res.stdout, stderr: codexBlocked.res.stderr }).ok,
    true,
    'codex warn-allow + log warning must pass REQ-HOK-608 validatePreEmission',
  );
  assert.equal(codexBlockedCombined.includes(blockedLogFile), false, 'codex warn-allow must not echo raw blockedLogFile path');
  assert.deepEqual(p11.scanP11(codexBlockedCombined), [], 'codex warn-allow output must be P11-clean');

  // Paired positive clean control: writable VIEWSESH_HOOK_LOG_DIR preserves REQ-HOK-604, omits REQ-HOK-609, and writes 1 valid JSONL log record across all 4 adapters + codex.
  for (let i = 0; i < surfaces.length; i += 1) {
    const s = surfaces[i];
    const okLogDir = path.join(fx.dir, `ok-warn-allow-logs-${i}`);
    const okWire = runAdapter(
      s.via,
      s.payload,
      { ...fx.env, VIEWSESH_HOOK_LOG_DIR: okLogDir },
      {
        hookRepoRoot: fx.repoDir,
        lintScriptPath: missingLintScript,
        now: new Date('2026-12-29T16:00:00.000Z'),
      },
    );
    assert.equal(okWire.exitCode, 0, `${s.label} clean control: must exit 0`);
    assert.equal(okWire.stdout, '', `${s.label} clean control: stdout must be empty`);
    assert.match(okWire.stderr, /REQ-HOK-604/, `${s.label} clean control: must still emit REQ-HOK-604 fail-open warning`);
    assert.doesNotMatch(okWire.stderr, /REQ-HOK-609/, `${s.label} clean control: must not emit REQ-HOK-609 when log write succeeds`);
    assert.doesNotMatch(okWire.stderr, /compliance log/i, `${s.label} clean control: must not emit compliance log warning when log write succeeds`);

    const dailyFile = path.join(okLogDir, 'issue-preflight-2026-12-29.jsonl');
    assert.equal(fs.existsSync(dailyFile), true, `${s.label} clean control: expected daily JSONL log file`);
    const lines = fs.readFileSync(dailyFile, 'utf8').trim().split('\n');
    assert.equal(lines.length, 1, `${s.label} clean control: expected exactly 1 JSONL log record`);
    const rec = assertValidLogSchema(lines[0], p11, `${s.label} clean warn-allow log record`);
    assert.equal(rec.decision, 'warn-allow');
  }

  const codexOkLogDir = path.join(fx.dir, 'ok-warn-allow-logs-codex');
  const codexOk = runCodexWarnAllow({ ...fx.env, VIEWSESH_HOOK_LOG_DIR: codexOkLogDir });
  assert.equal(codexOk.parsed.hookSpecificOutput?.permissionDecision, undefined, 'codex clean warn-allow must not deny');
  assert.match(codexOk.parsed.systemMessage ?? '', /REQ-HOK-604/, 'codex clean warn-allow must emit REQ-HOK-604');
  assert.doesNotMatch(codexOk.parsed.systemMessage ?? '', /REQ-HOK-609/, 'codex clean warn-allow must omit REQ-HOK-609');
  assert.doesNotMatch(codexOk.parsed.systemMessage ?? '', /compliance\s+log/i, 'codex clean warn-allow must omit compliance log warning');
  const codexLogFiles = fs.readdirSync(codexOkLogDir).filter((f) => f.endsWith('.jsonl'));
  assert.equal(codexLogFiles.length, 1, 'codex clean warn-allow must write 1 daily JSONL file');
  const codexLogLines = fs.readFileSync(path.join(codexOkLogDir, codexLogFiles[0]), 'utf8').trim().split('\n');
  assert.equal(codexLogLines.length, 1, 'codex clean warn-allow must write 1 JSONL record');
  const codexRec = assertValidLogSchema(codexLogLines[0], p11, 'codex clean warn-allow log record');
  assert.equal(codexRec.harness, 'codex');
  assert.equal(codexRec.decision, 'warn-allow');
});

test('REQ-HOK-609: direct evaluateIssuePreflight surfaces bounded compliance-log failure warnings on decision.warnings without skipLog', async (t) => {
  const core = await loadCore();
  const p11 = await loadP11();
  type DirectEvaluateFn = (
    input: {
      harness: IssuePreflightHarness;
      surface: IssuePreflightSurface;
      toolKind: 'shell' | 'mcp';
      command?: string;
      mcpServer?: string;
      mcpTool?: string;
      cwd: string;
      env: Readonly<Record<string, string | undefined>>;
    },
    opts?: IssuePreflightOptions,
  ) => {
    decision: 'allow' | 'deny' | 'warn-allow';
    operation?: IssuePreflightOperation;
    repoScope?: 'viewsesh' | 'ambiguous';
    ruleIds: string[];
    reason?: string;
    exitCode: number;
    warnings?: string[];
  };
  const rawCore = (await import(pathToFileURL(CORE_MOD_PATH).href)) as Partial<{ evaluateIssuePreflight: DirectEvaluateFn }>;
  assert.equal(typeof rawCore.evaluateIssuePreflight, 'function', 'issue-preflight/index.ts must export evaluateIssuePreflight');
  const evaluateIssuePreflight = rawCore.evaluateIssuePreflight as DirectEvaluateFn;

  const fx = makeTempGitRepo(t, 'viewsesh-ip-direct-log-warn-', 'https://github.com/nobul-tech/viewsesh.git');
  const validBodyPath = path.join(fx.repoDir, 'valid-direct-body.md');
  fs.writeFileSync(
    validBodyPath,
    [
      'Condensed: Verify direct evaluateIssuePreflight surfaces compliance-log failure warnings on decision.warnings.',
      '',
      '## Problem',
      '',
      'Direct core callers without skipLog must receive bounded compliance-log failure warnings.',
      '',
      '## Specifications and features',
      '',
      '- **RFCs and requirements:** `RFC-0042` (`REQ-HOK-609`)',
      '- **Features and decisions:** `F-HOK-602`, `D2ffd-006`',
      '',
      '## Definition of done',
      '',
      '- [ ] Direct evaluateIssuePreflight attaches sanitized REQ-HOK-609 warnings on log write failure.',
      '',
      'Agent-Session: ses_example0000000000000009',
      '',
    ].join('\n'),
    'utf8',
  );

  const blockedLogFile = path.join(fx.dir, 'blocked-direct-log');
  fs.writeFileSync(blockedLogFile, 'regular-file-blocks-mkdir\n', 'utf8');
  const blockedEnv = { ...fx.env, VIEWSESH_HOOK_LOG_DIR: blockedLogFile };

  const validCreateCmd = 'gh issue create --type Task --milestone v0.0 --title "governance: direct allow log check" --body-file valid-direct-body.md';
  const invalidInlineCmd = 'gh issue create --type Task --milestone v0.0 --title "governance: direct deny log check" --body "inline"';

  const assertHok609Line = (line: string, label: string): void => {
    assert.match(line, /REQ-HOK-609/, `${label}: warning line must cite REQ-HOK-609; got "${line}"`);
    assert.match(line, /compliance\s+log/i, `${label}: warning line must name compliance log; got "${line}"`);
    assert.match(line, /\b(?:failed|unwritable|cap|skip|cannot|unable|error)\b/i, `${label}: warning line must state failure reason; got "${line}"`);
    assert.match(line, /Owner:\s*hook maintainer/i, `${label}: warning line must name Owner: hook maintainer; got "${line}"`);
    assert.match(line, /npm run check/, `${label}: warning line must include npm run check retest; got "${line}"`);
    assert.ok(Buffer.byteLength(line, 'utf8') <= core.MAX_COMBINED_OUTPUT_BYTES, `${label}: warning line must stay <= 8,192 B`);
    assert.equal(line.includes(blockedLogFile), false, `${label}: warning line must not echo raw blockedLogFile path`);
    assert.deepEqual(p11.scanP11(line), [], `${label}: warning line must be P11-clean`);
    assert.equal(
      core.validatePreEmission({ harness: 'claude-code', stdout: '', stderr: `${line}\n` }).ok,
      true,
      `${label}: warning line must pass REQ-HOK-608 pre-emission validation`,
    );
  };

  // Negative case 1a: unwritable log dir on direct evaluateIssuePreflight allow decision (valid --body-file create, no skipLog).
  const allowDec = evaluateIssuePreflight(
    {
      harness: 'opencode',
      surface: 'tui',
      toolKind: 'shell',
      command: validCreateCmd,
      cwd: fx.repoDir,
      env: blockedEnv,
    },
    { hookRepoRoot: fx.repoDir },
  );
  assert.equal(allowDec.decision, 'allow', `direct allow must remain allow; reason=${allowDec.reason ?? ''}`);
  assert.equal(allowDec.exitCode, 0);
  assert.ok(
    Array.isArray(allowDec.warnings) && allowDec.warnings.length > 0,
    `direct allow must attach compliance-log failure warning to decision.warnings; got ${JSON.stringify(allowDec.warnings)}`,
  );
  const allowHok609 = allowDec.warnings.find((w) => /REQ-HOK-609/.test(w));
  assert.ok(allowHok609 !== undefined, `direct allow must include dedicated REQ-HOK-609 line; got ${JSON.stringify(allowDec.warnings)}`);
  assertHok609Line(allowHok609, 'direct allow');

  // Negative case 1b: unwritable log dir on direct evaluateIssuePreflight deny decisions (shell inline --body AND MCP create_issue, no skipLog).
  const shellDenyDec = evaluateIssuePreflight(
    {
      harness: 'opencode',
      surface: 'tui',
      toolKind: 'shell',
      command: invalidInlineCmd,
      cwd: fx.repoDir,
      env: blockedEnv,
    },
    { hookRepoRoot: fx.repoDir },
  );
  assert.equal(shellDenyDec.decision, 'deny');
  assert.equal(shellDenyDec.exitCode, 2);
  assert.ok(
    Array.isArray(shellDenyDec.warnings) && shellDenyDec.warnings.length > 0,
    `direct shell deny must attach compliance-log failure warning to decision.warnings; got ${JSON.stringify(shellDenyDec.warnings)}`,
  );
  const shellDenyHok609 = shellDenyDec.warnings.find((w) => /REQ-HOK-609/.test(w));
  assert.ok(shellDenyHok609 !== undefined, `direct shell deny must include dedicated REQ-HOK-609 line; got ${JSON.stringify(shellDenyDec.warnings)}`);
  assertHok609Line(shellDenyHok609, 'direct shell deny');

  const mcpDenyDec = evaluateIssuePreflight(
    {
      harness: 'opencode',
      surface: 'tui',
      toolKind: 'mcp',
      mcpServer: 'github',
      mcpTool: 'create_issue',
      cwd: fx.repoDir,
      env: blockedEnv,
    },
    { hookRepoRoot: fx.repoDir },
  );
  assert.equal(mcpDenyDec.decision, 'deny');
  assert.equal(mcpDenyDec.exitCode, 2);
  assert.ok(mcpDenyDec.ruleIds.includes('REQ-HOK-606'));
  assert.ok(
    Array.isArray(mcpDenyDec.warnings) && mcpDenyDec.warnings.length > 0,
    `direct MCP deny must attach compliance-log failure warning to decision.warnings; got ${JSON.stringify(mcpDenyDec.warnings)}`,
  );
  const mcpDenyHok609 = mcpDenyDec.warnings.find((w) => /REQ-HOK-609/.test(w));
  assert.ok(mcpDenyHok609 !== undefined, `direct MCP deny must include dedicated REQ-HOK-609 line; got ${JSON.stringify(mcpDenyDec.warnings)}`);
  assertHok609Line(mcpDenyHok609, 'direct MCP deny');

  // Negative case 2: existing decision.warnings (invalid VIEWSESH_ISSUE_PREFLIGHT_TIMEOUT_MS) + unwritable log dir preserves BOTH distinct lines.
  const combinedDec = evaluateIssuePreflight(
    {
      harness: 'opencode',
      surface: 'tui',
      toolKind: 'shell',
      command: validCreateCmd,
      cwd: fx.repoDir,
      env: { ...blockedEnv, VIEWSESH_ISSUE_PREFLIGHT_TIMEOUT_MS: 'invalid-timeout' },
    },
    { hookRepoRoot: fx.repoDir },
  );
  assert.equal(combinedDec.decision, 'allow', `combined warning allow must remain allow; reason=${combinedDec.reason ?? ''}`);
  assert.equal(combinedDec.exitCode, 0);
  assert.ok(
    Array.isArray(combinedDec.warnings) && combinedDec.warnings.length >= 2,
    `expected both REQ-HRN-071 timeout and REQ-HOK-609 log warnings on decision.warnings; got ${JSON.stringify(combinedDec.warnings)}`,
  );
  const timeoutLine = combinedDec.warnings.find((w) => /REQ-HRN-071/.test(w) && /VIEWSESH_ISSUE_PREFLIGHT_TIMEOUT_MS/.test(w) && !/REQ-HOK-609/.test(w));
  const combinedHok609 = combinedDec.warnings.find((w) => /REQ-HOK-609/.test(w) && !/REQ-HRN-071/.test(w));
  assert.ok(timeoutLine !== undefined, `expected dedicated REQ-HRN-071 timeout line; got ${JSON.stringify(combinedDec.warnings)}`);
  assert.ok(combinedHok609 !== undefined, `expected dedicated REQ-HOK-609 log line; got ${JSON.stringify(combinedDec.warnings)}`);
  assert.notStrictEqual(timeoutLine, combinedHok609, 'timeout and compliance-log warnings must remain distinct entries');
  assert.match(timeoutLine, /Owner:\s*hook maintainer/i);
  assert.match(timeoutLine, /npm run check/);
  assert.deepEqual(p11.scanP11(timeoutLine), [], 'timeout warning line must be P11-clean');
  assertHok609Line(combinedHok609, 'combined allow');

  // Paired positive clean control: writable VIEWSESH_HOOK_LOG_DIR emits zero REQ-HOK-609 warnings and writes exactly 1 valid JSONL record.
  const okLogDir = path.join(fx.dir, 'ok-direct-logs');
  const cleanDec = evaluateIssuePreflight(
    {
      harness: 'opencode',
      surface: 'tui',
      toolKind: 'shell',
      command: validCreateCmd,
      cwd: fx.repoDir,
      env: { ...fx.env, VIEWSESH_HOOK_LOG_DIR: okLogDir },
    },
    { hookRepoRoot: fx.repoDir, now: new Date('2026-12-29T17:00:00.000Z') },
  );
  assert.equal(cleanDec.decision, 'allow', `clean direct allow must allow; reason=${cleanDec.reason ?? ''}`);
  assert.equal(cleanDec.exitCode, 0);
  const cleanWarnings = cleanDec.warnings ?? [];
  assert.equal(
    cleanWarnings.some((w) => /REQ-HOK-609/.test(w) || /compliance\s+log/i.test(w)),
    false,
    `writable log dir must emit zero REQ-HOK-609 warnings; got ${JSON.stringify(cleanWarnings)}`,
  );
  const dailyFile = path.join(okLogDir, 'issue-preflight-2026-12-29.jsonl');
  assert.equal(fs.existsSync(dailyFile), true, 'expected daily JSONL log file for clean direct call');
  const logLines = fs.readFileSync(dailyFile, 'utf8').trim().split('\n');
  assert.equal(logLines.length, 1, 'expected exactly 1 JSONL record for clean direct call');
  const parsedRec = assertValidLogSchema(logLines[0], p11, 'clean direct evaluateIssuePreflight record');
  assert.equal(parsedRec.harness, 'opencode');
  assert.equal(parsedRec.surface, 'tui');
  assert.equal(parsedRec.operation, 'create');
  assert.equal(parsedRec.decision, 'allow');
});

test('REQ-HRN-071, REQ-HOK-609: defined blank or whitespace-only VIEWSESH_HOOK_LOG_DIR refuses git-common-dir fallback with zero .git writes and surfaces sanitized warning across core, adapters, and CLI', async (t) => {
  const core = await loadCore();
  const p11 = await loadP11();
  assert.equal(fs.existsSync(CLI_MOD_PATH), true, `expected ${CLI_MOD_PATH} to exist`);

  type DirectEvaluateFn = (
    input: {
      harness: IssuePreflightHarness;
      surface: IssuePreflightSurface;
      toolKind: 'shell' | 'mcp';
      command?: string;
      cwd: string;
      env: Readonly<Record<string, string | undefined>>;
    },
    opts?: IssuePreflightOptions,
  ) => {
    decision: 'allow' | 'deny' | 'warn-allow';
    operation?: IssuePreflightOperation;
    repoScope?: 'viewsesh' | 'ambiguous';
    ruleIds: string[];
    reason?: string;
    exitCode: number;
    warnings?: string[];
  };
  const rawCore = (await import(pathToFileURL(CORE_MOD_PATH).href)) as Partial<{ evaluateIssuePreflight: DirectEvaluateFn }>;
  assert.equal(typeof rawCore.evaluateIssuePreflight, 'function', 'issue-preflight/index.ts must export evaluateIssuePreflight');
  const evaluateIssuePreflight = rawCore.evaluateIssuePreflight as DirectEvaluateFn;

  const fx = makeTempGitRepo(t, 'viewsesh-ip-blank-logdir-', 'https://github.com/nobul-tech/viewsesh.git');
  const nonGitDir = path.join(fx.dir, 'non-git-root');
  fs.mkdirSync(nonGitDir, { recursive: true });
  const gitViewseshDir = path.join(fx.repoDir, '.git', 'viewsesh');
  const gitPreflightDir = path.join(gitViewseshDir, 'issue-preflight');

  const validBodyPath = path.join(fx.repoDir, 'valid-blank-logdir-body.md');
  fs.writeFileSync(
    validBodyPath,
    [
      'Condensed: Verify blank VIEWSESH_HOOK_LOG_DIR refuses git-common-dir fallback and emits a sanitized warning.',
      '',
      '## Problem',
      '',
      'Misconfigured blank log directories must not silently write into the repository git common directory.',
      '',
      '## Specifications and features',
      '',
      '- **RFCs and requirements:** `RFC-0042` (`REQ-HOK-609`), `RFC-0005` (`REQ-HRN-071`)',
      '- **Features and decisions:** `F-HOK-602`, `D2ffd-006`',
      '',
      '## Definition of done',
      '',
      '- [ ] Defined blank or whitespace-only VIEWSESH_HOOK_LOG_DIR emits a sanitized warning and writes zero files to .git.',
      '',
      'Agent-Session: ses_example0000000000000010',
      '',
    ].join('\n'),
    'utf8',
  );

  const validCreateCmd = 'gh issue create --type Task --milestone v0.0 --title "governance: blank log dir allow check" --body-file valid-blank-logdir-body.md';
  const invalidInlineCmd = 'gh issue create --type Task --milestone v0.0 --title "governance: blank log dir deny check" --body "inline"';
  const now = new Date('2026-12-29T18:00:00.000Z');

  const assertBlankLogDirWarning = (text: string, label: string): string => {
    const lines = text
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l !== '');
    const matchLine = lines.find((l) => /REQ-HRN-071/.test(l) && /VIEWSESH_HOOK_LOG_DIR/.test(l));
    assert.ok(matchLine, `${label}: expected REQ-HRN-071 warning naming VIEWSESH_HOOK_LOG_DIR; got ${JSON.stringify(lines)}`);
    assert.match(matchLine, /issue-preflight\s+warning/i, `${label}: warning must keep issue-preflight warning prefix; got "${matchLine}"`);
    assert.match(matchLine, /(?:blank|empty|whitespace|invalid)/i, `${label}: warning must state blank/empty/whitespace reason; got "${matchLine}"`);
    assert.match(matchLine, /Owner:\s*hook maintainer/i, `${label}: warning must name Owner: hook maintainer; got "${matchLine}"`);
    assert.match(matchLine, /Fix:\s*\S/i, `${label}: warning must include Fix action; got "${matchLine}"`);
    assert.match(matchLine, /Retest:\s*[^\n]*npm run check/i, `${label}: warning must include Retest: npm run check; got "${matchLine}"`);
    assert.ok(Buffer.byteLength(matchLine, 'utf8') <= core.MAX_COMBINED_OUTPUT_BYTES, `${label}: warning must stay <= 8,192 B`);
    assert.deepEqual(p11.scanP11(matchLine), [], `${label}: warning must be P11-clean`);
    assert.equal(
      core.validatePreEmission({ harness: 'claude-code', stdout: '', stderr: `${matchLine}\n` }).ok,
      true,
      `${label}: warning must pass REQ-HOK-608 validatePreEmission`,
    );
    assert.doesNotMatch(matchLine, /VIEWSESH_HOOK_LOG_DIR\s*=\s*['"`]/i, `${label}: warning must never echo raw assigned value; got "${matchLine}"`);
    assert.equal(matchLine.includes('\t'), false, `${label}: warning must never echo raw tabs`);
    assert.equal(matchLine.includes('\r'), false, `${label}: warning must never echo raw CR characters`);
    assert.doesNotMatch(matchLine, / {3,}/, `${label}: warning must never echo raw whitespace padding`);
    assert.equal(matchLine.includes(fx.repoDir), false, `${label}: warning must never leak disposable repo path`);
    assert.equal(matchLine.includes(fx.dir), false, `${label}: warning must never leak temp root path`);
    return matchLine;
  };

  // 1) resolveLogDir returns null AND appendComplianceLog returns { ok: false, warning } with zero writes into disposable .git/ for every blank variant.
  const blankCases: Array<{ label: string; value: string }> = [
    { label: 'empty string', value: '' },
    { label: 'spaces only', value: '   ' },
    { label: 'tabs and newline', value: '\t  \n  ' },
    { label: 'CRLF whitespace', value: '  \r\n  ' },
  ];

  for (const tc of blankCases) {
    const blankEnv = { ...fx.env, VIEWSESH_HOOK_LOG_DIR: tc.value };
    assert.equal(core.resolveLogDir(blankEnv, fx.repoDir), null, `${tc.label}: resolveLogDir must return null rather than falling back to git common dir`);

    const logRes = core.appendComplianceLog(sampleLogRecord(), blankEnv, { hookRepoRoot: fx.repoDir, now });
    assert.equal(logRes.ok, false, `${tc.label}: appendComplianceLog must fail open with ok: false`);
    if (!logRes.ok) {
      assertBlankLogDirWarning(logRes.warning, `appendComplianceLog ${tc.label}`);
    }
    assert.equal(fs.existsSync(gitPreflightDir), false, `${tc.label}: disposable .git/viewsesh/issue-preflight must not be created`);
    assert.equal(fs.existsSync(gitViewseshDir), false, `${tc.label}: disposable .git/viewsesh must not be created`);
  }

  // 2) Non-git unset control: when VIEWSESH_HOOK_LOG_DIR is UNSET and hookRepoRoot is not a git repo, failure warning must NOT falsely blame VIEWSESH_HOOK_LOG_DIR.
  const unsetEnv = { ...fx.env };
  delete unsetEnv.VIEWSESH_HOOK_LOG_DIR;
  assert.equal(core.resolveLogDir(unsetEnv, nonGitDir), null, 'unset env on non-git root must return null');
  const nonGitRes = core.appendComplianceLog(sampleLogRecord(), unsetEnv, { hookRepoRoot: nonGitDir, now });
  assert.equal(nonGitRes.ok, false, 'unset env on non-git root must fail open');
  if (!nonGitRes.ok) {
    assert.doesNotMatch(
      nonGitRes.warning,
      /VIEWSESH_HOOK_LOG_DIR/,
      `unset env on non-git root must not falsely report VIEWSESH_HOOK_LOG_DIR as blank; got "${nonGitRes.warning}"`,
    );
  }

  // 3) Direct evaluateIssuePreflight (without skipLog) surfaces sanitized blank VIEWSESH_HOOK_LOG_DIR warning on both allow and deny with zero .git writes.
  const blankSpacesEnv = { ...fx.env, VIEWSESH_HOOK_LOG_DIR: '   \t  ' };
  const directAllow = evaluateIssuePreflight(
    { harness: 'opencode', surface: 'tui', toolKind: 'shell', command: validCreateCmd, cwd: fx.repoDir, env: blankSpacesEnv },
    { hookRepoRoot: fx.repoDir, now },
  );
  assert.equal(directAllow.decision, 'allow', `direct allow must remain allow; reason=${directAllow.reason ?? ''}`);
  assert.equal(directAllow.exitCode, 0);
  assert.ok(Array.isArray(directAllow.warnings) && directAllow.warnings.length > 0, 'direct allow must attach blank VIEWSESH_HOOK_LOG_DIR warning');
  assertBlankLogDirWarning(directAllow.warnings.join('\n'), 'direct evaluateIssuePreflight allow');

  const directDeny = evaluateIssuePreflight(
    { harness: 'opencode', surface: 'tui', toolKind: 'shell', command: invalidInlineCmd, cwd: fx.repoDir, env: blankSpacesEnv },
    { hookRepoRoot: fx.repoDir, now },
  );
  assert.equal(directDeny.decision, 'deny');
  assert.equal(directDeny.exitCode, 2);
  assert.ok(Array.isArray(directDeny.warnings) && directDeny.warnings.length > 0, 'direct deny must attach blank VIEWSESH_HOOK_LOG_DIR warning');
  assertBlankLogDirWarning(directDeny.warnings.join('\n'), 'direct evaluateIssuePreflight deny');
  assert.equal(fs.existsSync(gitViewseshDir), false, 'direct evaluateIssuePreflight must create zero files under disposable .git/viewsesh');

  // 4) Adapters (claude, cursor beforeShellExecution, cursor preToolUse, agy) surface sanitized warning on allow and deny with zero .git writes.
  const makePayloads = (commandText: string) =>
    [
      {
        label: 'claude',
        via: 'claude' as const,
        harness: 'claude-code' as const,
        payload: JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: commandText }, cwd: fx.repoDir }),
      },
      {
        label: 'cursor beforeShellExecution',
        via: 'cursor' as const,
        harness: 'cursor' as const,
        cursorEvent: 'beforeShellExecution' as const,
        payload: JSON.stringify({ hook_event_name: 'beforeShellExecution', cursor_version: '2.4.0', command: commandText, cwd: fx.repoDir }),
      },
      {
        label: 'cursor preToolUse',
        via: 'cursor' as const,
        harness: 'cursor' as const,
        cursorEvent: 'preToolUse' as const,
        payload: JSON.stringify({
          hook_event_name: 'PreToolUse',
          cursor_version: '2.4.0',
          tool_name: 'run_terminal_command',
          tool_input: { command: commandText },
          cwd: fx.repoDir,
        }),
      },
      {
        label: 'agy',
        via: 'agy' as const,
        harness: 'antigravity' as const,
        payload: JSON.stringify({
          hookEventName: 'PreToolUse',
          conversationId: 'conv-blank-logdir',
          rootConversationId: 'conv-blank-logdir',
          cwd: fx.repoDir,
          toolCall: { id: 'tc-blank-logdir', name: 'run_command', args: { CommandLine: commandText } },
        }),
      },
    ] as const;

  for (const ad of makePayloads(validCreateCmd)) {
    const wire = core.runIssuePreflightAdapter(ad.via, ad.payload, blankSpacesEnv, { hookRepoRoot: fx.repoDir, now });
    assert.equal(wire.exitCode, 0, `${ad.label} allow: must exit 0`);
    assert.equal(wire.stdout, '', `${ad.label} allow: stdout must stay empty`);
    assertBlankLogDirWarning(wire.stderr, `${ad.label} allow`);
    assert.ok(Buffer.byteLength(wire.stderr, 'utf8') <= core.MAX_COMBINED_OUTPUT_BYTES);
    assert.equal(
      core.validatePreEmission({
        harness: ad.harness,
        stdout: wire.stdout,
        stderr: wire.stderr,
        ...('cursorEvent' in ad ? { cursorEvent: ad.cursorEvent } : {}),
      }).ok,
      true,
      `${ad.label} allow: must pass REQ-HOK-608 validatePreEmission`,
    );
  }

  for (const ad of makePayloads(invalidInlineCmd)) {
    const wire = core.runIssuePreflightAdapter(ad.via, ad.payload, blankSpacesEnv, { hookRepoRoot: fx.repoDir, now });
    const isJsonDeny = ad.via === 'agy' || (ad.via === 'cursor' && 'cursorEvent' in ad && ad.cursorEvent === 'beforeShellExecution');
    if (isJsonDeny) {
      assert.equal(wire.exitCode, 0, `${ad.label} deny: JSON deny must exit 0`);
      const parsed = JSON.parse(wire.stdout) as { decision?: string; permission?: string };
      assert.equal(ad.via === 'agy' ? parsed.decision : parsed.permission, 'deny', `${ad.label} deny: must preserve JSON deny`);
    } else {
      assert.equal(wire.exitCode, 2, `${ad.label} deny: must preserve exit 2`);
      assert.equal(wire.stdout, '', `${ad.label} deny: stdout must stay empty`);
      assert.match(wire.stderr, /--body-file/, `${ad.label} deny: must preserve denial reason`);
    }
    assertBlankLogDirWarning(wire.stderr, `${ad.label} deny`);
    assert.ok(Buffer.byteLength(wire.stdout + wire.stderr, 'utf8') <= core.MAX_COMBINED_OUTPUT_BYTES);
    assert.equal(
      core.validatePreEmission({
        harness: ad.harness,
        stdout: wire.stdout,
        stderr: wire.stderr,
        ...('cursorEvent' in ad ? { cursorEvent: ad.cursorEvent } : {}),
      }).ok,
      true,
      `${ad.label} deny: must pass REQ-HOK-608 validatePreEmission`,
    );
  }
  assert.equal(fs.existsSync(gitViewseshDir), false, 'adapters must create zero files under disposable .git/viewsesh');

  // 5) Real CLI subprocess (issue-preflight.ts --via claude) and Codex subprocess (codex.ts) surface sanitized warning on blank VIEWSESH_HOOK_LOG_DIR.
  // Reached only after step 1 verified resolveLogDir returns null for blank values, so real .git stays untouched.
  const cliAllow = spawnSync(process.execPath, [CLI_MOD_PATH, '--via', 'claude'], {
    cwd: fx.repoDir,
    env: blankSpacesEnv,
    input: JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: validCreateCmd }, cwd: fx.repoDir }),
    encoding: 'utf8',
    timeout: 15_000,
  });
  assert.equal(cliAllow.error, undefined, `CLI allow spawn error: ${String(cliAllow.error)}`);
  assert.equal(cliAllow.status, 0, `CLI allow must fail open with exit 0; stderr=${cliAllow.stderr}`);
  assert.equal(cliAllow.stdout, '');
  assertBlankLogDirWarning(cliAllow.stderr, 'CLI --via claude allow');

  const cliDeny = spawnSync(process.execPath, [CLI_MOD_PATH, '--via', 'claude'], {
    cwd: fx.repoDir,
    env: blankSpacesEnv,
    input: JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: invalidInlineCmd }, cwd: fx.repoDir }),
    encoding: 'utf8',
    timeout: 15_000,
  });
  assert.equal(cliDeny.error, undefined, `CLI deny spawn error: ${String(cliDeny.error)}`);
  assert.equal(cliDeny.status, 2, `CLI deny must preserve exit 2; stderr=${cliDeny.stderr}`);
  assert.equal(cliDeny.stdout, '');
  assert.match(cliDeny.stderr, /--body-file/);
  assertBlankLogDirWarning(cliDeny.stderr, 'CLI --via claude deny');

  const codexBlank = spawnSync(process.execPath, [CODEX_SCRIPT], {
    cwd: fx.repoDir,
    env: blankSpacesEnv,
    input: JSON.stringify({
      session_id: 'codex-blank-logdir',
      turn_id: 'turn-1',
      cwd: fx.repoDir,
      hook_event_name: 'PreToolUse',
      tool_use_id: 'tool-1',
      tool_name: 'Bash',
      tool_input: { command: validCreateCmd },
    }),
    encoding: 'utf8',
    timeout: 15_000,
  });
  assert.equal(codexBlank.error, undefined, `codex.ts spawn error: ${String(codexBlank.error)}`);
  assert.equal(codexBlank.status, 0, `codex.ts must exit 0; stderr=${codexBlank.stderr}`);
  const codexParsed = JSON.parse(codexBlank.stdout) as { systemMessage?: string };
  assert.equal(typeof codexParsed.systemMessage, 'string', `codex.ts must emit systemMessage; stdout=${codexBlank.stdout}`);
  assertBlankLogDirWarning(codexParsed.systemMessage ?? '', 'codex allow');
  assert.equal(
    core.validatePreEmission({ harness: 'codex', stdout: codexBlank.stdout, stderr: codexBlank.stderr }).ok,
    true,
    'codex blank log dir warning must pass REQ-HOK-608 validatePreEmission',
  );
  assert.equal(fs.existsSync(gitViewseshDir), false, 'CLI and codex must create zero files under disposable .git/viewsesh');

  // 6) Paired positive control (REQ-GOV-029): valid isolated VIEWSESH_HOOK_LOG_DIR resolves, writes 1 valid JSONL record per path, and emits zero warnings across core, CLI, and codex.
  const okDirectLogDir = path.join(fx.dir, 'valid-isolated-direct-logs');
  const okDirectEnv = { ...fx.env, VIEWSESH_HOOK_LOG_DIR: okDirectLogDir };
  assert.equal(core.resolveLogDir(okDirectEnv, fx.repoDir), path.resolve(okDirectLogDir));
  const okDirect = evaluateIssuePreflight(
    { harness: 'opencode', surface: 'tui', toolKind: 'shell', command: validCreateCmd, cwd: fx.repoDir, env: okDirectEnv },
    { hookRepoRoot: fx.repoDir, now },
  );
  assert.equal(okDirect.decision, 'allow');
  assert.deepEqual(okDirect.warnings ?? [], [], 'valid isolated VIEWSESH_HOOK_LOG_DIR must emit zero direct warnings');
  const okDirectFile = path.join(okDirectLogDir, 'issue-preflight-2026-12-29.jsonl');
  assert.equal(fs.existsSync(okDirectFile), true, 'valid isolated VIEWSESH_HOOK_LOG_DIR must write daily JSONL file for direct call');
  const okDirectLines = fs.readFileSync(okDirectFile, 'utf8').trim().split('\n');
  assert.equal(okDirectLines.length, 1, 'expected 1 JSONL record for direct call');
  assertValidLogSchema(okDirectLines[0], p11, 'valid isolated direct control log record');

  const okCliLogDir = path.join(fx.dir, 'valid-isolated-cli-logs');
  const okCliEnv = { ...fx.env, VIEWSESH_HOOK_LOG_DIR: okCliLogDir };
  const okCli = spawnSync(process.execPath, [CLI_MOD_PATH, '--via', 'claude'], {
    cwd: fx.repoDir,
    env: okCliEnv,
    input: JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: validCreateCmd }, cwd: fx.repoDir }),
    encoding: 'utf8',
    timeout: 15_000,
  });
  assert.equal(okCli.status, 0);
  assert.equal(okCli.stdout, '');
  assert.equal(okCli.stderr, '', `valid isolated VIEWSESH_HOOK_LOG_DIR CLI allow must emit empty stderr; got "${okCli.stderr}"`);
  const okCliFiles = fs.readdirSync(okCliLogDir).filter((f) => /^issue-preflight-\d{4}-\d{2}-\d{2}\.jsonl$/.test(f));
  assert.equal(okCliFiles.length, 1, 'valid isolated VIEWSESH_HOOK_LOG_DIR must write 1 daily JSONL file for CLI call');
  const okCliLines = fs.readFileSync(path.join(okCliLogDir, okCliFiles[0]), 'utf8').trim().split('\n');
  assert.equal(okCliLines.length, 1, 'expected 1 JSONL record for CLI call');
  assertValidLogSchema(okCliLines[0], p11, 'valid isolated CLI control log record');

  const okCodexLogDir = path.join(fx.dir, 'valid-isolated-codex-logs');
  const okCodex = spawnSync(process.execPath, [CODEX_SCRIPT], {
    cwd: fx.repoDir,
    env: { ...fx.env, VIEWSESH_HOOK_LOG_DIR: okCodexLogDir },
    input: JSON.stringify({
      session_id: 'codex-valid-logdir',
      turn_id: 'turn-1',
      cwd: fx.repoDir,
      hook_event_name: 'PreToolUse',
      tool_use_id: 'tool-1',
      tool_name: 'Bash',
      tool_input: { command: validCreateCmd },
    }),
    encoding: 'utf8',
    timeout: 15_000,
  });
  assert.equal(okCodex.status, 0);
  assert.equal(okCodex.stderr, '');
  const okCodexParsed = JSON.parse(okCodex.stdout) as { systemMessage?: string };
  assert.equal(
    okCodexParsed.systemMessage,
    undefined,
    `valid isolated VIEWSESH_HOOK_LOG_DIR codex allow must omit systemMessage; got "${okCodexParsed.systemMessage ?? ''}"`,
  );
  const okCodexFiles = fs.readdirSync(okCodexLogDir).filter((f) => /^issue-preflight-\d{4}-\d{2}-\d{2}\.jsonl$/.test(f));
  assert.equal(okCodexFiles.length, 1, 'valid isolated VIEWSESH_HOOK_LOG_DIR must write 1 daily JSONL file for codex call');
  const okCodexLines = fs.readFileSync(path.join(okCodexLogDir, okCodexFiles[0]), 'utf8').trim().split('\n');
  assert.equal(okCodexLines.length, 1, 'expected 1 JSONL record for codex call');
  assertValidLogSchema(okCodexLines[0], p11, 'valid isolated codex control log record');

  // 7) Paired unset positive control on disposable git repo: unset env still resolves disposable <git-common-dir>/viewsesh/issue-preflight cleanly.
  const expectedCommonDir = path.join(fs.realpathSync.native(path.join(fx.repoDir, '.git')), 'viewsesh', 'issue-preflight');
  assert.equal(core.resolveLogDir(unsetEnv, fx.repoDir), expectedCommonDir, 'unset VIEWSESH_HOOK_LOG_DIR must still resolve disposable git common dir');
});

test('REQ-HOK-609: resolveLogDir canonicalizes git-common-dir via OS-native realpath so Windows 8.3 short paths and linked worktrees match', async (t) => {
  const core = await loadCore();
  const fx = makeTempGitRepo(t, 'viewsesh-ip-native-rp-', 'https://github.com/nobul-tech/viewsesh.git');
  const worktreeDir = path.join(fx.dir, 'wt-native');
  fx.git('worktree', 'add', '-q', worktreeDir, '-b', 'wt-native-rp');

  const unsetEnv = { ...fx.env };
  delete unsetEnv.VIEWSESH_HOOK_LOG_DIR;

  const realGitDir = fs.realpathSync.native(path.join(fx.repoDir, '.git'));
  const expectedCommonDir = path.join(realGitDir, 'viewsesh', 'issue-preflight');

  // 1) Real unmocked main checkout, linked worktree, and symlinked/junctioned checkout all resolve identically.
  assert.equal(core.resolveLogDir(unsetEnv, fx.repoDir), expectedCommonDir, 'main checkout must resolve canonical git-common-dir');
  assert.equal(core.resolveLogDir(unsetEnv, worktreeDir), expectedCommonDir, 'linked worktree must match main checkout git-common-dir');

  const symlinkRepoDir = path.join(fx.dir, 'repo-symlink');
  fs.symlinkSync(fx.repoDir, symlinkRepoDir, process.platform === 'win32' ? 'junction' : 'dir');
  assert.equal(core.resolveLogDir(unsetEnv, symlinkRepoDir), expectedCommonDir, 'symlinked repo checkout must resolve identically to canonical git-common-dir');

  // 2) Cross-platform Windows 8.3 short-path parity simulation: verify resolveLogDir invokes OS-native
  // fs.realpathSync.native (which expands Windows 8.3 names like RUNNER~1 -> runneradmin, unlike JS fs.realpathSync).
  const origNative = fs.realpathSync.native;
  const nativeCalls: string[] = [];
  const simulatedCanonicalGitDir = path.join(fx.dir, 'canonical-long-user', '.git');
  const nativeMock = t.mock.method(fs.realpathSync, 'native', (p: fs.PathLike) => {
    const asStr = String(p);
    nativeCalls.push(asStr);
    if (path.resolve(asStr) === path.resolve(realGitDir)) {
      return simulatedCanonicalGitDir;
    }
    return origNative(p);
  });
  try {
    const resolvedMainSimulated = core.resolveLogDir(unsetEnv, fx.repoDir);
    const resolvedWtSimulated = core.resolveLogDir(unsetEnv, worktreeDir);
    assert.ok(nativeCalls.length >= 2, 'resolveLogDir must call fs.realpathSync.native for both main checkout and linked worktree');
    assert.equal(
      resolvedMainSimulated,
      path.join(simulatedCanonicalGitDir, 'viewsesh', 'issue-preflight'),
      'main checkout must use OS-native realpath canonicalization',
    );
    assert.equal(
      resolvedWtSimulated,
      path.join(simulatedCanonicalGitDir, 'viewsesh', 'issue-preflight'),
      'linked worktree must match main checkout OS-native canonicalized git-common-dir',
    );
  } finally {
    nativeMock.mock.restore();
  }

  // 3) Paired negative controls (REQ-GOV-029):
  // (a) When fs.realpathSync.native throws, resolveLogDir falls back cleanly to resolvedCommon without throwing.
  const throwingMock = t.mock.method(fs.realpathSync, 'native', () => {
    const err = new Error('simulated EACCES') as NodeJS.ErrnoException;
    err.code = 'EACCES';
    throw err;
  });
  try {
    const fallbackDir = core.resolveLogDir(unsetEnv, fx.repoDir);
    assert.equal(
      fallbackDir,
      path.join(path.resolve(fx.repoDir, '.git'), 'viewsesh', 'issue-preflight'),
      'resolveLogDir must fall back to resolvedCommon when fs.realpathSync.native throws',
    );
  } finally {
    throwingMock.mock.restore();
  }

  // (b) Non-git directory with unset VIEWSESH_HOOK_LOG_DIR returns null.
  const nonGitDir = path.join(fx.dir, 'not-a-git-repo');
  fs.mkdirSync(nonGitDir, { recursive: true });
  assert.equal(core.resolveLogDir(unsetEnv, nonGitDir), null, 'non-git checkout root with unset override must return null');

  // (c) Explicit non-blank VIEWSESH_HOOK_LOG_DIR returns resolved override without falling back to git-common-dir.
  const explicitLogDir = path.join(fx.dir, 'explicit-override-logs');
  const overrideEnv = { ...fx.env, VIEWSESH_HOOK_LOG_DIR: explicitLogDir };
  assert.equal(
    core.resolveLogDir(overrideEnv, fx.repoDir),
    path.resolve(explicitLogDir),
    'explicit VIEWSESH_HOOK_LOG_DIR must take precedence over git-common-dir',
  );
});
