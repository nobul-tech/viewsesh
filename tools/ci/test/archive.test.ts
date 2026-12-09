// Tests for tools/ci/src/archive.ts, the tar.gz and zip reader that
// ci:fetch-tool takes a pinned binary out of (RFC-0008 REQ-BLD-091). Every
// archive is built in memory by ./archives.ts, so the tests need no system
// tools and no network.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import zlib from 'node:zlib';
import { archiveKind, listMembers, readMember } from '../src/archive.ts';
import { assertBytes, paxRecord, sampleBytes, tar, tarGz, timestampExtra, zip } from './archives.ts';

const enc = new TextEncoder();

// A ustar prefix field holds the directories of a path longer than the
// 100-byte name field.
const LONG_PREFIX = `deep/${'p'.repeat(120)}`;
const LONG_PATH = `${LONG_PREFIX}/tool`;

const TOP = sampleBytes(1000, 1);
const GH = sampleBytes(512, 2);
const LICENSE = sampleBytes(513, 3);
const LONG = sampleBytes(77, 4);

function sampleTarGz(): Uint8Array {
  return tarGz([
    { name: 'actionlint', data: TOP, mode: 0o755 },
    { name: 'gh_2.106.0_linux_amd64/', type: '5' },
    { name: 'gh_2.106.0_linux_amd64/bin/', type: '5' },
    { name: 'gh_2.106.0_linux_amd64/bin/gh', data: GH, mode: 0o755 },
    { name: 'gh_2.106.0_linux_amd64/empty', data: '' },
    { name: 'PaxHeaders/LICENSE', type: 'x', data: paxRecord('mtime', '1700000000.5') },
    { name: 'LICENSE', data: LICENSE },
    { name: 'tool', prefix: LONG_PREFIX, data: LONG, mode: 0o755 },
  ]);
}

const EXE = sampleBytes(700, 5);
const NOTICE = enc.encode('MIT License\n'.repeat(40));
const README = enc.encode('read me\n'.repeat(60));

function sampleZip(): Uint8Array {
  return zip(
    [
      { name: 'bin/', localExtra: timestampExtra() },
      { name: 'bin/gh.exe', data: EXE, method: 0, localExtra: timestampExtra() },
      { name: 'LICENSE', data: NOTICE, method: 8 },
      { name: 'README.md', data: README, method: 8, descriptor: true, localExtra: timestampExtra() },
    ],
    'an archive comment',
  );
}

test('REQ-BLD-091 archiveKind names tar.gz for .tar.gz and .tgz, zip for .zip, in any case', () => {
  assert.equal(archiveKind('gitleaks_8.30.1_linux_x64.tar.gz'), 'tar.gz');
  assert.equal(archiveKind('tool.tgz'), 'tar.gz');
  assert.equal(archiveKind('gh_2.106.0_windows_amd64.zip'), 'zip');
  assert.equal(archiveKind('GH_2.106.0_WINDOWS_AMD64.ZIP'), 'zip');
  assert.equal(archiveKind('ACTIONLINT.TAR.GZ'), 'tar.gz');
  assert.equal(archiveKind('Tool.TGZ'), 'tar.gz');
});

test('REQ-BLD-091 archiveKind is undefined for any other suffix', () => {
  assert.equal(archiveKind('node-v26.15.0-linux-x64.tar.xz'), undefined);
  assert.equal(archiveKind('tool.gz'), undefined);
  assert.equal(archiveKind('tool.tar'), undefined);
  assert.equal(archiveKind('tool.zip.sig'), undefined);
  assert.equal(archiveKind('zip'), undefined);
});

test('REQ-BLD-091 listMembers lists every tar.gz entry in order, directories and the pax header included', () => {
  assert.deepEqual(listMembers(sampleTarGz(), 'tar.gz'), [
    'actionlint',
    'gh_2.106.0_linux_amd64/',
    'gh_2.106.0_linux_amd64/bin/',
    'gh_2.106.0_linux_amd64/bin/gh',
    'gh_2.106.0_linux_amd64/empty',
    'PaxHeaders/LICENSE',
    'LICENSE',
    LONG_PATH,
  ]);
});

