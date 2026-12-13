import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import {
  ALLOWED_ATTR_SOURCES,
  createProductLogger,
  hashLogPath,
  hashPath,
  LOG_EVENT_REGISTRY,
  LOG_SEVERITY,
  type LogEventName,
  type LogRecord,
  type Platform,
  resolveSearchIndexPaths,
  sanitizeLogError,
  SearchIndex,
  type SearchIndexSetAsideLogEntry,
  validateLogAttrs,
} from '../src/index.ts';

const HOST_PLATFORM: Platform = process.platform === 'win32' ? 'win32' : process.platform === 'darwin' ? 'darwin' : 'linux';
const BUILD_HASH = '40ca9d7a1d9a8cb7986b4f22fac559496aa59c48f470ab82a9e53814b8303286';
const [RUN_ID, CHILD_RUN] = ['9f2c4e1d0b7a4c3e8d6f5a4b3c2d1e0f', '11223344556677889900aabbccddeeff'];
const ALLOWED_ATTR_TYPES = new Set(['count', 'bytes', 'ms', 'bool', 'enum', 'version', 'sha256', 'id', 'date', 'locator', 'error', 'frames', 'os']);
const FIXED_NOW = new Date('2026-12-13T12:30:00.000Z');
const ZERO_SEARCH = { keyword_count: 0, semantic_count: 0, total_results: 0, keyword_ms: 1, semantic_ms: 0, total_ms: 1, incomplete: false };

async function withTempDir(fn: (dir: string) => Promise<void>): Promise<void> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'viewsesh-log-events-'));
  try {
    await fn(dir);
  } finally {
    await fs.rm(dir, { recursive: true, force: true, maxRetries: 5 });
  }
}

async function readJsonlRecords(filePath: string): Promise<LogRecord[]> {
  return (await fs.readFile(filePath, 'utf8'))
    .split('\n')
    .filter((l) => l.length > 0)
    .map((l) => JSON.parse(l) as LogRecord);
}

const makeLogger = (root: string, pid: number) =>
  createProductLogger({
    proc: 'main',
    target: { kind: 'library', libraryRoot: root },
    appVersion: '0.1.0',
    buildHash: BUILD_HASH,
    pid,
    run: RUN_ID,
    platform: HOST_PLATFORM,
    now: () => FIXED_NOW,
  });

test('REQ-SEC-258, REQ-SEC-470, REQ-SEC-472, REQ-LOG-004, REQ-LOG-005, REQ-LOG-006: LOG_EVENT_REGISTRY post-condition registers export.failed, search.completed, and index.set-aside with RFC-0013 allowed types, sources, levels, and sender allow-lists', () => {
  type Spec = { readonly type: string; readonly source: string; readonly optional?: boolean; readonly values?: readonly string[] };
  type Def = { readonly name: string; readonly level: keyof typeof LOG_SEVERITY; readonly senders: readonly string[]; readonly attrs: Record<string, Spec> };
  const reg = LOG_EVENT_REGISTRY as Record<string, Def>;
  for (const name of ['export.failed', 'search.completed', 'index.set-aside'] as const) {
    assert.equal(Object.hasOwn(reg, name), true, `expected ${name} in LOG_EVENT_REGISTRY`);
    const def = reg[name]!;
    assert.equal(def.name, name);
    assert.ok(Object.hasOwn(LOG_SEVERITY, def.level));
    for (const [k, spec] of Object.entries(def.attrs)) {
      assert.equal(ALLOWED_ATTR_TYPES.has(spec.type), true, `disallowed attr type ${spec.type} on ${name}.${k}`);
      assert.equal(ALLOWED_ATTR_SOURCES.has(spec.source as never), true, `disallowed attr source ${spec.source} on ${name}.${k}`);
    }
  }
  const exp = reg['export.failed']!;
  assert.equal(exp.level, 'error');
  assert.deepEqual([...exp.senders].sort(), ['cli', 'export', 'utility']);
  assert.deepEqual(Object.keys(exp.attrs).sort(), ['error', 'partial_sha256', 'stage', 'undeleted_count']);
  assert.deepEqual(exp.attrs.stage!.values, ['init', 'mkdir', 'session', 'index-and-zip', 'commit', 'rename']);

  const src = reg['search.completed']!;
  assert.equal(src.level, 'info');
  assert.deepEqual([...src.senders].sort(), ['cli', 'search']);
  assert.deepEqual(Object.keys(src.attrs).sort(), ['incomplete', 'keyword_count', 'keyword_ms', 'semantic_count', 'semantic_ms', 'total_ms', 'total_results']);

  const idx = reg['index.set-aside']!;
  assert.equal(idx.level, 'warn');
  assert.deepEqual([...idx.senders].sort(), ['cli', 'index']);
  assert.deepEqual(Object.keys(idx.attrs).sort(), ['bytes', 'index_sha256', 'reason', 'refused_sha256']);
  assert.deepEqual(idx.attrs.reason!.values, ['application-id', 'schema-version', 'unexpected-objects', 'schema-mismatch', 'corrupt']);
});

