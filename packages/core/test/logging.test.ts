import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  ALLOWED_ATTR_SOURCES,
  createProductLogger,
  DEFAULT_ACTIVE_GRACE_MS,
  DEFAULT_MAX_DIR_BYTES,
  DEFAULT_MAX_FILE_BYTES,
  DEFAULT_RETENTION_DAYS,
  formatLogFileName,
  formatUtcTimestamp,
  hashLogPath,
  hashPath,
  isValidEntryName,
  LOG_EVENT_REGISTRY,
  LOG_RECORD_VERSION,
  LOG_SEVERITY,
  type LogEventName,
  type LoggerFsOps,
  type LoggerTimerOps,
  type LogRecord,
  MAX_RELAY_RECORD_BYTES,
  MAX_RELAY_RECORDS_PER_SECOND,
  parseLogFileName,
  resolveLogDirectory,
  sanitizeLogError,
  sanitizeLogLocator,
  validateLogAttrs,
  type WriterProcessKind,
} from '../src/index.ts';

const BUILD_HASH = '40ca9d7a1d9a8cb7986b4f22fac559496aa59c48f470ab82a9e53814b8303286';
const RUN_ID = '9f2c4e1d0b7a4c3e8d6f5a4b3c2d1e0f';
const JOB_ID = '0a1b2c3d4e5f60718293a4b5c6d7e8f9';
const ALLOWED_RECORD_KEYS = new Set(['v', 'ts', 'level', 'sev', 'proc', 'pid', 'run', 'job', 'event', 'attrs']);
const ALLOWED_ATTR_TYPES = new Set(['count', 'bytes', 'ms', 'bool', 'enum', 'version', 'sha256', 'id', 'date', 'locator', 'error', 'frames', 'os']);
const UTC_MS_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const SHA256_RE = /^[0-9a-f]{64}$/;

