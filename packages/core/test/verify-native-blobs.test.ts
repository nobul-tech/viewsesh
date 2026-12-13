import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { cases as cursorCases } from '../../../fixtures/synthetic/generators/cursor-cli.ts';
import { materializeCase } from '../../../fixtures/synthetic/generators/lib/build.ts';
import * as Core from '../src/index.ts';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const CC_FIX = path.join(ROOT, 'fixtures/synthetic/claude-code');
const CUR_FIX = path.join(ROOT, 'fixtures/synthetic/cursor-cli');
const CTX: Core.CustodyRuntimeContext = {
  osUser: 'fixture-user',
  host: 'fixture-host',
  runtime: 'node/24.24.0',
  toolVersion: '0.1.0',
  buildHash: 'c'.repeat(64),
};

interface NativeBlobCheckLike {
  readonly adapter: string;
  readonly hashKind: string;
  readonly sourceId: string;
  readonly locator: string;
  readonly expectedHash: string;
  readonly actualHash: string;
  readonly status: 'verified' | 'failed' | 'not-applicable';
}

interface NativeBlobCountsLike {
  readonly verified: number;
  readonly failed: number;
  readonly notApplicable: number;
}

type VerifyResExt = Omit<Core.VerifyLibraryResult, 'mismatches'> & {
  readonly mismatches: readonly { readonly kind: string; readonly id: string; readonly detail: string }[];
  readonly nativeBlobChecks?: readonly NativeBlobCheckLike[];
  readonly nativeBlobCounts?: NativeBlobCountsLike;
};

function withTempDir(fn: (dir: string) => void): void {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-vnb-'));
  try {
    fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  }
}

function withStore<T>(dir: string, name: string, fn: (store: Core.LibraryStore) => T): T {
  const store = Core.LibraryStore.open(path.join(dir, name, 'viewsesh.db'));
  try {
    return fn(store);
  } finally {
    store.close();
  }
}

function materializeCursor(dir: string, caseName: string): string {
  const spec = cursorCases.find((c) => c.name === caseName);
  assert.ok(spec !== undefined, `missing cursor-cli fixture ${caseName}`);
  const root = path.join(dir, `in-${caseName}`);
  fs.mkdirSync(root, { recursive: true });
  materializeCase(path.join(CUR_FIX, caseName), root, spec.builtAtTest ?? []);
  return root;
}