test('REQ-SEC-258, REQ-SEC-456, REQ-SEC-472, REQ-LOG-004, REQ-LOG-005, REQ-LOG-006, REQ-LOG-013, REQ-SEC-525, REQ-SEC-527: ProductLogger and validateLogAttrs post-condition write schema-valid export.failed and search.completed records, enforce sender allow-lists, and reject content, query text, and raw paths', async () => {
  assert.equal(Object.hasOwn(LOG_EVENT_REGISTRY, 'export.failed'), true);
  assert.equal(Object.hasOwn(LOG_EVENT_REGISTRY, 'search.completed'), true);
  const rawExportPath = path.join(path.sep, 'synthetic', 'fixture-exports', 'viewsesh-export-20261213T123000Z.partial');
  const [partialSha, querySentinel, errSentinel] = [hashLogPath(rawExportPath), 'fixture-secret-query-text-001', 'fixture-hostile-error-message-002'];
  const sanitized = sanitizeLogError(Object.assign(new Error(`${errSentinel} at ${rawExportPath}`), { code: 'ENOSPC', syscall: 'write', errno: -28 }));

  assert.throws(() => validateLogAttrs('export.failed' as LogEventName, { stage: 'session-1', undeleted_count: 0 }));
  assert.throws(() => validateLogAttrs('export.failed' as LogEventName, { stage: 'session', undeleted_count: 1, partial_sha256: rawExportPath }));
  assert.throws(() =>
    validateLogAttrs('export.failed' as LogEventName, { stage: 'session', undeleted_count: 0, error: { class: 'Error', message: errSentinel } }),
  );
  assert.throws(() => validateLogAttrs('search.completed' as LogEventName, { ...ZERO_SEARCH, query: querySentinel }));
  assert.throws(() => validateLogAttrs('search.completed' as LogEventName, { ...ZERO_SEARCH, keyword_count: -1 }));

  await withTempDir(async (root) => {
    const logger = makeLogger(root, 4401);
    const filePath = await logger.open();
    const expAttrs = { stage: 'session', error: sanitized.error, undeleted_count: 1, partial_sha256: partialSha };
    const expRelayed = await logger.relay({ proc: 'export', pid: 4402 }, { run: CHILD_RUN, event: 'export.failed', attrs: expAttrs });
    assert.ok(expRelayed.written && expRelayed.record?.level === 'error' && expRelayed.record?.sev === 17 && expRelayed.record?.proc === 'export');

    const srcAttrs = { keyword_count: 3, semantic_count: 1, total_results: 4, keyword_ms: 12, semantic_ms: 18, total_ms: 31, incomplete: false };
    const srcRelayed = await logger.relay({ proc: 'search', pid: 4403 }, { run: CHILD_RUN, event: 'search.completed', attrs: srcAttrs });
    assert.ok(srcRelayed.written && srcRelayed.record?.level === 'info' && srcRelayed.record?.sev === 9 && srcRelayed.record?.proc === 'search');

    const badExp = await logger.relay(
      { proc: 'search', pid: 4403 },
      { run: CHILD_RUN, event: 'export.failed', attrs: { stage: 'commit', undeleted_count: 0 } },
    );
    const badSrc = await logger.relay({ proc: 'renderer', pid: 4404 }, { run: CHILD_RUN, event: 'search.completed', attrs: ZERO_SEARCH });
    assert.ok(!badExp.written && badExp.reason === 'rejected' && !badSrc.written && badSrc.reason === 'rejected');

    await logger.close();
    const raw = await fs.readFile(filePath, 'utf8');
    assert.ok(!raw.includes(rawExportPath) && !raw.includes(querySentinel) && !raw.includes(errSentinel));
    assert.equal((await readJsonlRecords(filePath)).filter((r) => r.event === 'log.relay-rejected').length, 2);
  });
});