test('REQ-BLD-091 readMember returns a tar.gz member at the top and one under dir/bin/ byte for byte', () => {
  const archive = sampleTarGz();
  assertBytes(readMember(archive, 'tar.gz', 'actionlint'), TOP, 'actionlint');
  assertBytes(readMember(archive, 'tar.gz', 'gh_2.106.0_linux_amd64/bin/gh'), GH, 'gh_2.106.0_linux_amd64/bin/gh');
});

test('REQ-BLD-091 readMember returns an empty tar.gz member as zero bytes', () => {
  assertBytes(readMember(sampleTarGz(), 'tar.gz', 'gh_2.106.0_linux_amd64/empty'), new Uint8Array(0), 'gh_2.106.0_linux_amd64/empty');
});

test('REQ-BLD-091 readMember finds a tar.gz member whose path uses the ustar prefix field', () => {
  assertBytes(readMember(sampleTarGz(), 'tar.gz', LONG_PATH), LONG, LONG_PATH);
});

test('REQ-BLD-091 readMember finds the tar.gz member that follows a pax header entry', () => {
  assertBytes(readMember(sampleTarGz(), 'tar.gz', 'LICENSE'), LICENSE, 'LICENSE');
});

test('REQ-BLD-091 readMember is undefined for a path the tar.gz lacks, a partial path included', () => {
  const archive = sampleTarGz();
  assert.equal(readMember(archive, 'tar.gz', 'gh'), undefined);
  assert.equal(readMember(archive, 'tar.gz', 'gh_2.106.0_linux_amd64/bin'), undefined);
  assert.equal(readMember(archive, 'tar.gz', 'tool'), undefined);
});

test('REQ-BLD-091 listMembers lists every zip entry in central-directory order', () => {
  assert.deepEqual(listMembers(sampleZip(), 'zip'), ['bin/', 'bin/gh.exe', 'LICENSE', 'README.md']);
});

test('REQ-BLD-091 readMember returns a stored zip member whose local header has its own extra field', () => {
  assertBytes(readMember(sampleZip(), 'zip', 'bin/gh.exe'), EXE, 'bin/gh.exe');
});

test('REQ-BLD-091 readMember inflates a deflated zip member', () => {
  assertBytes(readMember(sampleZip(), 'zip', 'LICENSE'), NOTICE, 'LICENSE');
});

test('REQ-BLD-091 readMember takes sizes from the central directory for a data-descriptor zip member', () => {
  assertBytes(readMember(sampleZip(), 'zip', 'README.md'), README, 'README.md');
});

test('REQ-BLD-091 readMember is undefined for a path the zip lacks', () => {
  const archive = sampleZip();
  assert.equal(readMember(archive, 'zip', 'gh.exe'), undefined);
  assert.equal(readMember(archive, 'zip', 'bin/gh'), undefined);
});

test('REQ-BLD-091 readMember throws on input that is not gzip', () => {
  assert.throws(() => readMember(enc.encode('this is not a gzip stream at all'), 'tar.gz', 'actionlint'));
});

test('REQ-BLD-091 readMember throws on a truncated tar.gz', () => {
  const archive = sampleTarGz();
  assert.throws(() => readMember(archive.subarray(0, Math.floor(archive.length / 2)), 'tar.gz', 'LICENSE'));
});

test('REQ-BLD-091 readMember throws naming the method of a zip member it cannot decompress', () => {
  const archive = zip([{ name: 'bin/gh.exe', data: EXE, method: 12 }]);
  assert.throws(
    () => readMember(archive, 'zip', 'bin/gh.exe'),
    (e: unknown) => e instanceof Error && /\b12\b/.test(e.message),
  );
});

test('REQ-BLD-091 readMember throws on a zip with no end-of-central-directory record', () => {
  const archive = sampleZip();
  assert.throws(() => readMember(archive.subarray(0, archive.length - 40), 'zip', 'bin/gh.exe'));
});

