import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import * as core from '@viewsesh/core';
import * as cli from '../src/index.ts';

const HOST_PLATFORM: core.Platform = process.platform === 'win32' ? 'win32' : process.platform === 'darwin' ? 'darwin' : 'linux';
const [E, HASH_A] = [cli.EXIT_CODE, 'a'.repeat(64)];
const LOCAL_DEPS: cli.LocationCheckDeps = {
  runMount: () => '/dev/disk3s1 on / (apfs, local)\n',
  readMountInfo: () => '1 1 0:1 / / rw - ext4 /dev/root rw\n',
};

async function withTempDir(fn: (dir: string) => Promise<void>): Promise<void> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-cli-log-'));
  try {
    await fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  }
}

function makeHarness(dir: string) {
  const [home, outParts, errParts] = [path.join(dir, 'home'), [] as string[], [] as string[]];
  const lib = path.join(home, 'lib');
  fs.mkdirSync(home, { recursive: true });
  const winEnv = HOST_PLATFORM === 'win32' ? { USERPROFILE: home, LOCALAPPDATA: path.join(home, 'AppData', 'Local') } : {};
  const io1 = { stdoutIsTTY: false, stderrIsTTY: false, platform: HOST_PLATFORM, flavour: 'release' as const, version: '0.1.0', buildHash: HASH_A };
  const io2 = { locationDeps: LOCAL_DEPS, stdout: (t: string) => outParts.push(t), stderr: (t: string) => errParts.push(t), cwd: dir, homedir: home };
  const baseIo: Partial<cli.CliIo> = { ...io1, ...io2, env: { ...winEnv, VIEWSESH_HOME: lib }, now: () => new Date('2026-12-13T12:45:00.000Z') };
  const run = async (argv: readonly string[], extra?: Partial<cli.CliIo>) => {
    [outParts.length, errParts.length] = [0, 0];
    const code = await cli.runCli(argv, extra ? { ...baseIo, ...extra } : baseIo);
    return { code, out: outParts.join(''), err: errParts.join('') };
  };
  return { run, home, lib };
}

function writeSynthSession(dir: string, name: string, sessionId: string, content: string): string {
  const filePath = path.join(dir, `${name}.jsonl`);
  const row = {
    type: 'user',
    cwd: '/synthetic/viewsesh-fixture/cli-logging',
    uuid: `u-${sessionId}-1`,
    sessionId,
    timestamp: '2026-12-01T10:00:00.000Z',
    message: { role: 'user', content },
  };
  fs.writeFileSync(filePath, `${JSON.stringify(row)}\n`, 'utf8');
  return filePath;
}

function readAllLibraryLogs(libDir: string): { readonly rawText: string; readonly records: readonly core.LogRecord[] } {
  const logsDir = path.join(libDir, 'logs');
  const files = fs.existsSync(logsDir)
    ? fs
        .readdirSync(logsDir)
        .filter((n) => core.parseLogFileName(n) !== null)
        .sort()
    : [];
  const [rawParts, records]: [string[], core.LogRecord[]] = [[], []];
  for (const name of files) {
    const raw = fs.readFileSync(path.join(logsDir, name), 'utf8');
    rawParts.push(raw);
    for (const line of raw.split('\n')) if (line.length > 0) records.push(JSON.parse(line) as core.LogRecord);
  }
  return { rawText: rawParts.join(''), records };
}

test('REQ-SEC-456, REQ-SEC-472, REQ-LOG-004, REQ-LOG-005, REQ-LOG-006, REQ-CLI-104: viewsesh search post-condition flushes search.completed with counts and durations only to library logs and --debug stderr without leaking query text or record content', async () => {
  await withTempDir(async (dir) => {
    const h = makeHarness(dir);
    const [queryToken, bodySentinel] = ['quantum_log_sentinel_token', 'secret_record_body_sentinel_value'];
    const f1 = writeSynthSession(dir, 'log-src-1', 'sess-log-src-1', `Discuss ${queryToken} with ${bodySentinel}`);
    assert.equal((await h.run(['ingest', f1])).code, E.OK);
    assert.equal((await h.run(['search', queryToken, '--no-semantic'])).code, E.OK);

    const { rawText, records } = readAllLibraryLogs(h.lib);
    const searchRecs = records.filter((r) => r.event === ('search.completed' as core.LogEventName));
    assert.equal(searchRecs.length, 1, 'expected search.completed flushed to library log before runCli returned');
    const rec = searchRecs[0]!;
    assert.ok(rec.level === 'info' && rec.sev === 9 && rec.proc === 'cli');
    assert.deepEqual(Object.keys(rec.attrs ?? {}).sort(), [
      'incomplete',
      'keyword_count',
      'keyword_ms',
      'semantic_count',
      'semantic_ms',
      'total_ms',
      'total_results',
    ]);
    assert.ok(rec.attrs?.keyword_count === 1 && rec.attrs?.semantic_count === 0 && rec.attrs?.total_results === 1 && rec.attrs?.incomplete === false);
    assert.ok(typeof rec.attrs?.keyword_ms === 'number' && Number.isSafeInteger(rec.attrs.keyword_ms) && rec.attrs.keyword_ms >= 0);
    assert.ok(typeof rec.attrs?.total_ms === 'number' && Number.isSafeInteger(rec.attrs.total_ms) && rec.attrs.total_ms >= 0);
    assert.ok(!rawText.includes(queryToken) && !rawText.includes(bodySentinel) && !rawText.includes(f1));

    const dbg = await h.run(['search', queryToken, '--no-semantic', '--debug']);
    assert.equal(dbg.code, E.OK);
    const dbgSearch = dbg.err
      .split('\n')
      .filter((l) => l.startsWith('{'))
      .map((l) => JSON.parse(l) as core.LogRecord)
      .filter((r) => r.event === ('search.completed' as core.LogEventName));
    assert.equal(dbgSearch.length, 1, 'expected search.completed JSONL record echoed on --debug stderr');
    assert.ok(!dbg.err.includes(queryToken) && !dbg.err.includes(bodySentinel));
  });
});

