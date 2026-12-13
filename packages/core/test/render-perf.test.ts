import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import test from 'node:test';
import * as core from '../src/index.ts';

const UTF8 = new TextEncoder();

function buildBytesFixture(prefixLen: number, invalidCount: number, bidiCount: number, suffixLen: number): { bytes: Uint8Array; expected: string } {
  const prefix = UTF8.encode('a'.repeat(prefixLen));
  const invalid = new Uint8Array(invalidCount).fill(0xff);
  const bidi = UTF8.encode('\u202e'.repeat(bidiCount));
  const suffix = UTF8.encode('b'.repeat(suffixLen));
  const bytes = new Uint8Array(prefix.byteLength + invalid.byteLength + bidi.byteLength + suffix.byteLength);
  bytes.set(prefix, 0);
  bytes.set(invalid, prefix.byteLength);
  bytes.set(bidi, prefix.byteLength + invalid.byteLength);
  bytes.set(suffix, prefix.byteLength + invalid.byteLength + bidi.byteLength);
  const invStart = prefix.byteLength;
  const invEnd = invStart + invalid.byteLength;
  const bidiEnd = invEnd + bidi.byteLength;
  const expected =
    'a'.repeat(prefixLen) + `[0xFF x${invalidCount} bytes ${invStart}..${invEnd}][U+202E x${bidiCount} bytes ${invEnd}..${bidiEnd}]` + 'b'.repeat(suffixLen);
  return { bytes, expected };
}

function buildStringFixture(prefixLen: number, bidiCount: number, suffixLen: number): { text: string; expected: string } {
  const text = 'x'.repeat(prefixLen) + '\u202e'.repeat(bidiCount) + '\u0000' + 'y'.repeat(suffixLen);
  const bidiEnd = prefixLen + bidiCount * 3;
  const expected = 'x'.repeat(prefixLen) + `[U+202E x${bidiCount} bytes ${prefixLen}..${bidiEnd}][U+0000]` + 'y'.repeat(suffixLen);
  return { text, expected };
}

test('REQ-SEC-260, REQ-SEC-254, REQ-UI-026: renderBytesWithMarkers scales linearly on large valid and invalid-UTF-8 inputs', () => {
  // Fast quadratic tripwire (24 KiB): O(N^2) trips ERR_ASSERTION in ~1-3 s; O(N) completes in a few ms.
  const probe = buildBytesFixture(24 * 1024 - 96, 32, 32, 32);
  const tProbe = performance.now();
  const probeRes = core.renderBytesWithMarkers(probe.bytes);
  const probeMs = performance.now() - tProbe;
  assert.equal(probeRes.validUtf8, false);
  assert.equal(probeRes.markedRuns, 2);
  assert.equal(probeRes.text.includes('\ufffd'), false);
  assert.equal(probeRes.text, probe.expected);
  assert.ok(probeMs < 300, `renderBytesWithMarkers 24 KiB took ${probeMs.toFixed(1)} ms (expected < 300 ms, linear time)`);

  // 256 KiB invalid-UTF-8 + collapsed bidi run check (only reached after linear-time tripwire passes).
  const medium = buildBytesFixture(256 * 1024 - 128, 64, 32, 32);
  const tMed = performance.now();
  const medRes = core.renderBytesWithMarkers(medium.bytes);
  const medMs = performance.now() - tMed;
  assert.equal(medRes.validUtf8, false);
  assert.equal(medRes.markedRuns, 2);
  assert.equal(medRes.text, medium.expected);
  assert.ok(medMs < 2_000, `renderBytesWithMarkers 256 KiB took ${medMs.toFixed(1)} ms (expected < 2000 ms)`);

  // 1 MiB valid UTF-8 with normal text and collapsed REQ-UI-026 runs.
  const largePrefix = 'm'.repeat(1024 * 1024 - 256);
  const largeStr = largePrefix + '\u200b'.repeat(64) + '\u202e'.repeat(16) + 'n'.repeat(16);
  const largeBytes = UTF8.encode(largeStr);
  const zwspStart = largePrefix.length;
  const zwspEnd = zwspStart + 64 * 3;
  const bidiEnd = zwspEnd + 16 * 3;
  const expectedLarge = largePrefix + `[U+200B x64 bytes ${zwspStart}..${zwspEnd}][U+202E x16 bytes ${zwspEnd}..${bidiEnd}]` + 'n'.repeat(16);
  const tLarge = performance.now();
  const largeRes = core.renderBytesWithMarkers(largeBytes);
  const largeMs = performance.now() - tLarge;
  assert.equal(largeRes.validUtf8, true);
  assert.equal(largeRes.markedRuns, 2);
  assert.equal(largeRes.text, expectedLarge);
  assert.ok(largeMs < 5_000, `renderBytesWithMarkers 1 MiB took ${largeMs.toFixed(1)} ms (expected < 5000 ms)`);
});

test('REQ-SEC-260, REQ-SEC-254, REQ-UI-026: renderStringWithMarkers scales linearly on large text with collapsed marked runs', () => {
  // Fast quadratic tripwire (24 KiB): O(N^2) trips ERR_ASSERTION in ~1-3 s; O(N) completes in a few ms.
  const probe = buildStringFixture(24 * 1024 - 64, 32, 32);
  const tProbe = performance.now();
  const probeOut = core.renderStringWithMarkers(probe.text);
  const probeMs = performance.now() - tProbe;
  assert.equal(probeOut, probe.expected);
  assert.ok(probeMs < 300, `renderStringWithMarkers 24 KiB took ${probeMs.toFixed(1)} ms (expected < 300 ms, linear time)`);

  // 256 KiB with collapsed marked run and unpaired surrogate (REQ-UI-026 / REQ-UI-027).
  const medPrefixLen = 256 * 1024 - 128;
  const medInput = 'p'.repeat(medPrefixLen) + '\u200b'.repeat(64) + '\ud800' + 'q'.repeat(63);
  const medExpected = 'p'.repeat(medPrefixLen) + `[U+200B x64 bytes ${medPrefixLen}..${medPrefixLen + 64 * 3}][U+D800]` + 'q'.repeat(63);
  const tMed = performance.now();
  const medOut = core.renderStringWithMarkers(medInput);
  const medMs = performance.now() - tMed;
  assert.equal(medOut, medExpected);
  assert.ok(medMs < 2_000, `renderStringWithMarkers 256 KiB took ${medMs.toFixed(1)} ms (expected < 2000 ms)`);

  // 1 MiB string with collapsed marked run and single NUL control code point.
  const large = buildStringFixture(1024 * 1024 - 128, 64, 63);
  const tLarge = performance.now();
  const largeOut = core.renderStringWithMarkers(large.text);
  const largeMs = performance.now() - tLarge;
  assert.equal(largeOut, large.expected);
  assert.ok(largeMs < 5_000, `renderStringWithMarkers 1 MiB took ${largeMs.toFixed(1)} ms (expected < 5000 ms)`);
});
