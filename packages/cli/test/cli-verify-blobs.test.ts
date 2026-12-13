import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import * as core from '@viewsesh/core';
import { cases as cursorCases } from '../../../fixtures/synthetic/generators/cursor-cli.ts';
import { materializeCase } from '../../../fixtures/synthetic/generators/lib/build.ts';
import * as cli from '../src/index.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const CC_FIX = path.join(ROOT, 'fixtures/synthetic/claude-code');
const CUR_FIX = path.join(ROOT, 'fixtures/synthetic/cursor-cli');
const HOST: core.Platform = process.platform === 'win32' ? 'win32' : process.platform === 'darwin' ? 'darwin' : 'linux';
const E = cli.EXIT_CODE;
const HASH_A = 'a'.repeat(64);
const LOCAL_DEPS: cli.LocationCheckDeps = { runMount: () => '/dev/disk3s1 on / (apfs, local)\n', readMountInfo: () => '1 1 0:1 / / rw - ext4 /dev/root rw\n' };
const BASE_IO = { stdoutIsTTY: false, stderrIsTTY: false, platform: HOST, flavour: 'release' as const, version: '0.0.0', buildHash: HASH_A };

interface VerifyJsonRow {
  readonly ok: boolean;
  readonly statement: string;
  readonly mismatches: readonly { readonly kind: string; readonly id: string; readonly detail: string }[];
  readonly nativeBlobCounts?: { readonly verified: number; readonly failed: number; readonly notApplicable: number };
  readonly nativeBlobChecks?: readonly { readonly adapter: string; readonly status: string }[];
}

async function withTempDir(fn: (dir: string) => Promise<void>): Promise<void> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-cli-vnb-'));
  try {
    await fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  }
}

function makeHarness(dir: string, libName: string) {
  const [home, lib] = [path.join(dir, 'home'), path.join(dir, 'home', libName)];
  fs.mkdirSync(home, { recursive: true });
  const [outParts, errParts]: [string[], string[]] = [[], []];
  const winEnv = HOST === 'win32' ? { USERPROFILE: home, LOCALAPPDATA: path.join(home, 'AppData', 'Local') } : {};
  const io: Partial<cli.CliIo> = {
    ...BASE_IO,
    locationDeps: LOCAL_DEPS,
    stdout: (t) => outParts.push(t),
    stderr: (t) => errParts.push(t),
    cwd: dir,
    homedir: home,
    env: { ...winEnv, VIEWSESH_HOME: lib },
  };
  return async (argv: readonly string[]) => {
    [outParts.length, errParts.length] = [0, 0];
    const code = await cli.runCli(argv, io);
    return { code, out: outParts.join(''), err: errParts.join('') };
  };
}

function materializeCursor(dir: string, caseName: string): string {
  const spec = cursorCases.find((c) => c.name === caseName);
  assert.ok(spec !== undefined, `missing cursor-cli fixture ${caseName}`);
  const root = path.join(dir, `in-${caseName}`);
  fs.mkdirSync(root, { recursive: true });
  materializeCase(path.join(CUR_FIX, caseName), root, spec.builtAtTest ?? []);
  return root;
}