test('REQ-SEC-258, REQ-LOG-004, REQ-LOG-005, REQ-LOG-006, REQ-SEC-525, REQ-SEC-527: viewsesh export failure post-condition flushes export.failed to library logs with stage, sanitized error, undeleted count, and hashed partial path while excluding raw paths and record content', async () => {
  await withTempDir(async (dir) => {
    const h = makeHarness(dir);
    const [bodySentinel, errMsgSentinel] = ['secret_export_record_sentinel_value', 'disk-full-secret-diagnostic-message'];
    const f1 = writeSynthSession(dir, 'log-exp-1', 'sess-log-exp-1', `Export content ${bodySentinel}`);
    assert.equal((await h.run(['ingest', f1])).code, E.OK);

    const [outFailStuck, outFailClean] = [path.join(dir, 'out-fail-stuck'), path.join(dir, 'out-fail-clean')];
    for (const d of [outFailStuck, outFailClean]) fs.mkdirSync(d, { recursive: true });
    const rejectCode = (msg: string, code: string) => Promise.reject(Object.assign(new Error(msg), { code }));
    const stuckFs: core.ExportFsOps = {
      mkdir: async (d, o) => void (await fs.promises.mkdir(d, o)),
      rename: async (a, b) => fs.promises.rename(a, b),
      rm: async () => rejectCode('rm-busy-sentinel', 'EBUSY'),
      writeStream: async () => rejectCode(errMsgSentinel, 'ENOSPC'),
      exists: async (t) => fs.existsSync(t),
      isDirectory: async (t) => fs.existsSync(t) && fs.statSync(t).isDirectory(),
    };

    const stuckRes = await h.run(['export', '--format', 'json', '--session', 'claude-code:sess-log-exp-1', '--out', outFailStuck], { exportFsOps: stuckFs });
    assert.equal(stuckRes.code, E.FAILURE);
    const expectedPartial = path.join(outFailStuck, 'viewsesh-export-20261213T124500Z.partial');
    const { rawText: raw1, records: recs1 } = readAllLibraryLogs(h.lib);
    const failRecs1 = recs1.filter((r) => r.event === ('export.failed' as core.LogEventName));
    assert.equal(failRecs1.length, 1, 'expected export.failed flushed to library log before runCli returned');
    const rec1 = failRecs1[0]!;
    assert.ok(rec1.level === 'error' && rec1.sev === 17 && rec1.proc === 'cli' && rec1.attrs?.stage === 'session');
    assert.deepEqual(rec1.attrs?.error, { class: 'Error', code: 'ENOSPC' });
    assert.ok(rec1.attrs?.undeleted_count === 1 && rec1.attrs?.partial_sha256 === core.hashPath(expectedPartial));
    assert.ok(!raw1.includes(bodySentinel) && !raw1.includes(outFailStuck) && !raw1.includes(errMsgSentinel));

    const cleanFs: core.ExportFsOps = {
      ...stuckFs,
      rm: async (t) => fs.promises.rm(t, { recursive: true, force: true, maxRetries: 5 }),
      writeStream: async () => Promise.reject(new Error(errMsgSentinel)),
    };
    assert.equal(
      (await h.run(['export', '--format', 'json', '--session', 'claude-code:sess-log-exp-1', '--out', outFailClean], { exportFsOps: cleanFs })).code,
      E.FAILURE,
    );

    const { rawText: raw2, records: recs2 } = readAllLibraryLogs(h.lib);
    const failRecs2 = recs2.filter((r) => r.event === ('export.failed' as core.LogEventName));
    assert.equal(failRecs2.length, 2);
    const rec2 = failRecs2[1]!;
    assert.ok(rec2.attrs?.stage === 'session' && rec2.attrs?.undeleted_count === 0 && rec2.attrs?.partial_sha256 === undefined);
    assert.deepEqual(rec2.attrs?.error, { class: 'Error' });
    assert.equal(raw2.includes(outFailClean), false);

    const diagRes = await h.run(['diagnostics']);
    assert.equal(diagRes.code, E.OK);
    const diag = JSON.parse(diagRes.out) as cli.DiagnosticsReport;
    assert.equal(
      diag.recentWarnings.some((w) => w.event === 'export.failed' && w.errorCode === 'ENOSPC'),
      true,
    );
  });
});
