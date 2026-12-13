// Unit tests for Wave 5F-3 desktop provenance band and commit-locked scroll synchronization (F-UI-003, REQ-UI-088, REQ-PRV-027).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EXPORT_ATTESTATION_STATEMENT } from '@viewsesh/core/render';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as pb from '../src/renderer/provenance-band.ts';
import * as rv from '../src/renderer/render-value.ts';

const render = (node: ReturnType<typeof createElement>): string => renderToStaticMarkup(node);
const hasAll = (s: string, xs: readonly string[]): boolean => xs.every((x) => s.includes(x));
const mkRow = (
  loc: string,
  fn = 'part-1.jsonl',
  fh = 'a'.repeat(64),
  sp = '/synthetic/dir/part-1.jsonl',
  tid = 'claude-code:0b5e7c1a-synthetic:main',
  b0?: number,
  b1?: number,
): pb.VisibleRowSlice => {
  const a = { locator: loc, sourceFileName: fn, sourceFileHash: fh, sourcePath: sp, transcriptId: tid };
  return { ...a, fullyVisible: b0 === undefined, visibleByteStart: b0, visibleByteEnd: b1 };
};
const makeFrameState = (overrides: Partial<pb.BandFrameState> = {}): pb.BandFrameState => {
  const ids = { commitId: 3, bandCommitId: 3, harness: 'claude-code', nativeSessionId: '0b5e7c1a-synthetic', sessionContentRoot: 'c'.repeat(64) };
  const rows = [mkRow('line 10, offset 512'), mkRow('line 20, offset 2048')];
  const meta = { appVersion: '0.1.0', buildHash: 'b'.repeat(64), renderTimeUtc: '2026-12-13T11:00:00Z', visibleRows: rows };
  return { ...ids, ...meta, ...overrides };
};

test('REQ-UI-003 REQ-UI-088 REQ-UI-038 REQ-PRV-027 default band renders required fields, 128-bit+ file hash, full content root, local-clock label, and verbatim REQ-PRV-027 wording', () => {
  assert.deepEqual([pb.DEFAULT_BAND_CONFIG.on, pb.DEFAULT_BAND_CONFIG.fields.includes('source-path')], [true, false]);
  const html = render(createElement(pb.ProvenanceBand, { config: { fields: [...pb.DEFAULT_BAND_FIELDS, 'scope-statement'] }, state: makeFrameState() }));
  assert.ok(hasAll(html, ['claude-code', '0b5e7c1a-synthetic', 'part-1.jsonl', 'a'.repeat(32), 'c'.repeat(64), 'line 10, offset 512']));
  assert.ok(hasAll(html, ['line 20, offset 2048', '0.1.0', 'b'.repeat(64), '2026-12-13T11:00:00Z', 'local clock, unverified', EXPORT_ATTESTATION_STATEMENT]));
  rv.assertClaimsDiscipline(html);
  assert.equal(render(createElement(pb.ProvenanceBand, { config: { on: false }, state: makeFrameState() })), '');
});

test('REQ-UI-034 REQ-UI-050 REQ-UI-106 REQ-UI-107 REQ-UI-120 scroll sync controller keeps native scrollTop/scrollLeft 0, snaps device pixels, handles all inputs, and shows updating when out of sync', () => {
  const ctrl = pb.createScrollSyncController({ totalHeight: 10_000, viewportHeight: 800, devicePixelRatio: 2, rowHeight: 40 });
  assert.deepEqual(ctrl.getState(), { commitId: 0, scrollOffsetPx: 0, containerScrollTop: 0, containerScrollLeft: 0 });
  const a = [ctrl.handleWheel(120.3), ctrl.handleTrackpad(39.7), ctrl.handleKey('PageDown'), ctrl.handleKey('End')];
  const b = [ctrl.handleKey('Home'), ctrl.handleFocusOffset(400), ctrl.handleScrollbarDrag(1234.26)];
  const seq = [...a, ...b];
  const last = seq[6]!;
  const got = [seq[0]!.commitId, ...seq.map((s) => s.scrollOffsetPx), last.containerScrollTop, last.containerScrollLeft];
  assert.deepEqual(got, [1, 120.5, 160, 960, 9200, 0, 400, 1234.5, 0, 0]);
  const syncedHtml = render(createElement(pb.ProvenanceBand, { state: makeFrameState({ commitId: 7, bandCommitId: 7 }) }));
  const staleHtml = render(createElement(pb.ProvenanceBand, { state: makeFrameState({ commitId: 8, bandCommitId: 7 }) }));
  assert.ok(hasAll(syncedHtml, ['data-band-sync="synced"', 'line 10, offset 512']));
  assert.ok(hasAll(staleHtml, ['data-band-sync="updating"', 'updating']) && !staleHtml.includes('line 10, offset 512'));
});