async function withTempDir(fn: (dir: string) => Promise<void>): Promise<void> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'viewsesh-logging-'));
  try {
    await fn(dir);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

async function readJsonlRecords(filePath: string): Promise<LogRecord[]> {
  const raw = await fs.readFile(filePath, 'utf8');
  return raw
    .split('\n')
    .filter((line) => line.length > 0)
    .map((line) => JSON.parse(line) as LogRecord);
}

function errno(code: string): NodeJS.ErrnoException {
  return Object.assign(new Error(code), { code });
}

test('REQ-LOG-001, REQ-LOG-002, REQ-LOG-003, REQ-LOG-004, REQ-LOG-005, REQ-LOG-006, REQ-LOG-007, REQ-LOG-038: createProductLogger and LOG_EVENT_REGISTRY post-condition emit BOM-free UTF-8 JSONL with exact schema fields, millisecond UTC ts, and OTel severity numbers', async () => {
  assert.equal(LOG_RECORD_VERSION, 1);
  assert.deepEqual(LOG_SEVERITY, { debug: 5, info: 9, warn: 13, error: 17, fatal: 21 });
  assert.equal(DEFAULT_MAX_FILE_BYTES, 16 * 1024 * 1024);
  assert.equal(DEFAULT_MAX_DIR_BYTES, 128 * 1024 * 1024);
  assert.equal(DEFAULT_RETENTION_DAYS, 30);
  assert.equal(DEFAULT_ACTIVE_GRACE_MS, 60_000);
  assert.equal(MAX_RELAY_RECORD_BYTES, 4096);
  assert.equal(MAX_RELAY_RECORDS_PER_SECOND, 100);

  const registryEvents = Object.values(LOG_EVENT_REGISTRY);
  assert.ok(registryEvents.length >= 14, 'expected all RFC-0013 events registered');
  for (const def of registryEvents) {
    assert.ok(Object.hasOwn(LOG_SEVERITY, def.level), `invalid level for ${def.name}`);
    for (const [attrName, spec] of Object.entries(def.attrs)) {
      assert.ok(ALLOWED_ATTR_TYPES.has(spec.type), `disallowed attr type ${spec.type} on ${def.name}.${attrName}`);
    }
  }

  const fixedNow = new Date('2026-12-13T19:20:01.123Z');
  assert.equal(formatUtcTimestamp(fixedNow), '2026-12-13T19:20:01.123Z');
  assert.throws(() => formatUtcTimestamp(new Date(Number.NaN)));

  await withTempDir(async (root) => {
    const logger = createProductLogger({
      proc: 'utility',
      target: { kind: 'library', libraryRoot: root },
      appVersion: '0.1.0',
      buildHash: BUILD_HASH,
      pid: 4242,
      run: RUN_ID,
      platform: 'linux',
      arch: 'x64',
      osRelease: '6.14.0',
      now: () => fixedNow,
    });
    const filePath = await logger.open();
    assert.ok(filePath.length > 0, 'expected open to return created log file path');
    const res = await logger.log('ingest.done', { sources: 1200, ms: 340 }, { job: JOB_ID });
    assert.equal(res.written, true);
    await logger.close();

    const rawBytes = await fs.readFile(filePath);
    assert.equal(rawBytes[0] === 0xef && rawBytes[1] === 0xbb && rawBytes[2] === 0xbf, false, 'log file must not start with UTF-8 BOM');
    const rawText = rawBytes.toString('utf8');
    assert.equal(rawText.endsWith('\n'), true);
    const lines = rawText.slice(0, -1).split('\n');
    assert.equal(lines.length, 2);

    for (const line of lines) {
      assert.equal(line.includes('\r'), false);
      const parsed = JSON.parse(line) as Record<string, unknown>;
      for (const key of Object.keys(parsed)) {
        assert.ok(ALLOWED_RECORD_KEYS.has(key), `unexpected top-level field: ${key}`);
      }
      assert.equal(parsed.v, 1);
      assert.match(String(parsed.ts), UTC_MS_RE);
      const eventName = parsed.event as LogEventName;
      assert.ok(Object.hasOwn(LOG_EVENT_REGISTRY, eventName));
      assert.equal(parsed.level, LOG_EVENT_REGISTRY[eventName].level);
      assert.equal(parsed.sev, LOG_SEVERITY[LOG_EVENT_REGISTRY[eventName].level]);
      assert.equal(parsed.proc, 'utility');
      assert.equal(parsed.pid, 4242);
      assert.equal(parsed.run, RUN_ID);
    }

    const doneRecord = JSON.parse(lines[1]!) as LogRecord;
    assert.equal(doneRecord.event, 'ingest.done');
    assert.equal(doneRecord.job, JOB_ID);
    assert.deepEqual(doneRecord.attrs, { sources: 1200, ms: 340 });

    await assert.rejects(() => logger.log('unknown.event' as LogEventName, {}));
    assert.throws(() => validateLogAttrs('ingest.done', { sources: -1, ms: 10 }));
    assert.throws(() => validateLogAttrs('ingest.done', { sources: 1, ms: 10, free_text: 'leaked' }));
  });
});

test('REQ-LOG-008: ProductLogger post-condition writes info and above by default and writes debug only while verbose is enabled', async () => {
  await withTempDir(async (root) => {
    const sinkLines: string[] = [];
    const logger = createProductLogger({
      proc: 'cli',
      target: { kind: 'state', stateDir: root },
      appVersion: '0.1.0',
      buildHash: BUILD_HASH,
      pid: 1001,
      run: RUN_ID,
      now: () => new Date('2026-12-13T10:00:00.000Z'),
      debugSink: (line) => sinkLines.push(line),
    });
    const filePath = await logger.open();
    assert.ok(filePath.length > 0);
    assert.equal(logger.isVerbose(), false);

    const pathDigest = hashLogPath('/fixture/library');
    const filtered = await logger.log('location.checked', { path_sha256: pathDigest, location_class: 'local' });
    assert.equal(filtered.written, false);
    assert.equal(filtered.reason, 'filtered-debug');

    logger.setVerbose(true);
    assert.equal(logger.isVerbose(), true);
    const written = await logger.log('location.checked', { path_sha256: pathDigest, location_class: 'local' });
    assert.equal(written.written, true);
    assert.equal(written.record?.level, 'debug');
    assert.equal(written.record?.sev, 5);

    logger.setVerbose(false);
    const filteredAgain = await logger.log('location.checked', { path_sha256: pathDigest, location_class: 'local' });
    assert.equal(filteredAgain.written, false);
    await logger.close();

    const records = await readJsonlRecords(filePath);
    assert.deepEqual(
      records.map((r) => r.event),
      ['log.opened', 'location.checked'],
    );
    assert.equal(sinkLines.length, 2);
    const rootEntries = await fs.readdir(root);
    assert.deepEqual(rootEntries, ['logs']);
  });
});

test('REQ-LOG-010: createProductLogger pre-condition allows only main, utility, and cli writer process kinds and rejects non-writer kinds', async () => {
  await withTempDir(async (root) => {
    for (const badProc of ['parse', 'update', 'search', 'index', 'renderer', 'export']) {
      assert.throws(
        () =>
          createProductLogger({
            proc: badProc as WriterProcessKind,
            target: { kind: 'state', stateDir: root },
            appVersion: '0.1.0',
            buildHash: BUILD_HASH,
          }),
        /writer/i,
        `expected non-writer proc "${badProc}" to be rejected`,
      );
    }
  });
});

test('REQ-LOG-012, REQ-LOG-013, REQ-LOG-033: ProductLogger.relay post-condition stamps proc and pid from channel, preserves run, and drops invalid, unauthorized, version-bearing, or oversized records with log.relay-rejected', async () => {
  const childRun = '11223344556677889900aabbccddeeff';
  await withTempDir(async (root) => {
    const logger = createProductLogger({
      proc: 'utility',
      target: { kind: 'library', libraryRoot: root },
      appVersion: '0.1.0',
      buildHash: BUILD_HASH,
      pid: 4242,
      run: RUN_ID,
      now: () => new Date('2026-12-13T12:00:00.000Z'),
    });
    const filePath = await logger.open();
    assert.ok(filePath.length > 0);

    const fileDigest = hashLogPath('/fixture/session.jsonl');
    const okRes = await logger.relay(
      { proc: 'parse', pid: 7777 },
      {
        proc: 'main',
        pid: 1,
        run: childRun,
        event: 'ingest.record-error',
        attrs: { file_sha256: fileDigest, locator: { kind: 'line', line: 12, byte_offset: 340 } },
      },
    );
    assert.equal(okRes.written, true);
    assert.equal(okRes.record?.proc, 'parse');
    assert.equal(okRes.record?.pid, 7777);
    assert.equal(okRes.record?.run, childRun);

    const badSchema = await logger.relay(
      { proc: 'parse', pid: 7777 },
      { run: childRun, event: 'ingest.record-error', attrs: { file_sha256: 'not-a-sha256', locator: { kind: 'line' } } },
    );
    assert.equal(badSchema.written, false);
    assert.equal(badSchema.reason, 'rejected');

    const badSender = await logger.relay({ proc: 'renderer', pid: 8888 }, { run: childRun, event: 'ingest.done', attrs: { sources: 1, ms: 2 } });
    assert.equal(badSender.written, false);
    assert.equal(badSender.reason, 'rejected');

    const versionBearing = await logger.relay(
      { proc: 'search', pid: 8889 },
      {
        run: childRun,
        event: 'log.opened',
        attrs: { version: '0.1.0', build_hash: BUILD_HASH, os: { platform: 'linux', arch: 'x64', release: '6.14.0' }, proc: 'main' },
      },
    );
    assert.equal(versionBearing.written, false);
    assert.equal(versionBearing.reason, 'rejected');

    const oversized = await logger.relay(
      { proc: 'parse', pid: 7777 },
      { run: childRun, event: 'process.started', attrs: { proc: 'parse', padding: 'x'.repeat(5000) } },
    );
    assert.equal(oversized.written, false);
    assert.equal(oversized.reason, 'rejected');

    await logger.close();
    const records = await readJsonlRecords(filePath);
    const rejected = records.filter((r) => r.event === 'log.relay-rejected');
    assert.equal(rejected.length, 4);
    assert.deepEqual(
      rejected.map((r) => r.attrs?.sender_proc),
      ['parse', 'renderer', 'search', 'parse'],
    );
    assert.equal(rejected[3]?.attrs?.reason, 'size-limit');
  });
});

test('REQ-LOG-014, REQ-LOG-039: ProductLogger.relay post-condition drops relayed records beyond 100 per second per process and logs log.relay-throttled with dropped count', async () => {
  const childRun = 'abcdef0123456789abcdef0123456789';
  let nowMs = Date.parse('2026-12-13T15:00:00.000Z');
  await withTempDir(async (root) => {
    const logger = createProductLogger({
      proc: 'main',
      target: { kind: 'library', libraryRoot: root },
      appVersion: '0.1.0',
      buildHash: BUILD_HASH,
      pid: 5000,
      run: RUN_ID,
      now: () => new Date(nowMs),
    });
    const filePath = await logger.open();
    assert.ok(filePath.length > 0);

    let accepted = 0;
    let throttled = 0;
    for (let i = 0; i < 105; i += 1) {
      const res = await logger.relay({ proc: 'search', pid: 6100 }, { run: childRun, event: 'process.started', attrs: { proc: 'search' } });
      if (res.written) accepted += 1;
      else if (res.reason === 'throttled') throttled += 1;
    }
    assert.equal(accepted, 100);
    assert.equal(throttled, 5);

    nowMs += 1000;
    const nextSec = await logger.relay({ proc: 'search', pid: 6100 }, { run: childRun, event: 'process.started', attrs: { proc: 'search' } });
    assert.equal(nextSec.written, true);
    await logger.close();

    const records = await readJsonlRecords(filePath);
    const throttleRecs = records.filter((r) => r.event === 'log.relay-throttled');
    assert.equal(throttleRecs.length, 1);
    assert.deepEqual(throttleRecs[0]?.attrs, { sender_proc: 'search', dropped: 5 });
  });
});

test('REQ-LOG-015, REQ-LOG-040, REQ-LOG-041, REQ-LOG-016: ProductLogger.open post-condition creates log files exclusively with -n collision suffixes and writes log.opened as first record', async () => {
  const name1 = formatLogFileName('2026-12-13', 'utility', 4242);
  const name2 = formatLogFileName('2026-12-13', 'utility', 4242, 2);
  assert.equal(name1, 'viewsesh-2026-12-13-utility-4242.jsonl');
  assert.equal(name2, 'viewsesh-2026-12-13-utility-4242-2.jsonl');
  assert.equal(isValidEntryName(name1), true);
  assert.equal(isValidEntryName(name2), true);
  assert.deepEqual(parseLogFileName(name1), { date: '2026-12-13', proc: 'utility', pid: 4242, sequence: null });
  assert.deepEqual(parseLogFileName(name2), { date: '2026-12-13', proc: 'utility', pid: 4242, sequence: 2 });
  assert.equal(parseLogFileName('viewsesh-2026-12-13-utility-4242-1.jsonl'), null);
  assert.equal(parseLogFileName('viewsesh-2026-99-99-utility-4242.jsonl'), null);
  assert.equal(parseLogFileName('viewsesh-2026-12-13-parse-4242.jsonl'), null);

  await withTempDir(async (root) => {
    const fixedNow = new Date('2026-12-13T08:00:00.000Z');
    const make = () =>
      createProductLogger({
        proc: 'utility',
        target: { kind: 'library', libraryRoot: root },
        appVersion: '0.1.0',
        buildHash: `${BUILD_HASH}-dirty`,
        pid: 4242,
        run: RUN_ID,
        platform: 'darwin',
        arch: 'arm64',
        osRelease: '25.2.0',
        now: () => fixedNow,
      });

    const l1 = make();
    const l2 = make();
    const l3 = make();
    const p1 = await l1.open();
    const p2 = await l2.open();
    const p3 = await l3.open();
    await l1.close();
    await l2.close();
    await l3.close();

    assert.equal(path.basename(p1), 'viewsesh-2026-12-13-utility-4242.jsonl');
    assert.equal(path.basename(p2), 'viewsesh-2026-12-13-utility-4242-2.jsonl');
    assert.equal(path.basename(p3), 'viewsesh-2026-12-13-utility-4242-3.jsonl');

    const recs = await readJsonlRecords(p1);
    assert.equal(recs.length, 1);
    assert.equal(recs[0]?.event, 'log.opened');
    assert.deepEqual(recs[0]?.attrs, {
      version: '0.1.0',
      build_hash: BUILD_HASH,
      dirty: true,
      os: { platform: 'darwin', arch: 'arm64', release: '25.2.0' },
      proc: 'utility',
    });
  });
});

test('REQ-LOG-034: ProductLogger post-condition closes current file at UTC midnight rollover and writes next record in a new date file', async () => {
  let current = new Date('2026-12-13T23:59:59.500Z');
  await withTempDir(async (root) => {
    const logger = createProductLogger({
      proc: 'main',
      target: { kind: 'library', libraryRoot: root },
      appVersion: '0.1.0',
      buildHash: BUILD_HASH,
      pid: 3001,
      run: RUN_ID,
      now: () => current,
    });
    const firstFile = await logger.open();
    assert.equal(path.basename(firstFile), 'viewsesh-2026-12-13-main-3001.jsonl');
    assert.equal(await logger.checkRollover(), false);

    current = new Date('2026-12-14T00:00:00.100Z');
    assert.equal(await logger.checkRollover(), true);
    assert.equal(logger.currentFilePath, null);

    const writeRes = await logger.log('process.started', { proc: 'main' });
    assert.equal(writeRes.written, true);
    const secondFile = logger.currentFilePath;
    assert.ok(secondFile !== null);
    assert.equal(path.basename(secondFile), 'viewsesh-2026-12-14-main-3001.jsonl');
    await logger.close();

    const day2Recs = await readJsonlRecords(secondFile);
    assert.deepEqual(
      day2Recs.map((r) => r.event),
      ['log.opened', 'process.started'],
    );
  });
});

test('REQ-LOG-017, REQ-LOG-018, REQ-LOG-019, REQ-SEC-020: resolveLogDirectory and ProductLogger.setTarget post-condition restrict writes to library or state logs/ and emit log.moved unless capped', async () => {
  assert.equal(
    resolveLogDirectory({ kind: 'state', stateDir: '/home/fixture-user/.local/state/viewsesh' }, 'linux'),
    '/home/fixture-user/.local/state/viewsesh/logs',
  );
  assert.equal(resolveLogDirectory({ kind: 'library', libraryRoot: 'C:\\Users\\fixture-user\\lib' }, 'win32'), 'C:\\Users\\fixture-user\\lib\\logs');
  assert.throws(() => resolveLogDirectory({ kind: 'library', libraryRoot: 'relative/lib' }, 'linux'));
  assert.throws(() => resolveLogDirectory({ kind: 'state', stateDir: '' }, 'darwin'));

  await withTempDir(async (root) => {
    const stateDir = path.join(root, 'state');
    const libDir = path.join(root, 'lib');
    const logger = createProductLogger({
      proc: 'main',
      target: { kind: 'state', stateDir },
      appVersion: '0.1.0',
      buildHash: BUILD_HASH,
      pid: 3100,
      run: RUN_ID,
      maxFileBytes: 420,
      now: () => new Date('2026-12-13T11:00:00.000Z'),
    });
    const stateFile = await logger.open();
    assert.equal(path.dirname(stateFile), path.join(stateDir, 'logs'));

    const libFile = await logger.setTarget({ kind: 'library', libraryRoot: libDir });
    assert.equal(path.dirname(libFile), path.join(libDir, 'logs'));
    const stateRecs = await readJsonlRecords(stateFile);
    assert.equal(stateRecs[stateRecs.length - 1]?.event, 'log.moved');
    assert.equal(stateRecs[stateRecs.length - 1]?.attrs?.dir_sha256, hashPath(path.join(libDir, 'logs')));

    for (let i = 0; i < 6; i += 1) await logger.log('process.started', { proc: 'main' });
    assert.equal(logger.isCapped, true);

    const stateFile2 = await logger.setTarget({ kind: 'state', stateDir });
    await logger.close();
    const libRecs = await readJsonlRecords(libFile);
    assert.equal(
      libRecs.some((r) => r.event === 'log.moved'),
      false,
      'capped file must not receive log.moved',
    );
    const state2Recs = await readJsonlRecords(stateFile2);
    assert.equal(state2Recs[0]?.event, 'log.opened');
  });
});

test('REQ-LOG-020, REQ-LOG-021: ProductLogger post-condition writes log.capped at per-file cap and allows only fatal records afterward', async () => {
  await withTempDir(async (root) => {
    const logger = createProductLogger({
      proc: 'utility',
      target: { kind: 'library', libraryRoot: root },
      appVersion: '0.1.0',
      buildHash: BUILD_HASH,
      pid: 4500,
      run: RUN_ID,
      maxFileBytes: 500,
      now: () => new Date('2026-12-13T14:00:00.000Z'),
    });
    const filePath = await logger.open();
    assert.ok(filePath.length > 0);

    let hitCap = false;
    for (let i = 0; i < 10; i += 1) {
      const r = await logger.log('ingest.done', { sources: i, ms: 5 });
      if (!r.written && r.reason === 'capped') {
        hitCap = true;
        break;
      }
    }
    assert.equal(hitCap, true);
    assert.equal(logger.isCapped, true);

    const warnAfterCap = await logger.log('location.refused', { path_sha256: hashLogPath('/mnt/nfs'), location_class: 'network' });
    assert.equal(warnAfterCap.written, false);
    assert.equal(warnAfterCap.reason, 'capped');

    const fatalAfterCap = await logger.log('process.fatal', { kind: 'uncaught-exception', error: { class: 'Error', code: 'EIO' } });
    assert.equal(fatalAfterCap.written, true);
    assert.equal(fatalAfterCap.record?.level, 'fatal');
    await logger.close();

    const recs = await readJsonlRecords(filePath);
    const cappedIdx = recs.findIndex((r) => r.event === 'log.capped');
    assert.ok(cappedIdx >= 1, 'expected log.capped record');
    assert.equal(recs[cappedIdx]?.attrs?.reason, 'file-cap');
    const afterCapped = recs.slice(cappedIdx + 1);
    assert.equal(afterCapped.length, 1);
    assert.equal(afterCapped[0]?.event, 'process.fatal');
  });
});

test('REQ-LOG-022, REQ-LOG-023, REQ-LOG-024, REQ-LOG-025, REQ-LOG-035, REQ-LOG-037: ProductLogger post-condition prunes >30-day and oldest over-cap logs with log.pruned, spares recent and non-matching files, and caps new files when current-date logs exceed dir cap', async () => {
  const nowDate = new Date('2026-12-13T12:00:00.000Z');
  const oldMtime = new Date('2026-12-13T11:50:00.000Z');
  const recentMtime = new Date('2026-12-13T11:59:50.000Z');

  await withTempDir(async (root) => {
    const logsDir = path.join(root, 'logs');
    await fs.mkdir(logsDir, { recursive: true, mode: 0o700 });

    const seed = async (name: string, size: number, mtime: Date) => {
      const full = path.join(logsDir, name);
      await fs.writeFile(full, 'x'.repeat(size), { mode: 0o600 });
      await fs.utimes(full, mtime, mtime);
    };

    await seed('viewsesh-2026-11-12-cli-100.jsonl', 300, oldMtime); // 31 days old -> age prune
    await seed('viewsesh-2026-11-13-cli-101.jsonl', 300, oldMtime); // 30 days old -> oldest size prune
    await seed('viewsesh-2026-12-11-main-102.jsonl', 300, recentMtime); // modified 10s ago -> spared
    await seed('viewsesh-2026-12-20-utility-103.jsonl', 300, oldMtime); // future-dated -> size pruned last
    await seed('user-note.txt', 5000, oldMtime); // non-matching -> never deleted

    const logger = createProductLogger({
      proc: 'cli',
      target: { kind: 'library', libraryRoot: root },
      appVersion: '0.1.0',
      buildHash: BUILD_HASH,
      pid: 2000,
      run: RUN_ID,
      maxDirBytes: 600,
      now: () => nowDate,
    });
    const filePath = await logger.open();
    await logger.close();

    const remaining = new Set(await fs.readdir(logsDir));
    assert.equal(remaining.has('viewsesh-2026-11-12-cli-100.jsonl'), false, '31-day-old file must be age-pruned');
    assert.equal(remaining.has('viewsesh-2026-11-13-cli-101.jsonl'), false, 'oldest over-cap file must be size-pruned');
    assert.equal(remaining.has('viewsesh-2026-12-20-utility-103.jsonl'), false, 'future-dated file must be size-pruned when still over cap');
    assert.equal(remaining.has('viewsesh-2026-12-11-main-102.jsonl'), true, 'file modified within 60s must be spared');
    assert.equal(remaining.has('user-note.txt'), true, 'non-matching file must never be deleted');

    const recs = await readJsonlRecords(filePath);
    const pruned = recs.filter((r) => r.event === 'log.pruned');
    assert.deepEqual(
      pruned.map((r) => r.attrs),
      [
        { date: '2026-11-12', proc: 'cli', bytes: 300, reason: 'age' },
        { date: '2026-11-13', proc: 'cli', bytes: 300, reason: 'size' },
        { date: '2026-12-20', proc: 'utility', bytes: 300, reason: 'size' },
      ],
    );
  });

  await withTempDir(async (root) => {
    const logsDir = path.join(root, 'logs');
    await fs.mkdir(logsDir, { recursive: true, mode: 0o700 });
    const sameDay = path.join(logsDir, 'viewsesh-2026-12-13-main-900.jsonl');
    await fs.writeFile(sameDay, 'y'.repeat(900), { mode: 0o600 });
    await fs.utimes(sameDay, oldMtime, oldMtime);

    const logger = createProductLogger({
      proc: 'cli',
      target: { kind: 'library', libraryRoot: root },
      appVersion: '0.1.0',
      buildHash: BUILD_HASH,
      pid: 2001,
      run: RUN_ID,
      maxDirBytes: 600,
      now: () => nowDate,
    });
    const filePath = await logger.open();
    assert.equal(logger.isCapped, true);

    const infoRes = await logger.log('process.started', { proc: 'cli' });
    assert.equal(infoRes.written, false);
    assert.equal(infoRes.reason, 'capped');

    const fatalRes = await logger.log('process.fatal', { kind: 'fatal-error', error: { class: 'Error' } });
    assert.equal(fatalRes.written, true);
    await logger.close();

    const recs = await readJsonlRecords(filePath);
    assert.deepEqual(
      recs.map((r) => r.event),
      ['log.opened', 'log.capped', 'process.fatal'],
    );
    assert.equal(recs[1]?.attrs?.reason, 'dir-cap');
  });
});

test('REQ-LOG-028: ProductLogger post-condition flushes fatal records and completes unflushed when sync fails with ERR_ACCESS_DENIED', async () => {
  let syncCalls = 0;
  let syncError: Error | null = null;
  const makeFs = (): LoggerFsOps => ({
    mkdir: async () => undefined,
    open: async () => ({
      write: async () => undefined,
      sync: async () => {
        syncCalls += 1;
        if (syncError) throw syncError;
      },
      close: async () => undefined,
    }),
    readdir: async () => [],
    stat: async () => ({ size: 0, mtimeMs: 0, isFile: () => true }),
    unlink: async () => undefined,
  });

  const logger = createProductLogger({
    proc: 'cli',
    target: { kind: 'state', stateDir: '/fixture/state' },
    appVersion: '0.1.0',
    buildHash: BUILD_HASH,
    pid: 4100,
    run: RUN_ID,
    platform: 'linux',
    now: () => new Date('2026-12-13T10:00:00.000Z'),
    fsOps: makeFs(),
  });
  await logger.open();
  await logger.log('process.started', { proc: 'cli' });
  assert.equal(syncCalls, 0);

  const okFatal = await logger.log('process.fatal', { kind: 'uncaught-exception', error: { class: 'TypeError' } });
  assert.equal(okFatal.written, true);
  assert.equal(syncCalls, 1);

  syncError = errno('ERR_ACCESS_DENIED');
  const permFatal = await logger.log('process.fatal', { kind: 'unhandled-rejection', error: { class: 'Error' } });
  assert.equal(permFatal.written, true);
  assert.equal(syncCalls, 2);

  syncError = errno('EIO');
  await assert.rejects(() => logger.log('process.fatal', { kind: 'fatal-error', error: { class: 'Error' } }), { code: 'EIO' });
  await logger.close();
});

test('REQ-SEC-500, REQ-SEC-501: ProductLogger post-condition passes mode 0o700 for logs directory and 0o600 for log files and enforces POSIX permissions', async () => {
  let mkdirMode = 0;
  let openMode = 0;
  let openFlags = '';
  const spyFs: LoggerFsOps = {
    mkdir: async (_d, opts) => {
      mkdirMode = opts.mode;
    },
    open: async (_p, flags, mode) => {
      openFlags = flags;
      openMode = mode;
      return { write: async () => undefined, sync: async () => undefined, close: async () => undefined };
    },
    readdir: async () => [],
    stat: async () => ({ size: 0, mtimeMs: 0, isFile: () => true }),
    unlink: async () => undefined,
  };

  const spyLogger = createProductLogger({
    proc: 'main',
    target: { kind: 'library', libraryRoot: '/fixture/lib' },
    appVersion: '0.1.0',
    buildHash: BUILD_HASH,
    pid: 1234,
    run: RUN_ID,
    platform: 'linux',
    fsOps: spyFs,
  });
  await spyLogger.open();
  await spyLogger.close();
  assert.equal(mkdirMode, 0o700);
  assert.equal(openMode, 0o600);
  assert.equal(openFlags, 'wx');

  await withTempDir(async (root) => {
    const logger = createProductLogger({
      proc: 'main',
      target: { kind: 'library', libraryRoot: root },
      appVersion: '0.1.0',
      buildHash: BUILD_HASH,
      pid: 1235,
      run: RUN_ID,
    });
    const filePath = await logger.open();
    await logger.close();
    if (process.platform !== 'win32') {
      assert.equal((await fs.stat(path.join(root, 'logs'))).mode & 0o777, 0o700);
      assert.equal((await fs.stat(filePath)).mode & 0o777, 0o600);
    }
  });
});

test('REQ-SEC-048, REQ-SEC-525, REQ-SEC-526, REQ-SEC-527: hashLogPath, sanitizeLogLocator, sanitizeLogError, and validateLogAttrs post-condition exclude record content, raw paths, locator bytes, and error messages from log records', async () => {
  const sentinelPath = '/synthetic/fixture-transcript-dir/fixture-session.jsonl';
  const locatorEntry = 'fixture-locator-entry-001';
  const sentinelMsg = 'fixture-record-content-marker-002';

  assert.equal(hashLogPath(sentinelPath), hashPath(sentinelPath));
  assert.match(hashLogPath(sentinelPath), SHA256_RE);

  const locator = sanitizeLogLocator({ kind: 'sqlite-kv', line: 5, byteOffset: 120, rowid: 9, keyBytes: locatorEntry });
  assert.equal(locator.kind, 'sqlite-kv');
  assert.equal(locator.line, 5);
  assert.equal(locator.byte_offset, 120);
  assert.equal(locator.rowid, 9);
  assert.match(locator.key_sha256 ?? '', SHA256_RE);
  assert.equal(JSON.stringify(locator).includes(locatorEntry), false);
  assert.throws(() => sanitizeLogLocator({ kind: 'line', line: -1 }));

  const codeRoot = path.join(path.sep, 'app', 'viewsesh');
  const innerFrame = path.join(codeRoot, 'packages', 'core', 'src', 'logging', 'index.ts');
  const hostileErr = Object.assign(new TypeError(`${sentinelMsg} at ${sentinelPath}`), {
    code: 'ENOENT',
    syscall: 'open',
    errno: -2,
    path: sentinelPath,
    dest: sentinelPath,
    stack: `TypeError: ${sentinelMsg}\n    at writeLine (${innerFrame}:42:7)\n    at externalFn (/external/vendor/lib.js:9:3)`,
  });
  const sanitized = sanitizeLogError(hostileErr, codeRoot);
  assert.deepEqual(sanitized.error, { class: 'TypeError', code: 'ENOENT', syscall: 'open', errno: -2 });
  assert.deepEqual(sanitized.frames, ['packages/core/src/logging/index.ts:42:7', '<external>']);

  await withTempDir(async (root) => {
    const logger = createProductLogger({
      proc: 'utility',
      target: { kind: 'library', libraryRoot: root },
      appVersion: '0.1.0',
      buildHash: BUILD_HASH,
      pid: 7001,
      run: RUN_ID,
      now: () => new Date('2026-12-13T16:00:00.000Z'),
    });
    const filePath = await logger.open();
    await logger.log('ingest.record-error', {
      file_sha256: hashLogPath(sentinelPath),
      locator,
      error: sanitized.error,
    });
    await logger.log('process.fatal', {
      kind: 'fatal-error',
      error: sanitized.error,
      frames: sanitized.frames,
    });
    await logger.close();

    const raw = await fs.readFile(filePath, 'utf8');
    assert.equal(raw.includes(sentinelPath), false, 'raw filesystem path must never appear in product logs');
    assert.equal(raw.includes(locatorEntry), false, 'raw locator key bytes must never appear in product logs');
    assert.equal(raw.includes(sentinelMsg), false, 'error message / record content must never appear in product logs');
    assert.equal(raw.includes('/external/vendor/lib.js'), false, 'external stack paths must never appear in product logs');

    assert.throws(() => validateLogAttrs('location.refused', { path_sha256: sentinelPath, location_class: 'network' }));
    assert.throws(() => validateLogAttrs('ingest.record-error', { file_sha256: hashLogPath(sentinelPath), locator: { kind: 'sqlite-kv', key: locatorEntry } }));
    assert.throws(() => validateLogAttrs('process.fatal', { kind: 'fatal-error', error: { class: 'Error', message: sentinelMsg } }));
  });
});

test('REQ-LOG-006: LOG_EVENT_REGISTRY post-condition declares an allowed RFC-0013 source for every registered attribute', () => {
  assert.deepEqual([...ALLOWED_ATTR_SOURCES].sort(), ['fixed-list', 'hash', 'measured', 'runtime-version']);
  for (const [eventName, def] of Object.entries(LOG_EVENT_REGISTRY)) {
    for (const [attrName, spec] of Object.entries(def.attrs)) {
      assert.equal(spec.source !== undefined && ALLOWED_ATTR_SOURCES.has(spec.source), true, `${eventName}.${attrName} must declare an allowed source`);
    }
  }
  assert.equal(LOG_EVENT_REGISTRY['log.opened'].attrs.version.source, 'runtime-version');
  assert.equal(LOG_EVENT_REGISTRY['log.moved'].attrs.dir_sha256.source, 'hash');
  assert.equal(LOG_EVENT_REGISTRY['log.capped'].attrs.bytes.source, 'measured');
  assert.equal(LOG_EVENT_REGISTRY['log.capped'].attrs.reason.source, 'fixed-list');
});

test('REQ-LOG-034: ProductLogger post-condition schedules an unref UTC-midnight timer that closes idle files automatically', async () => {
  await withTempDir(async (root) => {
    let now = new Date('2026-12-13T23:59:59.500Z');
    const timers: Array<{ delayMs: number; unrefed: boolean; cleared: boolean; fn: () => void }> = [];
    const handles = new Map<object, (typeof timers)[number]>();
    const timerOps: LoggerTimerOps = {
      setTimeout(fn, ms) {
        const entry = { delayMs: ms, unrefed: false, cleared: false, fn };
        const h = {
          unref() {
            entry.unrefed = true;
          },
        };
        timers.push(entry);
        handles.set(h, entry);
        return h;
      },
      clearTimeout(handle) {
        const entry = handles.get(handle);
        if (entry) entry.cleared = true;
      },
    };
    const logger = createProductLogger({
      proc: 'main',
      target: { kind: 'library', libraryRoot: root },
      appVersion: '0.1.0',
      buildHash: BUILD_HASH,
      pid: 7101,
      run: RUN_ID,
      now: () => now,
      timerOps,
    });
    try {
      const firstFile = await logger.open();
      assert.equal(timers.length, 1);
      assert.equal(timers[0].delayMs, 500);
      assert.equal(timers[0].unrefed, true);
      now = new Date('2026-12-14T00:00:00.000Z');
      timers[0].fn();
      await logger.flush();
      assert.equal(logger.currentFilePath, null, 'idle file must close automatically at UTC midnight without polling checkRollover');
      await logger.log('process.started', { proc: 'main' });
      assert.notEqual(logger.currentFilePath, firstFile);
      assert.match(path.basename(logger.currentFilePath ?? ''), /^viewsesh-2026-12-14-main-7101\.jsonl$/);
      assert.equal(timers.length, 2);
    } finally {
      await logger.close();
    }
    assert.equal(
      timers.every((t) => t.cleared),
      true,
    );
  });
});

test('REQ-LOG-022, REQ-LOG-035: ProductLogger post-condition prunes >30-day logs on UTC date advance and caps same-day setTarget return to an over-cap directory', async () => {
  await withTempDir(async (root) => {
    const [dirA, dirB] = [path.join(root, 'lib-a'), path.join(root, 'lib-b')];
    const logsA = path.join(dirA, 'logs');
    await fs.mkdir(logsA, { recursive: true, mode: 0o700 });
    await fs.writeFile(path.join(logsA, 'viewsesh-2026-11-13-cli-81.jsonl'), '{"old":1}\n', 'utf8');
    let now = new Date('2026-12-13T23:59:50.000Z');
    const logger = createProductLogger({
      proc: 'main',
      target: { kind: 'library', libraryRoot: dirA },
      appVersion: '0.1.0',
      buildHash: BUILD_HASH,
      pid: 7102,
      run: RUN_ID,
      maxDirBytes: 1024,
      now: () => now,
    });
    try {
      await logger.open();
      assert.equal((await fs.readdir(logsA)).includes('viewsesh-2026-11-13-cli-81.jsonl'), true, '30-day-old file stays on day 30');
      now = new Date('2026-12-14T00:00:05.000Z');
      await logger.log('process.started', { proc: 'main' });
      assert.equal((await fs.readdir(logsA)).includes('viewsesh-2026-11-13-cli-81.jsonl'), false, '31-day-old file must be age-pruned on new UTC date');
      const day2Recs = await readJsonlRecords(logger.currentFilePath ?? '');
      assert.equal(
        day2Recs.some((r) => r.event === 'log.pruned' && r.attrs?.date === '2026-11-13' && r.attrs?.reason === 'age'),
        true,
      );
      await logger.setTarget({ kind: 'library', libraryRoot: dirB });
      await fs.writeFile(path.join(logsA, 'viewsesh-2026-12-14-utility-82.jsonl'), 'x'.repeat(2048), 'utf8');
      const reopenedA = await logger.setTarget({ kind: 'library', libraryRoot: dirA });
      assert.equal(logger.isCapped, true, 'returning same-day to an over-cap directory must cap the newly opened file');
      const reopenedRecs = await readJsonlRecords(reopenedA);
      assert.equal(
        reopenedRecs.some((r) => r.event === 'log.capped' && r.attrs?.reason === 'dir-cap'),
        true,
      );
    } finally {
      await logger.close();
    }
  });
});

test('REQ-LOG-017, REQ-LOG-018, REQ-SEC-020: createProductLogger and ProductLogger.setTarget post-condition resolve and join host filesystem paths with host OS semantics even when metadata platform differs, while preserving platform path semantics for injected fsOps', async () => {
  await withTempDir(async (root) => {
    const libA = path.join(root, 'lib-a');
    const stateB = path.join(root, 'state-b');
    const expectedLibLogs = path.join(libA, 'logs');
    const expectedStateLogs = path.join(stateB, 'logs');
    const fixedNow = new Date('2026-12-13T18:00:00.000Z');
    const crossPlatform: readonly { platform: 'darwin' | 'linux' | 'win32'; arch: 'arm64' | 'x64'; release: string }[] = [
      { platform: 'win32', arch: 'x64', release: '10.0.26100' },
      { platform: 'linux', arch: 'x64', release: '6.14.0' },
      { platform: 'darwin', arch: 'arm64', release: '25.2.0' },
    ];

    for (const [i, meta] of crossPlatform.entries()) {
      let logger: ReturnType<typeof createProductLogger> | undefined;
      assert.doesNotThrow(() => {
        logger = createProductLogger({
          proc: 'utility',
          target: { kind: 'library', libraryRoot: libA },
          appVersion: '0.1.0',
          buildHash: BUILD_HASH,
          pid: 8100 + i,
          run: RUN_ID,
          platform: meta.platform,
          arch: meta.arch,
          osRelease: meta.release,
          now: () => fixedNow,
        });
      });
      if (logger === undefined) assert.fail('expected ProductLogger instance');
      assert.equal(logger.currentDirectory, expectedLibLogs);
      const firstFile = await logger.open();
      try {
        assert.equal(path.dirname(firstFile), expectedLibLogs);
        const movedFile = await logger.setTarget({ kind: 'state', stateDir: stateB });
        assert.equal(logger.currentDirectory, expectedStateLogs);
        assert.equal(path.dirname(movedFile), expectedStateLogs);
      } finally {
        await logger.close();
      }
      const firstRecs = await readJsonlRecords(firstFile);
      assert.equal(firstRecs[0]?.event, 'log.opened');
      assert.deepEqual(firstRecs[0]?.attrs?.os, { platform: meta.platform, arch: meta.arch, release: meta.release });
      assert.equal(firstRecs[firstRecs.length - 1]?.event, 'log.moved');
      assert.equal(firstRecs[firstRecs.length - 1]?.attrs?.dir_sha256, hashPath(expectedStateLogs));
    }
  });

  const makeSpyFs = (): { fsOps: LoggerFsOps; mkdirs: string[]; opened: string[] } => {
    const mkdirs: string[] = [];
    const opened: string[] = [];
    return {
      mkdirs,
      opened,
      fsOps: {
        mkdir: async (dir) => {
          mkdirs.push(dir);
        },
        open: async (filePath) => {
          opened.push(filePath);
          return { write: async () => undefined, sync: async () => undefined, close: async () => undefined };
        },
        readdir: async () => [],
        stat: async () => ({ size: 0, mtimeMs: 0, isFile: () => true }),
        unlink: async () => undefined,
      },
    };
  };

  const winSpy = makeSpyFs();
  const winLogger = createProductLogger({
    proc: 'cli',
    target: { kind: 'library', libraryRoot: 'C:\\Users\\fixture-user\\lib' },
    appVersion: '0.1.0',
    buildHash: BUILD_HASH,
    pid: 8201,
    run: RUN_ID,
    platform: 'win32',
    now: () => new Date('2026-12-13T18:00:00.000Z'),
    fsOps: winSpy.fsOps,
  });
  assert.equal(winLogger.currentDirectory, 'C:\\Users\\fixture-user\\lib\\logs');
  const winPath = await winLogger.open();
  const winMovedPath = await winLogger.setTarget({ kind: 'state', stateDir: 'C:\\Users\\fixture-user\\state' });
  await winLogger.close();
  assert.deepEqual(winSpy.mkdirs, ['C:\\Users\\fixture-user\\lib\\logs', 'C:\\Users\\fixture-user\\state\\logs']);
  assert.equal(winPath, 'C:\\Users\\fixture-user\\lib\\logs\\viewsesh-2026-12-13-cli-8201.jsonl');
  assert.equal(winMovedPath, 'C:\\Users\\fixture-user\\state\\logs\\viewsesh-2026-12-13-cli-8201.jsonl');

  const posixSpy = makeSpyFs();
  const posixLogger = createProductLogger({
    proc: 'cli',
    target: { kind: 'state', stateDir: '/home/fixture-user/.local/state/viewsesh' },
    appVersion: '0.1.0',
    buildHash: BUILD_HASH,
    pid: 8202,
    run: RUN_ID,
    platform: 'linux',
    now: () => new Date('2026-12-13T18:00:00.000Z'),
    fsOps: posixSpy.fsOps,
  });
  assert.equal(posixLogger.currentDirectory, '/home/fixture-user/.local/state/viewsesh/logs');
  const posixPath = await posixLogger.open();
  const posixMovedPath = await posixLogger.setTarget({ kind: 'library', libraryRoot: '/home/fixture-user/lib' });
  await posixLogger.close();
  assert.deepEqual(posixSpy.mkdirs, ['/home/fixture-user/.local/state/viewsesh/logs', '/home/fixture-user/lib/logs']);
  assert.equal(posixPath, '/home/fixture-user/.local/state/viewsesh/logs/viewsesh-2026-12-13-cli-8202.jsonl');
  assert.equal(posixMovedPath, '/home/fixture-user/lib/logs/viewsesh-2026-12-13-cli-8202.jsonl');
});
