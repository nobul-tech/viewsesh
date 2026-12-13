import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import test from 'node:test';
import * as core from '../src/index.ts';

const UTF8 = new TextEncoder();

// Linear-time guard that holds on every machine (P8, D7141-149): the quadratic marker buffer joined its whole
// output on every added character, so a render call made one `Array.prototype.join` per input character.
// A linear render joins its output at most once. Wall-clock times are reported as diagnostics only.
function countJoins<T>(fn: () => T): { result: T; joins: number; ms: number } {
  const orig = Array.prototype.join;
  let joins = 0;
  Array.prototype.join = function (this: unknown[], sep?: string): string {
    joins += 1;
    return orig.call(this, sep);
  };
  const t0 = performance.now();
  try {
    const result = fn();
    return { result, joins, ms: performance.now() - t0 };
  } finally {
    Array.prototype.join = orig;
  }
}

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

test('REQ-SEC-254, REQ-UI-026, REQ-UI-027, REQ-UI-051: renderBytesWithMarkers joins its output at most once on large valid and invalid-UTF-8 inputs', (t) => {
  // 24 KiB probe first: the quadratic buffer fails here by assertion before the larger inputs run.
  const probe = buildBytesFixture(24 * 1024 - 96, 32, 32, 32);
  const p = countJoins(() => core.renderBytesWithMarkers(probe.bytes));
  assert.ok(p.joins <= 1, `renderBytesWithMarkers 24 KiB made ${p.joins} output joins (expected at most 1, linear time)`);
  assert.equal(p.result.validUtf8, false);
  assert.equal(p.result.markedRuns, 2);
  assert.equal(p.result.text.includes('\ufffd'), false);
  assert.equal(p.result.text, probe.expected);
  t.diagnostic(`renderBytesWithMarkers 24 KiB: ${p.ms.toFixed(1)} ms (reported only; performance is judged on the reference machine, D7141-149)`);

  // 256 KiB invalid UTF-8 and a collapsed bidi run.
  const medium = buildBytesFixture(256 * 1024 - 128, 64, 32, 32);
  const m = countJoins(() => core.renderBytesWithMarkers(medium.bytes));
  assert.ok(m.joins <= 1, `renderBytesWithMarkers 256 KiB made ${m.joins} output joins (expected at most 1, linear time)`);
  assert.equal(m.result.validUtf8, false);
  assert.equal(m.result.markedRuns, 2);
  assert.equal(m.result.text, medium.expected);
  t.diagnostic(`renderBytesWithMarkers 256 KiB: ${m.ms.toFixed(1)} ms (reported only, D7141-149)`);

  // 1 MiB valid UTF-8 with normal text and collapsed REQ-UI-026 runs.
  const largePrefix = 'm'.repeat(1024 * 1024 - 256);
  const largeStr = largePrefix + '\u200b'.repeat(64) + '\u202e'.repeat(16) + 'n'.repeat(16);
  const largeBytes = UTF8.encode(largeStr);
  const zwspStart = largePrefix.length;
  const zwspEnd = zwspStart + 64 * 3;
  const bidiEnd = zwspEnd + 16 * 3;
  const expectedLarge = largePrefix + `[U+200B x64 bytes ${zwspStart}..${zwspEnd}][U+202E x16 bytes ${zwspEnd}..${bidiEnd}]` + 'n'.repeat(16);
  const l = countJoins(() => core.renderBytesWithMarkers(largeBytes));
  assert.ok(l.joins <= 1, `renderBytesWithMarkers 1 MiB made ${l.joins} output joins (expected at most 1, linear time)`);
  assert.equal(l.result.validUtf8, true);
  assert.equal(l.result.markedRuns, 2);
  assert.equal(l.result.text, expectedLarge);
  t.diagnostic(`renderBytesWithMarkers 1 MiB: ${l.ms.toFixed(1)} ms (reported only, D7141-149)`);
});

test('REQ-SEC-254, REQ-UI-026, REQ-UI-027, REQ-UI-051: renderStringWithMarkers joins its output at most once on large text with collapsed marked runs', (t) => {
  // 24 KiB probe first: the quadratic buffer fails here by assertion before the larger inputs run.
  const probe = buildStringFixture(24 * 1024 - 64, 32, 32);
  const p = countJoins(() => core.renderStringWithMarkers(probe.text));
  assert.ok(p.joins <= 1, `renderStringWithMarkers 24 KiB made ${p.joins} output joins (expected at most 1, linear time)`);
  assert.equal(p.result, probe.expected);
  t.diagnostic(`renderStringWithMarkers 24 KiB: ${p.ms.toFixed(1)} ms (reported only; performance is judged on the reference machine, D7141-149)`);

  // 256 KiB with a collapsed marked run and an unpaired surrogate (REQ-UI-027).
  const medPrefixLen = 256 * 1024 - 128;
  const medInput = 'p'.repeat(medPrefixLen) + '\u200b'.repeat(64) + '\ud800' + 'q'.repeat(63);
  const medExpected = 'p'.repeat(medPrefixLen) + `[U+200B x64 bytes ${medPrefixLen}..${medPrefixLen + 64 * 3}][U+D800]` + 'q'.repeat(63);
  const m = countJoins(() => core.renderStringWithMarkers(medInput));
  assert.ok(m.joins <= 1, `renderStringWithMarkers 256 KiB made ${m.joins} output joins (expected at most 1, linear time)`);
  assert.equal(m.result, medExpected);
  t.diagnostic(`renderStringWithMarkers 256 KiB: ${m.ms.toFixed(1)} ms (reported only, D7141-149)`);

  // 1 MiB string with a collapsed marked run and a single NUL control code point.
  const large = buildStringFixture(1024 * 1024 - 128, 64, 63);
  const l = countJoins(() => core.renderStringWithMarkers(large.text));
  assert.ok(l.joins <= 1, `renderStringWithMarkers 1 MiB made ${l.joins} output joins (expected at most 1, linear time)`);
  assert.equal(l.result, large.expected);
  t.diagnostic(`renderStringWithMarkers 1 MiB: ${l.ms.toFixed(1)} ms (reported only, D7141-149)`);
});