test('REQ-SEC-470, REQ-SEC-525, REQ-LOG-004, REQ-LOG-005, REQ-LOG-006, REQ-LOG-013: SearchIndex.open post-condition invokes onSetAsideLog with path hashes, classified reason, and byte size for refused search.db and relays cleanly as index.set-aside', async () => {
  await withTempDir(async (root) => {
    const paths = resolveSearchIndexPaths(root);
    await fs.mkdir(paths.indexDir, { recursive: true, mode: 0o700 });
    const execDb = (sql: string) => {
      const db = new DatabaseSync(paths.dbPath);
      try {
        db.exec(sql);
      } finally {
        db.close();
      }
    };
    const cases: readonly { readonly reason: SearchIndexSetAsideLogEntry['reason']; readonly seed: () => Promise<void> }[] = [
      { reason: 'application-id', seed: async () => execDb('PRAGMA application_id = 0x11223344; CREATE TABLE rogue(x INTEGER);') },
      { reason: 'schema-version', seed: async () => execDb('PRAGMA application_id = 0x76737263; PRAGMA user_version = 99;') },
      {
        reason: 'unexpected-objects',
        seed: async () => {
          SearchIndex.open(root).close();
          execDb('CREATE VIEW rogue_v AS SELECT 1;');
        },
      },
      {
        reason: 'schema-mismatch',
        seed: async () => {
          SearchIndex.open(root).close();
          execDb('DROP INDEX idx_term_stem;');
        },
      },
      { reason: 'corrupt', seed: async () => fs.writeFile(paths.dbPath, 'corrupt-non-sqlite-payload', { encoding: 'utf8', mode: 0o600 }) },
    ];

    const logger = makeLogger(root, 4501);
    const logPath = await logger.open();
    for (const c of cases) {
      await Promise.all([paths.dbPath, `${paths.dbPath}-wal`, `${paths.dbPath}-shm`].map((p) => fs.rm(p, { force: true })));
      await c.seed();
      const expectedBytes = (await fs.stat(paths.dbPath)).size;
      const events: SearchIndexSetAsideLogEntry[] = [];
      SearchIndex.open(root, { onSetAsideLog: (entry) => events.push(entry) }).close();
      assert.equal(events.length, 1, `expected onSetAsideLog once for ${c.reason}`);
      const ev = events[0]!;
      assert.ok(ev.reason === c.reason && ev.indexPathSha256 === hashPath(paths.dbPath) && ev.refusedPathSha256 === hashPath(paths.refusedPath));
      assert.equal(ev.bytes, expectedBytes);
      const attrs = { index_sha256: ev.indexPathSha256, refused_sha256: ev.refusedPathSha256, reason: ev.reason, bytes: ev.bytes };
      const relayed = await logger.relay({ proc: 'index', pid: 4502 }, { run: CHILD_RUN, event: 'index.set-aside', attrs });
      assert.ok(relayed.written && relayed.record?.level === 'warn' && relayed.record?.sev === 13 && relayed.record?.proc === 'index');
    }
    const deniedAttrs = { index_sha256: hashPath(paths.dbPath), refused_sha256: hashPath(paths.refusedPath), reason: 'corrupt', bytes: 10 };
    const denied = await logger.relay({ proc: 'search', pid: 4503 }, { run: CHILD_RUN, event: 'index.set-aside', attrs: deniedAttrs });
    assert.ok(!denied.written && denied.reason === 'rejected');

    await logger.close();
    const raw = await fs.readFile(logPath, 'utf8');
    assert.ok(!raw.includes(paths.dbPath) && !raw.includes(paths.refusedPath));
    assert.equal((await readJsonlRecords(logPath)).filter((r) => r.event === 'index.set-aside').length, cases.length);
  });
});