test('REQ-ING-016, REQ-ING-017, REQ-PRV-028, REQ-PRC-016: viewsesh verify pre-condition, post-condition, and undefinedBehaviour report Claude Code and Cursor CLI native blob hashes in human, --report, and --json modes, exit 1 on mismatch, and keep verbatim REQ-PRV-027 wording without admissibility claims', async () => {
  const cmdSrc = fs.readFileSync(path.join(ROOT, 'packages/cli/src/commands-verify.ts'), 'utf8');
  assert.doesNotMatch(cmdSrc, /['"]node:crypto['"]|['"]node:sqlite['"]/, 'commands-verify.ts must not import node:crypto or node:sqlite');
  assert.ok(cmdSrc.includes('@pre') && cmdSrc.includes('@post') && cmdSrc.includes('@undefinedBehaviour'), 'commands-verify.ts must carry REQ-PRC-016 TSDocs');

  await withTempDir(async (dir) => {
    // 1. Clean Claude Code api-log
    const runCcOk = makeHarness(dir, 'lib-cc-ok');
    assert.equal((await runCcOk(['ingest', path.join(CC_FIX, 'api-log/input/cc-api-log.jsonl')])).code, E.OK);
    const ccOkJson = await runCcOk(['verify', '--json']);
    assert.equal(ccOkJson.code, E.OK);
    const ccOkRow = JSON.parse(ccOkJson.out.trim()) as VerifyJsonRow;
    assert.equal(ccOkRow.ok, true);
    assert.deepEqual(ccOkRow.nativeBlobCounts, { verified: 4, failed: 0, notApplicable: 0 });
    assert.equal(ccOkRow.nativeBlobChecks?.length, 4);
    assert.equal(ccOkRow.statement, core.VERIFICATION_SCOPE_STATEMENT);

    const ccOkRep = await runCcOk(['verify', '--report']);
    assert.equal(ccOkRep.code, E.OK);
    assert.ok(ccOkRep.out.includes('Native hashes: 4 verified, 0 failed, 0 not applicable'));
    assert.ok(ccOkRep.out.includes('Result: verified'));
    assert.ok(ccOkRep.out.includes(core.VERIFICATION_SCOPE_STATEMENT));
    assert.doesNotMatch(ccOkRep.out, /\badmissib(?:le|ility)\b|\bforensically sound\b/i);

    // 2. Tampered Claude Code api-log-tampered -> exit 1
    const runCcBad = makeHarness(dir, 'lib-cc-bad');
    assert.equal((await runCcBad(['ingest', path.join(CC_FIX, 'api-log-tampered/input/cc-api-log-tampered.jsonl')])).code, E.OK);
    const ccBadJson = await runCcBad(['verify', '--json']);
    assert.equal(ccBadJson.code, E.FAILURE);
    const ccBadRow = JSON.parse(ccBadJson.out.trim()) as VerifyJsonRow;
    assert.equal(ccBadRow.ok, false);
    assert.deepEqual(ccBadRow.nativeBlobCounts, { verified: 3, failed: 1, notApplicable: 0 });
    assert.ok(ccBadRow.mismatches.some((m) => m.kind === 'native-blob'));

    const ccBadTxt = await runCcBad(['verify']);
    assert.equal(ccBadTxt.code, E.FAILURE);
    assert.ok(ccBadTxt.out.includes('Mismatch [native-blob]'));
    assert.ok(ccBadTxt.out.includes('Native hashes: 3 verified, 1 failed, 0 not applicable'));
    assert.ok(ccBadTxt.out.includes(core.VERIFICATION_SCOPE_STATEMENT));
    assert.doesNotMatch(ccBadTxt.out, /\badmissib(?:le|ility)\b|\bforensically sound\b/i);

    // 3. Clean Cursor CLI 2.x session-2x (verified blobs + not-applicable plain transcript)
    const runCur2x = makeHarness(dir, 'lib-cur-2x');
    assert.equal((await runCur2x(['ingest', materializeCursor(dir, 'session-2x')])).code, E.OK);
    const cur2xJson = await runCur2x(['verify', '--json']);
    assert.equal(cur2xJson.code, E.OK);
    const cur2xRow = JSON.parse(cur2xJson.out.trim()) as VerifyJsonRow;
    assert.equal(cur2xRow.ok, true);
    assert.ok((cur2xRow.nativeBlobCounts?.verified ?? 0) >= 15 && cur2xRow.nativeBlobCounts?.failed === 0 && cur2xRow.nativeBlobCounts?.notApplicable === 1);
    const cur2xRep = await runCur2x(['verify', '--report']);
    assert.equal(cur2xRep.code, E.OK);
    assert.ok(cur2xRep.out.includes('Result: verified') && cur2xRep.out.includes('Result: not applicable'));

    // 4. Corrupt Cursor CLI 1.x corrupt-blob -> exit 1
    const runCurBad = makeHarness(dir, 'lib-cur-bad');
    assert.equal((await runCurBad(['ingest', materializeCursor(dir, 'corrupt-blob')])).code, E.OK);
    const curBadJson = await runCurBad(['verify', '--json']);
    assert.equal(curBadJson.code, E.FAILURE);
    const curBadRow = JSON.parse(curBadJson.out.trim()) as VerifyJsonRow;
    assert.equal(curBadRow.ok, false);
    assert.ok((curBadRow.nativeBlobCounts?.verified ?? 0) >= 10 && curBadRow.nativeBlobCounts?.failed === 1);
    assert.ok(curBadRow.mismatches.some((m) => m.kind === 'native-blob'));

    const curBadTxt = await runCurBad(['verify']);
    assert.equal(curBadTxt.code, E.FAILURE);
    assert.ok(curBadTxt.out.includes('Mismatch [native-blob]'));
    assert.ok(curBadTxt.out.includes(core.VERIFICATION_SCOPE_STATEMENT));
    assert.doesNotMatch(curBadTxt.out, /\badmissib(?:le|ility)\b|\bforensically sound\b/i);
  });
});
