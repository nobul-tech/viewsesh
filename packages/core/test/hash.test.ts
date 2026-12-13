import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  buildCustodyEntry,
  canonicalJson,
  capSourceValue,
  GENESIS_PREV_HASH,
  hashBytes,
  hashCanonicalJson,
  hashFileStream,
  hashRecordRow,
  rebuildFromLines,
  SHA256_HEX_RE,
  splitLines,
  toHex,
} from '../src/provenance/hash.ts';

async function withTempDir(fn: (dir: string) => Promise<void>): Promise<void> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'viewsesh-hash-'));
  try {
    await fn(dir);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

test('REQ-PRV-007: hashBytes and hashFileStream post-conditions compute raw-byte SHA-256 without mutating source', async () => {
  assert.equal(hashBytes(new Uint8Array()), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  assert.equal(hashBytes(new TextEncoder().encode('abc')), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  const raw = new Uint8Array([0xef, 0xbb, 0xbf, 0xff, 0xfe, 0x0d, 0x0a, 0x00, 0x61]);
  const copy = new Uint8Array(raw);
  const digest = hashBytes(raw);
  assert.match(digest, SHA256_HEX_RE);
  assert.deepEqual(raw, copy);
  await withTempDir(async (dir) => {
    const file = path.join(dir, 'raw.bin');
    await fs.writeFile(file, raw);
    assert.equal(await hashFileStream(file), digest);
    assert.deepEqual(new Uint8Array(await fs.readFile(file)), copy);
  });
});

test('REQ-STO-010, REQ-STO-011: splitLines and rebuildFromLines post-conditions preserve BOM, EOLs, lone CR, and raw bytes losslessly', () => {
  const samples = [
    new Uint8Array(),
    new Uint8Array([0xef, 0xbb, 0xbf]),
    new Uint8Array([0xef, 0xbb, 0xbf, 0x61, 0x0d, 0x0a, 0x62, 0x0d, 0x63, 0x0a, 0xff, 0xfe]),
    new TextEncoder().encode('only-one-line-no-eol'),
  ];
  for (const sample of samples) {
    const split = splitLines(sample);
    const rebuilt = rebuildFromLines(split.bom, split.lines);
    assert.deepEqual(rebuilt, sample);
    assert.equal(hashBytes(rebuilt), hashBytes(sample));
  }
  const bomOnly = splitLines(new Uint8Array([0xef, 0xbb, 0xbf]));
  assert.equal(bomOnly.bom, true);
  assert.equal(bomOnly.lines.length, 0);

  const mixed = splitLines(new Uint8Array([0xef, 0xbb, 0xbf, 0x61, 0x0d, 0x0a, 0x62, 0x0d, 0x63, 0x0a, 0xff]));
  assert.equal(mixed.bom, true);
  assert.equal(mixed.lines.length, 3);
  assert.equal(mixed.lines[0]?.lineNo, 1);
  assert.equal(mixed.lines[0]?.byteOffset, 3);
  assert.equal(mixed.lines[0]?.eol, '\r\n');
  assert.equal(mixed.lines[0]?.sha256, hashBytes(new Uint8Array([0x61])));
  assert.equal(mixed.lines[1]?.byteOffset, 6);
  assert.deepEqual(mixed.lines[1]?.bytes, new Uint8Array([0x62, 0x0d, 0x63]));
  assert.equal(mixed.lines[1]?.eol, '\n');
  assert.equal(mixed.lines[2]?.eol, '');
});

test('capSourceValue post-condition hex-encodes <64 bytes and SHA-256-hashes >=64 bytes', () => {
  assert.equal(toHex('abc'), '616263');
  const shortBytes = new Uint8Array(63).fill(0x41);
  assert.equal(capSourceValue(shortBytes), toHex(shortBytes));
  const exact64 = new Uint8Array(64).fill(0x41);
  assert.equal(capSourceValue(exact64), hashBytes(exact64));
  const multiByte = 'é'.repeat(32); // 64 UTF-8 bytes
  assert.equal(capSourceValue(multiByte), hashBytes(new TextEncoder().encode(multiByte)));
});

test('canonicalJson, hashCanonicalJson, and hashRecordRow post-conditions and undefinedBehaviour enforce RFC-0002 safe integers and v1 record form', () => {
  assert.equal(canonicalJson({ b: 2, a: [{ y: true, x: null }, -42, 'ok'] }), '{"a":[{"x":null,"y":true},-42,"ok"],"b":2}');
  assert.equal(hashCanonicalJson({ b: 1, a: 2 }), hashCanonicalJson({ a: 2, b: 1 }));
  for (const badNum of [1.5, Number.NaN, Number.POSITIVE_INFINITY, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => canonicalJson(badNum), RangeError);
  }
  for (const badType of [undefined, 1n, () => undefined, Symbol('s')]) {
    assert.throws(() => canonicalJson(badType), TypeError);
  }
  const fileHash = hashBytes(new TextEncoder().encode('line'));
  const form = {
    v: 1 as const,
    source: { file: fileHash },
    locator: { line: 1, offset: 0 },
    seq: 1,
    record: fileHash,
    kind: 'message',
    role: 'user',
    natural_key: toHex('msg-1'),
    ts_raw: toHex('2026-12-12T00:00:00Z'),
    ts_utc: '2026-12-12T00:00:00.000Z',
    ts_precision: 's',
    ts_zone_source: 'written',
    ts_source: 'recorded',
    harness_version: toHex('2.1.0'),
    adapter: 'claude-code',
    adapter_version: '0.1.0',
    uninterpreted: [] as readonly (readonly [string, string])[],
  };
  assert.equal(hashRecordRow(form), hashCanonicalJson(form));
  assert.throws(() => hashRecordRow({ ...form, seq: 0 }), RangeError);
});

test('REQ-PRV-021: buildCustodyEntry post-condition formats RFC-0002 custody JSON with hex os_user/host and validates pre-conditions', () => {
  const built = buildCustodyEntry({
    seq: 1,
    utc: '2026-12-12T00:00:00.000Z',
    event: 'ingest-started',
    osUser: 'fixture-user',
    host: 'fixture-host',
    runtime: 'node/24.24.0',
    toolVersion: '0.1.0',
    buildHash: 'b'.repeat(64),
    inputs: { root: toHex('/tmp/in') },
    outputs: { method: 'drop' },
    prevHash: GENESIS_PREV_HASH,
  });
  const parsed = JSON.parse(built.entryJson) as Record<string, unknown>;
  assert.equal(parsed.v, 1);
  assert.equal(parsed.seq, 1);
  assert.equal(parsed.os_user, toHex('fixture-user'));
  assert.equal(parsed.host, toHex('fixture-host'));
  assert.equal(parsed.runtime, 'node/24.24.0');
  assert.equal(parsed.tool_version, '0.1.0');
  assert.equal(parsed.build_hash, 'b'.repeat(64));
  assert.equal(parsed.prev_hash, GENESIS_PREV_HASH);
  assert.equal(built.entryHash, hashBytes(new TextEncoder().encode(built.entryJson)));
  assert.throws(
    () =>
      buildCustodyEntry({
        seq: 0,
        utc: '2026-12-12T00:00:00.000Z',
        event: 'e',
        osUser: 'u',
        host: 'h',
        runtime: 'r',
        toolVersion: '0',
        buildHash: 'b'.repeat(64),
        inputs: {},
        outputs: {},
        prevHash: GENESIS_PREV_HASH,
      }),
    RangeError,
  );
  assert.throws(
    () =>
      buildCustodyEntry({
        seq: 1,
        utc: '2026-12-12T00:00:00.000Z',
        event: 'e',
        osUser: 'u',
        host: 'h',
        runtime: 'r',
        toolVersion: '0',
        buildHash: 'b'.repeat(64),
        inputs: {},
        outputs: {},
        prevHash: 'bad',
      }),
    RangeError,
  );
});