test('REQ-ING-016, REQ-PRV-028, REQ-PRC-016: verifyLibrary pre-condition, post-condition, and undefinedBehaviour verify Claude Code api-request-blob SHA-256 hashes (including string-content wrapping), detect tampered blobs, mark non-blob sessions not-applicable, and keep verify.ts free of node:crypto and node:sqlite', () => {
  const src = fs.readFileSync(path.join(ROOT, 'packages/core/src/provenance/verify.ts'), 'utf8');
  assert.doesNotMatch(src, /['"]node:crypto['"]|['"]node:sqlite['"]/, 'verify.ts must not import node:crypto or node:sqlite');
  assert.ok(src.includes('@pre') && src.includes('@post') && src.includes('@undefinedBehaviour'), 'verify.ts exports must carry REQ-PRC-016 TSDoc clauses');

  withTempDir((dir) => {
    // 1. Clean api-log fixture: 4 api-request-blob lines (line 4 uses string message.content + non-ASCII)
    const clean = withStore(dir, 'cc-ok', (store) => {
      Core.ingestFile(store, path.join(CC_FIX, 'api-log/input/cc-api-log.jsonl'), { context: CTX });
      return Core.verifyLibrary(store) as VerifyResExt;
    });
    assert.equal(clean.ok, true);
    assert.equal(clean.mismatches.length, 0);
    assert.ok(Array.isArray(clean.nativeBlobChecks), 'expected nativeBlobChecks array');
    assert.deepEqual(clean.nativeBlobCounts, { verified: 4, failed: 0, notApplicable: 0 });
    assert.equal(clean.nativeBlobChecks.length, 4);
    for (const c of clean.nativeBlobChecks) {
      assert.equal(c.adapter, 'claude-code');
      assert.equal(c.hashKind, 'api-request-blob.hash');
      assert.equal(c.status, 'verified');
      assert.equal(c.actualHash, c.expectedHash);
      assert.match(c.actualHash, Core.SHA256_HEX_RE);
    }
    assert.equal(clean.statement, Core.VERIFICATION_SCOPE_STATEMENT);
    assert.doesNotMatch(`${clean.summary} ${clean.statement}`, /\badmissib(?:le|ility)\b|\bforensically sound\b/i);

    // 2. Tampered api-log-tampered fixture: ingest hashes match, line 5 native blob hash fails
    const bad = withStore(dir, 'cc-bad', (store) => {
      Core.ingestFile(store, path.join(CC_FIX, 'api-log-tampered/input/cc-api-log-tampered.jsonl'), { context: CTX });
      return Core.verifyLibrary(store) as VerifyResExt;
    });
    assert.equal(bad.ok, false);
    assert.deepEqual(bad.nativeBlobCounts, { verified: 3, failed: 1, notApplicable: 0 });
    const failed = bad.nativeBlobChecks?.find((c) => c.status === 'failed');
    assert.ok(failed !== undefined && failed.locator === 'line:5' && failed.actualHash !== failed.expectedHash);
    assert.equal(bad.mismatches.filter((m) => m.kind === 'source-file').length, 0);
    assert.ok(bad.mismatches.some((m) => m.kind === 'native-blob' && m.id.endsWith(':line:5')));

    // 3. Non-blob Claude Code session reports not-applicable with ok: true
    const na = withStore(dir, 'cc-na', (store) => {
      Core.ingestFile(store, path.join(CC_FIX, 'min-main/input/cc-min-main.jsonl'), { context: CTX });
      return Core.verifyLibrary(store) as VerifyResExt;
    });
    assert.equal(na.ok, true);
    assert.equal(na.mismatches.length, 0);
    assert.deepEqual(na.nativeBlobCounts, { verified: 0, failed: 0, notApplicable: 1 });
    assert.equal(na.nativeBlobChecks?.[0]?.status, 'not-applicable');
    assert.equal(na.nativeBlobChecks?.[0]?.adapter, 'claude-code');
  });
});

test('REQ-ING-017, REQ-PRV-028: verifyLibrary pre-condition, post-condition, and undefinedBehaviour verify Cursor CLI 1.x blobs.id (including WAL-only sets) and 2.x cursorDiskKV agentKv:blob SHA-256 hashes, detect corrupt blobs, and mark plain transcripts not-applicable', () => {
  withTempDir((dir) => {
    // 1. Cursor CLI 1.x store-2026-05
    const r05 = materializeCursor(dir, 'store-2026-05');
    const v05 = withStore(dir, 'cur-05', (store) => {
      Core.ingestDirectory(store, r05, { context: CTX, libraryDir: path.join(dir, 'cur-05') });
      return Core.verifyLibrary(store) as VerifyResExt;
    });
    assert.equal(v05.ok, true);
    assert.equal(v05.mismatches.length, 0);
    assert.ok((v05.nativeBlobCounts?.verified ?? 0) >= 17 && v05.nativeBlobCounts?.failed === 0);
    assert.ok(v05.nativeBlobChecks?.every((c) => c.adapter === 'cursor-cli' && c.hashKind === 'blobs.id' && c.status === 'verified'));

    // 2. Cursor CLI 1.x WAL-only source set (db + wal + shm)
    const rWal = materializeCursor(dir, 'store-2026-11-wal-only');
    const vWal = withStore(dir, 'cur-wal', (store) => {
      Core.ingestDirectory(store, rWal, { context: CTX, libraryDir: path.join(dir, 'cur-wal') });
      return Core.verifyLibrary(store) as VerifyResExt;
    });
    assert.equal(vWal.ok, true);
    assert.ok((vWal.nativeBlobCounts?.verified ?? 0) >= 10 && vWal.nativeBlobCounts?.failed === 0);

    // 3. Cursor CLI 2.x session-2x (cursorDiskKV agentKv:blob:* + plain jsonl transcript)
    const r2x = materializeCursor(dir, 'session-2x');
    const v2x = withStore(dir, 'cur-2x', (store) => {
      Core.ingestDirectory(store, r2x, { context: CTX, libraryDir: path.join(dir, 'cur-2x') });
      return Core.verifyLibrary(store) as VerifyResExt;
    });
    assert.equal(v2x.ok, true);
    assert.equal(v2x.mismatches.length, 0);
    assert.ok((v2x.nativeBlobCounts?.verified ?? 0) >= 15 && v2x.nativeBlobCounts?.failed === 0 && v2x.nativeBlobCounts?.notApplicable === 1);
    assert.ok(v2x.nativeBlobChecks?.some((c) => c.hashKind === 'cursorDiskKV.agentKv:blob' && c.status === 'verified'));
    assert.ok(v2x.nativeBlobChecks?.some((c) => c.adapter === 'cursor-cli' && c.status === 'not-applicable'));

    // 4. Cursor CLI 1.x corrupt-blob: ingest hashes match, 1 blob hash fails
    const rCor = materializeCursor(dir, 'corrupt-blob');
    const vCor = withStore(dir, 'cur-cor', (store) => {
      Core.ingestDirectory(store, rCor, { context: CTX, libraryDir: path.join(dir, 'cur-cor') });
      return Core.verifyLibrary(store) as VerifyResExt;
    });
    assert.equal(vCor.ok, false);
    assert.ok((vCor.nativeBlobCounts?.verified ?? 0) >= 10 && vCor.nativeBlobCounts?.failed === 1);
    assert.equal(vCor.mismatches.filter((m) => m.kind === 'source-file').length, 0);
    assert.equal(vCor.mismatches.filter((m) => m.kind === 'native-blob').length, 1);
  });
});