test('REQ-UI-035 REQ-UI-044 band reports multi-file/multi-transcript spans with counts and partial byte ranges for 1 or 2 partially visible records', () => {
  const rows = [
    mkRow('line 1, offset 0', 'a.jsonl', '1'.repeat(64), '/a.jsonl', 't:main'),
    mkRow('line 2, offset 50', 'b.jsonl', '2'.repeat(64), '/b.jsonl', 't:sub-1'),
  ];
  const multiHtml = render(createElement(pb.ProvenanceBand, { state: makeFrameState({ visibleRows: rows }) }));
  assert.ok(hasAll(multiHtml, ['a.jsonl', 'b.jsonl', '2 files', 't:main', 't:sub-1', '2 transcripts']));
  const r1 = mkRow('line 5, offset 100', 'a.jsonl', '1'.repeat(64), '/a.jsonl', 't:main', 256, 1024);
  const singlePartial = pb.formatBandLocatorRange(makeFrameState({ visibleRows: [r1] }));
  const r2a = mkRow('line 5, offset 100', 'a.jsonl', '1'.repeat(64), '/a.jsonl', 't:main', 900, 1024);
  const r2b = mkRow('line 6, offset 1124', 'a.jsonl', '1'.repeat(64), '/a.jsonl', 't:main', 0, 300);
  const twoPartial = pb.formatBandLocatorRange(makeFrameState({ visibleRows: [r2a, r2b] }));
  assert.ok(hasAll(singlePartial, ['line 5, offset 100', '256..1024', 'partial']));
  assert.ok(hasAll(twoPartial, ['line 5, offset 100', '900..1024', 'line 6, offset 1124', '0..300', 'partial']));
});

test('REQ-UI-004 REQ-UI-047 REQ-UI-048 REQ-UI-049 REQ-UI-036 band supports custom field order, edges, density, opt-in source path, and hidden default-field marker', () => {
  assert.equal(render(createElement(pb.ProvenanceBand, { state: makeFrameState() })).includes('/synthetic/dir/part-1.jsonl'), false);
  const cfg = { edge: 'bottom' as const, density: 'compact' as const, fields: ['build-hash', 'harness', 'source-path'] };
  const customHtml = render(createElement(pb.ProvenanceBand, { config: cfg, state: makeFrameState() }));
  assert.ok(hasAll(customHtml, ['data-band-edge="bottom"', 'data-band-density="compact"', '/synthetic/dir/part-1.jsonl']));
  assert.ok(hasAll(customHtml, ['Hidden fields:', 'content-root', 'render-time']));
  assert.ok(customHtml.indexOf('b'.repeat(64)) < customHtml.indexOf('claude-code'));
});

test('REQ-UI-037 REQ-UI-108 built-in band providers render strictly as text and runtime provider registration throws', () => {
  assert.ok(pb.BUILTIN_BAND_PROVIDERS.size >= 11);
  const bad = { id: 'custom-evil', label: 'Evil', requiredInDefaultSet: false, defaultVisible: false, render: () => rv.computedValue('x', 'y') };
  assert.throws(() => pb.registerRuntimeBandProvider(bad), /REQ-UI-108/);
  const html = render(createElement(pb.ProvenanceBand, { state: makeFrameState({ nativeSessionId: '<img src=x onerror=alert(1)>' }) }));
  assert.ok(!html.includes('<img') && html.includes('&lt;img src=x onerror=alert(1)&gt;'));
});