// Added with the code (305f-15-2-fetch-code): one test per malformed-input
// branch of the reader.

/** Rewrites a header field of the first tar entry and its checksum, then gzips the archive. */
function retarWithField(raw: Uint8Array, offset: number, value: string): Uint8Array {
  const copy = Uint8Array.from(raw);
  copy.fill(0, offset, offset + 12);
  copy.set(new TextEncoder().encode(value), offset);
  copy.fill(0x20, 148, 156);
  let sum = 0;
  for (let i = 0; i < 512; i++) sum += copy[i];
  copy.set(new TextEncoder().encode(`${sum.toString(8).padStart(6, '0')}\0 `), 148);
  return new Uint8Array(zlib.gzipSync(copy));
}

/** Offset of the first occurrence of a 4-byte little-endian signature. */
function signatureAt(archive: Uint8Array, signature: number, from = 0): number {
  const view = new DataView(archive.buffer, archive.byteOffset, archive.byteLength);
  for (let i = from; i + 4 <= archive.length; i++) if (view.getUint32(i, true) === signature) return i;
  throw new Error(`signature ${signature.toString(16)} not found`);
}

test('REQ-BLD-091 readMember throws on a tar header whose checksum does not match', () => {
  const raw = tar([{ name: 'actionlint', data: TOP, mode: 0o755 }]);
  const copy = Uint8Array.from(raw);
  copy[0] ^= 0x01;
  assert.throws(() => readMember(new Uint8Array(zlib.gzipSync(copy)), 'tar.gz', 'actionlint'), /checksum/);
});

test('REQ-BLD-091 readMember throws on a tar size field that is not octal', () => {
  const raw = tar([{ name: 'actionlint', data: TOP, mode: 0o755 }]);
  assert.throws(() => readMember(retarWithField(raw, 124, '0000000019a'), 'tar.gz', 'actionlint'), /size/);
});

test('REQ-BLD-091 readMember throws on a tar member whose data runs past the end', () => {
  const raw = tar([{ name: 'actionlint', data: TOP, mode: 0o755 }]);
  assert.throws(() => readMember(new Uint8Array(zlib.gzipSync(raw.subarray(0, 1024))), 'tar.gz', 'actionlint'), /past the end/);
});

test('REQ-BLD-091 readMember throws on a tar with no end-of-archive block', () => {
  const raw = tar([{ name: 'actionlint', data: TOP, mode: 0o755 }]);
  const body = raw.subarray(0, 512 + Math.ceil(TOP.length / 512) * 512);
  assert.throws(() => readMember(new Uint8Array(zlib.gzipSync(body)), 'tar.gz', 'actionlint'), /end-of-archive/);
});

test('REQ-BLD-091 listMembers throws on a zip whose central directory header is damaged', () => {
  const archive = sampleZip();
  const copy = Uint8Array.from(archive);
  copy[signatureAt(archive, 0x02014b50)] ^= 0x01;
  assert.throws(() => listMembers(copy, 'zip'), /central directory/);
});

test('REQ-BLD-091 readMember throws on a zip member whose local header is damaged', () => {
  const copy = sampleZip();
  copy[0] ^= 0x01;
  assert.deepEqual(listMembers(copy, 'zip'), ['bin/', 'bin/gh.exe', 'LICENSE', 'README.md']);
  assert.throws(() => readMember(copy, 'zip', 'bin/'), /local header/);
});

test('REQ-BLD-091 readMember throws on a zip member whose compressed size runs past the end', () => {
  const copy = sampleZip();
  const central = signatureAt(copy, 0x02014b50);
  const second = signatureAt(copy, 0x02014b50, central + 4);
  new DataView(copy.buffer, copy.byteOffset, copy.byteLength).setUint32(second + 20, 0x7fffffff, true);
  assert.throws(() => readMember(copy, 'zip', 'bin/gh.exe'), /past the end/);
});
