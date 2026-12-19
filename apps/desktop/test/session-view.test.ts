// Unit tests for Wave 5F-3 desktop renderer core: RenderValue, hostile-text AST/builder, and SessionView (F-UI-002, REQ-SEC-011, REQ-PTH-015).
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { CONTENT_RENDERER_TRANSFORMATIONS, HTML_ALLOWLIST_TAGS, TEXT_RENDERER_TRANSFORMATIONS } from '@viewsesh/core/render';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ast from '../src/renderer/content-ast.ts';
import * as cr from '../src/renderer/content-renderer.ts';
import * as pb from '../src/renderer/provenance-band.ts';
import * as rv from '../src/renderer/render-value.ts';
import * as sv from '../src/renderer/session-view.ts';

const ENC = new TextEncoder();
const RENDERER_DIR = path.resolve(import.meta.dirname, '..', 'src', 'renderer');
const METHODOLOGY_PATH = path.resolve(import.meta.dirname, '..', '..', '..', 'docs', 'methodology.md');
const sha256 = (b: Uint8Array): string => crypto.createHash('sha256').update(b).digest('hex');
const render = (node: ReturnType<typeof createElement>): string => renderToStaticMarkup(node);
const renderCr = (bytes: Uint8Array, extra: Omit<cr.ContentRendererProps, 'bytes'> = {}): string =>
  render(createElement(cr.ContentRenderer, { bytes, ...extra }));
const hasAll = (s: string, xs: readonly string[]): boolean => xs.every((x) => s.includes(x));
const mkTs = (r: string | null, u: string | null, p: sv.TimestampPrecision | null, s: string | null = 'recorded'): sv.RecordTimestamp => {
  return { tsRaw: r, tsUtc: u, precision: p, timeSource: s, zoneSource: s ? 'written' : null };
};
const mkVer = (key: string, rc: number, utc: string, ext: readonly string[] = [], rel = 'none', live = false): sv.TranscriptVersion => {
  const c = live ? 2 : 1;
  return {
    key,
    recordCount: rc,
    firstAcquisitionUtc: utc,
    extendsKeys: ext,
    relationsSummary: rel,
    occurrenceCount: c,
    custodianCount: c,
    copiedWhileLive: live,
  };
};
const mkTr = (id: string, parentLinks: readonly sv.TranscriptParentLink[] = [], seqs: readonly number[] = [1]): sv.SessionTranscript => {
  return { identity: id, parentLinks, shownRecordSeqs: new Set(seqs) };
};

/** Deterministic HTML tag & attribute scanner without HTML-stripping regexes (CodeQL-safe). */
function extractMarkupTags(markup: string): Array<{ tag: string; attrs: string[] }> {
  const tags: Array<{ tag: string; attrs: string[] }> = [];
  for (let i = 0; i < markup.length; ) {
    const lt = markup.indexOf('<', i);
    const gt = lt === -1 ? -1 : markup.indexOf('>', lt + 1);
    if (gt === -1) break;
    const inside = markup.slice(lt + 1, gt).trim();
    if (inside.length > 0 && !inside.startsWith('/') && !inside.startsWith('!')) {
      const sp = inside.search(/[\s/]/);
      const rest = sp === -1 ? '' : inside.slice(sp + 1);
      const attrs = [...rest.matchAll(/([a-zA-Z_:][a-zA-Z0-9_.:-]*)\s*=/g)].map((m) => (m[1] ?? '').toLowerCase()).filter(Boolean);
      tags.push({ tag: (sp === -1 ? inside : inside.slice(0, sp)).toLowerCase(), attrs });
    }
    i = gt + 1;
  }
  return tags;
}

const BASE_REC_A = { rowHash: 'r'.repeat(64), manifestIndex: 0, seq: 1, transcriptIdentity: 'claude-code:sess-1:main', sourceFileHash: 'a'.repeat(64) };
const BASE_REC_B = { sourceFileName: 'session.jsonl', sourcePath: '/synthetic/session.jsonl', locatorKind: 'line' as const, locator: 'line 1, offset 0' };
const BASE_REC_C = { byteOffset: 0, kind: 'message', renderKind: 'message' as const, role: 'user', model: 'claude-synthetic-1', naturalKey: 'msg-1' };
const BASE_REC_D = { harnessVersion: '1.0.0', adapter: 'claude-code', adapterVersion: '1.0.0', runId: 'acq-1', occurrences: ['/synthetic/session.jsonl'] };
function makeRecord(overrides: Partial<sv.SessionRecord> = {}): sv.SessionRecord {
  const bytes = overrides.bytes ?? ENC.encode('Hello **world**');
  const timestamp = mkTs('2026-12-01T10:00:00.123Z', '2026-12-01T10:00:00.123Z', 'ms');
  return { ...BASE_REC_A, ...BASE_REC_B, ...BASE_REC_C, ...BASE_REC_D, recordHash: overrides.recordHash ?? sha256(bytes), bytes, timestamp, ...overrides };
}

test('REQ-UI-008 REQ-UI-028 REQ-UI-102 REQ-UI-103 RenderValue branding, derived() labels, transformation registry parity, and methodology matching', () => {
  const [field, comp, der] = [rv.fieldValue('model', 'claude-4', 'writer-asserted'), rv.computedValue('hash', 'a'.repeat(12)), rv.derived('id', 'child-1')];
  assert.deepEqual(
    [rv.isRenderValue(field), rv.isRenderValue(comp), rv.isRenderValue(der), rv.isRenderValue({ kind: 'field', value: 'spoof' })],
    [true, true, true, false],
  );
  assert.throws(() => rv.derived('undocumented-method-xyz', 'val'), /methodology|method/i);
  assert.ok(hasAll(render(createElement(rv.RenderValueNode, { value: der })), ['child-1', 'derived', 'id']));
  assert.deepEqual(rv.RENDERER_TRANSFORMATION_REGISTRY.text, [...TEXT_RENDERER_TRANSFORMATIONS]);
  assert.deepEqual(rv.RENDERER_TRANSFORMATION_REGISTRY.content, [...CONTENT_RENDERER_TRANSFORMATIONS]);
  const literalBracket = rv.decodeRecordBytes(new Uint8Array([0xff, ...ENC.encode('[U+0000]')]));
  assert.deepEqual(literalBracket.appliedTransformations, ['invalid-byte-marker']);
  const methodology = fs.readFileSync(METHODOLOGY_PATH, 'utf8');
  for (const id of rv.RENDERER_TRANSFORMATION_REGISTRY.all) assert.ok(methodology.includes(`**${id}**`), `methodology missing transformation ${id}`);
  for (const mid of rv.DOCUMENTED_METHOD_IDS) assert.ok(methodology.includes(`\`${mid}\``), `methodology missing method ID ${mid}`);
});

test('REQ-UI-024 REQ-UI-026 REQ-UI-027 REQ-UI-051 decodeRecordBytes renders from stored bytes with collapsed markers, JSON unescape, opaque markers, and zero U+FFFD', () => {
  const decInvalid = rv.decodeRecordBytes(new Uint8Array([0x41, 0xff, 0xff, 0xff, 0x42]));
  assert.deepEqual([decInvalid.validUtf8, decInvalid.text.includes('\uFFFD')], [false, false]);
  assert.ok(decInvalid.text.includes('[0xFF x3 bytes 1..4]') && decInvalid.appliedTransformations.includes('invalid-byte-marker'));
  const decBidi = rv.decodeRecordBytes(ENC.encode('hi\u202E\u202E\u200B\u0007\u2028\u2066\uFEFF\u3164\u00A0ok'));
  assert.equal(decBidi.validUtf8, true);
  assert.ok(hasAll(decBidi.text, ['[U+202E x2', '[U+200B]', '[U+0007]', '[U+00A0]']));
  const decJson = rv.decodeRecordBytes(ENC.encode('"bad\\u202E\\u202E\\uD800ok"'), { jsonUnescape: true });
  assert.equal(decJson.text.includes('\uFFFD'), false);
  assert.ok(hasAll(decJson.text, ['[U+202E x2 bytes 3..9]', '[U+D800]']));
  assert.ok(decJson.appliedTransformations.includes('json-unescape') && decJson.appliedTransformations.includes('invalid-byte-marker'));
  for (const tr of [...decInvalid.appliedTransformations, ...decBidi.appliedTransformations, ...decJson.appliedTransformations])
    assert.ok(rv.RENDERER_TRANSFORMATION_REGISTRY.text.includes(tr));
  const opaque1 = renderCr(ENC.encode('\u202E(https://evil.example) !\u200B(x) [a\u202Eb](https://x)'));
  const opaque2 = renderCr(new Uint8Array([0xff, 0x28, 0x66, 0x6f, 0x6f, 0x29]));
  assert.ok(hasAll(opaque1, ['[U+202E](', '![U+200B](x)', 'a[U+202E]b']) && opaque2.includes('[0xFF](foo)'));
});

test('REQ-UI-007 REQ-UI-057 REQ-UI-091 REQ-UI-092 REQ-UI-093 REQ-UI-094 REQ-SEC-011 allow-listed builder renders hostile HTML/links/images/entities/over-deep safely with zero sinks', () => {
  const hostile =
    '# Heading &amp; &#x202E;\n<script>alert("xss")</script>\n<img src="https://evil.example/p.png" onerror="alert(1)">\nInline <svg onload="x"> and [click](javascript:alert(1)) and ![logo](https://evil.example/a.png) and https://bare.example/path\n\n<div>\n  <iframe src="https://evil.example"></iframe>\n</div>';
  const markup = renderCr(ENC.encode(hostile), { kind: 'message', mode: 'formatted' });
  const tags = extractMarkupTags(markup);
  assert.ok(tags.length > 0, 'must render allow-listed elements');
  for (const { tag, attrs } of tags) {
    assert.ok(HTML_ALLOWLIST_TAGS.has(tag) && cr.RENDERER_ALLOWLIST_TAGS.has(tag), `disallowed tag <${tag}>`);
    assert.equal(['script', 'img', 'a', 'iframe', 'svg', 'style', 'webview'].includes(tag), false, `hostile tag <${tag}>`);
    for (const a of attrs) assert.ok(cr.RENDERER_ALLOWED_ATTRS.has(a), `disallowed attr ${a} on <${tag}>`);
  }
  assert.ok(hasAll(markup, ['&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;', '&amp;amp;', '&amp;#x202E;', 'javascript:alert(1)']));
  assert.ok(hasAll(markup, ['image:', 'https://evil.example/a.png', '<pre', '&lt;iframe']));
  for (const deep of [`${'> '.repeat(35)}deep`, `${'>\t'.repeat(35)}deep`, `${'\t> '.repeat(35)}deep`]) {
    const deepAst = ast.parseContentAst(deep, { kind: 'message' });
    assert.deepEqual([deepAst.maxDepthExceeded, deepAst.blocks.length, deepAst.blocks[0]?.kind], [true, 1, 'code-block']);
    assert.ok(hasAll(renderCr(ENC.encode(deep), { kind: 'message', mode: 'formatted' }), ['32', '<pre']));
  }
  const sinks = 'dangerouslySetInnerHTML innerHTML outerHTML insertAdjacentHTML document.write srcdoc DOMParser createContextualFragment <webview'.split(' ');
  for (const name of fs.readdirSync(RENDERER_DIR).filter((f) => f.endsWith('.ts') && f !== 'bundled-docs.ts')) {
    const src = fs.readFileSync(path.join(RENDERER_DIR, name), 'utf8');
    for (const sink of sinks) assert.equal(src.includes(sink), false, `${name} must not contain ${sink}`);
  }
});

test('REQ-UI-058 REQ-UI-095 REQ-UI-096 REQ-UI-097 REQ-UI-119 REQ-UI-006 code blocks keep whitespace/tabs, honour catalog tab width, parse indented Markdown code, never wrap, show cut-edge and partial markers', () => {
  const code = `a\tb\n\tindented  spaces\n${'x'.repeat(120)}`;
  const [m8, m4, m200k] = [ast.computeCodeBlockColumns(code), ast.computeCodeBlockColumns(code, 4), ast.computeCodeBlockColumns('\n'.repeat(200_000))];
  const wCols = ast.computeCodeBlockColumns('中a', 8).maxColumns;
  assert.deepEqual(
    [m8.lineCount, m8.lineColumns[0], m4.lineColumns[0], m8.maxColumns, ast.isWideCodePoint(0x4e2d), wCols, m200k.lineCount],
    [3, 9, 5, 120, true, 3, 200_001],
  );
  const opts = { kind: 'other' as const, mode: 'formatted' as const, tabWidth: 4, viewportColumns: 80, codeScrollCol: 10, hiddenBytes: 4096, hiddenLines: 12 };
  const markup = renderCr(ENC.encode(code), opts);
  const exp = ['white-space:pre', 'overflow-x:auto', 'tab-size:4', 'a\tb', 'data-cut-left="10"', 'data-cut-right="30"', '[not shown: 4096 bytes, 12 lines]'];
  assert.ok(hasAll(markup, exp));
  const indentedMd = renderCr(ENC.encode('    a  b\n    # not-heading\n\t<raw>'), { kind: 'message', mode: 'formatted' });
  assert.ok(indentedMd.includes('<pre') && indentedMd.includes('a  b\n# not-heading\n&lt;raw&gt;') && !indentedMd.includes('<h1'));
});

test('REQ-UI-059 REQ-UI-099 REQ-UI-060 REQ-UI-100 command output applies allow-listed SGR token styles, marks off-list/OSC/CSI/C1/truncated escapes, and raw toggle strips Markdown and SGR', () => {
  const cmdOut = '\u001b[1;32mok\u001b[0m \u001b[38;5;196mbad\u001b[8mhide \u001b]8;;https://evil.example\u0007lnk \u009b31mc1 \u001b[3';
  const parsed = ast.parseCommandOutputSgr(cmdOut);
  assert.deepEqual([parsed.appliedSgr, parsed.hasMarkers], [true, true]);
  assert.ok(
    hasAll(renderCr(ENC.encode(cmdOut), { kind: 'command-output', mode: 'formatted' }), ['vs-sgr-bold', 'vs-sgr-fg-32', '[U+001B]', '[U+009B]', '[U+0007]']),
  );
  const jsonCmd = renderCr(ENC.encode('"\\u001b[32mok\\u001b[0m"'), { kind: 'command-output', mode: 'formatted', jsonUnescape: true });
  assert.ok(jsonCmd.includes('vs-sgr-fg-32') && !jsonCmd.includes('[U+001B]'));
  const badUtf8Cmd = renderCr(new Uint8Array([0x1b, 0x5b, 0x33, 0x32, 0x6d, 0xff]), { kind: 'command-output', mode: 'formatted' });
  assert.ok(badUtf8Cmd.includes('[0xFF]') && !badUtf8Cmd.includes('\uFFFD'));
  const nonCmdHtml = renderCr(ENC.encode('\u001b[32mhi\u001b[0m'), { kind: 'message', mode: 'formatted' });
  assert.ok(!nonCmdHtml.includes('vs-sgr-fg-32') && nonCmdHtml.includes('[U+001B]'));
  const rawHtml = renderCr(ENC.encode('# Title **bold** \u001b[32mgreen'), { kind: 'command-output', mode: 'raw' });
  assert.ok(!rawHtml.includes('<h1') && !rawHtml.includes('<strong') && !rawHtml.includes('vs-sgr-fg-32') && hasAll(rawHtml, ['<pre', '[U+001B]']));
});

test('REQ-UI-061 REQ-UI-101 tool call preserves JSON key order, duplicates, raw numbers/escapes, non-BMP emoji, control escapes, command block, and unnamed fallback', () => {
  const rawArgs = '{"z":1.00,"a":"hi😀\\uD83D\\uDE00\\b\\f\\r\\u202E","z":2e5}';
  const indented = ast.formatPreservingJson(rawArgs);
  assert.deepEqual([indented.valid, indented.appliedIndent, ast.formatPreservingJson('}}').valid], [true, true, false]);
  assert.ok(indented.formatted.indexOf('"z": 1.00') < indented.formatted.indexOf('"a":'));
  assert.ok(hasAll(indented.formatted, ['"z": 2e5', '😀', '\\uD83D\\uDE00', '[U+0008]', '[U+000C]', '[U+000D]', '[U+202E]']));
  assert.equal(indented.formatted.includes('[U+D83D]'), false);
  const tc = { toolName: 'run_shell', argumentsJson: rawArgs, commandLine: 'ls -la | grep foo', resultText: 'exit 0' };
  assert.ok(hasAll(renderCr(ENC.encode(rawArgs), { kind: 'tool-call', toolCall: tc }), ['run_shell', 'ls -la | grep foo', 'exit 0', '1.00']));
  assert.ok(hasAll(renderCr(ENC.encode(rawArgs), { kind: 'tool-call' }), ['<pre', '&quot;z&quot;: 1.00', '&quot;z&quot;: 2e5']));
});

test('REQ-UI-002 REQ-UI-075 REQ-UI-076 REQ-UI-077 transcript ordering follows RFC-0009, anchors collapsible subagent subtrees at spawnSeq, and renders every record in source order', () => {
  const lnk = (parentIdentity: string, spawnSeq: number, method: sv.LinkMethod): sv.TranscriptParentLink => ({ parentIdentity, spawnSeq, method });
  const transcripts = [
    mkTr('t:root-b', [], [1, 2]),
    mkTr('t:root-a', [], [1, 2]),
    mkTr('t:child-late', [lnk('t:root-a', 2, 'id')]),
    mkTr('t:child-early', [lnk('t:root-a', 1, 'sidecar-id')]),
    mkTr('t:multi-parent', [lnk('t:root-a', 99, 'id'), lnk('t:root-b', 1, 'path-id')]),
    mkTr('t:cyc-a', [lnk('t:cyc-b', 1, 'position')]),
    mkTr('t:cyc-b', [lnk('t:cyc-a', 1, 'position')]),
  ];
  const ids = sv.orderSessionTranscripts(transcripts).map((x) => x.transcript.identity);
  assert.deepEqual(ids, ['t:root-a', 't:child-early', 't:child-late', 't:root-b', 't:multi-parent', 't:cyc-a', 't:cyc-b']);
  const ts1 = mkTs('2026-12-01T12:00:00Z', '2026-12-01T12:00:00Z', 's');
  const r1 = makeRecord({ rowHash: '1'.repeat(64), seq: 1, transcriptIdentity: 't:root-a', bytes: ENC.encode('first-later-ts'), timestamp: ts1 });
  const r2Opts = { kind: 'unparsed', renderKind: 'unparsed' as const, bytes: ENC.encode('{broken'), timestamp: mkTs(null, null, null, null) };
  const r2 = makeRecord({ rowHash: '2'.repeat(64), seq: 2, transcriptIdentity: 't:root-a', ...r2Opts });
  const rChild = makeRecord({ rowHash: '3'.repeat(64), seq: 1, transcriptIdentity: 't:child-early', bytes: ENC.encode('subagent-body') });
  const baseProps = { transcripts: [transcripts[1]!, transcripts[3]!], records: [r1, r2, rChild], versions: [mkVer('v1', 2, '2026-12-01T12:00:00Z')] };
  const expanded = render(createElement(sv.SessionView, baseProps));
  assert.ok(expanded.indexOf('first-later-ts') < expanded.indexOf('subagent-body') && expanded.indexOf('subagent-body') < expanded.indexOf('{broken'));
  assert.ok(hasAll(expanded, ['data-subtree-id="t:child-early"', 'aria-expanded="true"', 'derived', 'sidecar-id']));
  const collapsed = render(createElement(sv.SessionView, { ...baseProps, state: sv.createSessionViewState().toggleSubtree('t:child-early') }));
  assert.ok(hasAll(collapsed, ['data-subtree-id="t:child-early"', 'aria-expanded="false"']) && !collapsed.includes('subagent-body'));
});

test('REQ-UI-019 REQ-UI-040 REQ-UI-078 REQ-UI-079 REQ-UI-041 REQ-UI-080 REQ-UI-081 REQ-UI-053 gutter fields, recomputed SHA-256 mismatch + band flag, open observation detail, and class legend', () => {
  const [bytes, badHash] = [ENC.encode('tampered-payload'), '0'.repeat(64)];
  const expectedSha = sha256(bytes);
  assert.equal(sv.computeSha256Hex(bytes), expectedSha);
  const obs = [{ id: 'obs-1', kind: 'same-id', detail: 'Two stored records share natural key msg-1 with differing bytes.' }];
  const recFlags = { fileDamaged: true, copiedWhileLive: true, uninterpretedPaths: ['$.extra.field'], observations: obs };
  const rec = makeRecord({ bytes, recordHash: badHash, kind: 'unparsed', renderKind: 'unparsed', model: 'encrypted', ...recFlags });
  const markers = sv.buildRowObservationMarkers(rec);
  assert.ok(markers.length >= 5);
  for (const m of markers) rv.assertClaimsDiscipline(m.text);
  const mismatches: Array<{ rowHash: string; storedHash: string; recomputedHash: string }> = [];
  const viewBase = { transcripts: [mkTr(rec.transcriptIdentity)], records: [rec], versions: [mkVer('v1', 1, '2026-12-01T10:00:00Z')] };
  const html = render(
    createElement(sv.SessionView, { ...viewBase, state: sv.createSessionViewState().openObservation('obs-1'), onHashMismatch: (m) => void mismatches.push(m) }),
  );
  assert.deepEqual(mismatches, [{ rowHash: rec.rowHash, storedHash: badHash, recomputedHash: expectedSha }]);
  assert.ok(hasAll(html, ['a'.repeat(12), 'line 1, offset 0', 'encrypted', badHash.slice(0, 12), expectedSha.slice(0, 12)]));
  assert.ok(
    hasAll(html, ['mismatch', 'data-observation-id="obs-1"', 'data-open-observation="obs-1"', obs[0]!.detail, 'writer-asserted', rv.CLASS_MARK_LEGEND]),
  );
  const bA = { commitId: 1, bandCommitId: 1, harness: 'claude-code', nativeSessionId: 's1', sessionContentRoot: 'c'.repeat(64) };
  const bB = { appVersion: '0.1.0', buildHash: 'b'.repeat(64), renderTimeUtc: '2026-12-13T11:00:00Z', visibleRows: [], hashMismatch: mismatches[0] };
  assert.ok(hasAll(render(createElement(pb.ProvenanceBand, { state: { ...bA, ...bB } })), ['data-hash-mismatch="true"', 'vs-band-mismatch-flag', expectedSha]));
});

test('REQ-UI-020 REQ-UI-043 REQ-UI-082 REQ-UI-083 REQ-UI-084 REQ-UI-021 REQ-UI-113 timestamps preserve precision/sources, default UTC displayZone, mark same-file inversions, never untimed', () => {
  const fUtc = sv.formatRecordTimestamp(mkTs('2026-12-01T00:00:00Z', '2026-12-01T00:00:00Z', 's'));
  assert.equal(fUtc.display?.value, '2026-12-01 00:00:00 UTC');
  const f1 = sv.formatRecordTimestamp(mkTs('2026-12-01T10:00:00Z', '2026-12-01T10:00:00Z', 's'), 'America/New_York');
  assert.ok(hasAll(f1.written.value, ['2026-12-01T10:00:00Z', 'recorded', 'written']));
  assert.ok(hasAll(f1.display?.value ?? '', ['05:00:00', 'America/New_York']) && !f1.display?.value.includes('.000'));
  const fNone = sv.formatRecordTimestamp(mkTs(null, null, null, null));
  assert.deepEqual([fNone.written.value, fNone.display], ['none', null]);
  const derivedTs = { ...mkTs('2026-12-01T10:00Z', '2026-12-01T10:00:00Z', 'min', 'derived'), derivedMethod: 'min-max-parsed-ts' };
  assert.equal(sv.formatRecordTimestamp(derivedTs).display?.kind, 'derived');
  const inv = sv.detectTimestampInversions([
    makeRecord({ rowHash: 'a', sourceFileHash: 'f1', timestamp: mkTs('t1', '2026-12-01T10:05:30.500Z', 'ms') }),
    makeRecord({ rowHash: 'b', sourceFileHash: 'f1', timestamp: mkTs('t2', '2026-12-01T10:05:00Z', 'min') }),
    makeRecord({ rowHash: 'c', sourceFileHash: 'f1', timestamp: mkTs('t3', '2026-12-01T10:04:59Z', 's') }),
    makeRecord({ rowHash: 'd', sourceFileHash: 'f1', timestamp: mkTs(null, null, null, null) }),
    makeRecord({ rowHash: 'e', sourceFileHash: 'f2', timestamp: mkTs('t4', '2026-12-01T09:00:00Z', 's') }),
  ]);
  assert.deepEqual([...inv], ['c']);
});

test('REQ-UI-022 REQ-UI-023 REQ-UI-025 REQ-UI-085 REQ-UI-052 REQ-UI-086 REQ-UI-087 provenance panel, raw 1 MiB sqlite-row window, version banner, and non-merging version filter', () => {
  const sq = { locatorKind: 'sqlite-row' as const, sqliteTable: 'cursorDiskKV', sqliteRowid: '42', sameHashRecordLocators: ['line 9, offset 120'] };
  const extFields = {
    versionKey: 'v2',
    bytes: ENC.encode('v2-only-body'),
    cataloguedFields: { 'message.stop_reason': 'end_turn' },
    laterAcquisitionLabel: 'acquisition #2 first record',
  };
  const rec = makeRecord({ ...sq, ...extFields });
  const recV1 = makeRecord({ rowHash: '9'.repeat(64), seq: 2, versionKey: 'v1', bytes: ENC.encode('v1-hidden-body') });
  const panel = sv.buildRecordProvenancePanel(rec);
  const panelFields = new Set(panel.map((e) => e.field));
  assert.ok(sv.RFC0002_RECORD_PROVENANCE_FIELDS.length >= 20);
  for (const def of sv.RFC0002_RECORD_PROVENANCE_FIELDS) assert.ok(panelFields.has(def.field), `provenance panel missing ${def.field}`);
  assert.ok(panel.some((e) => e.field === 'same_hash_records' && e.value.kind === 'derived'));
  assert.ok(panel.some((e) => e.field === 'message.stop_reason' && e.fieldClass === 'writer-asserted'));
  const big = new Uint8Array(sv.MAX_RAW_WINDOW_BYTES + 2048).fill(0x41);
  const win = sv.buildRawByteWindow(big, { offset: 0, length: big.length, ...sq, sourceFileHash: 'f'.repeat(64) });
  assert.deepEqual([sv.MAX_RAW_WINDOW_BYTES, win.length, win.table, win.rowid, win.fileHash], [1024 * 1024, 1024 * 1024, 'cursorDiskKV', '42', 'f'.repeat(64)]);
  assert.ok(win.canonicalLabel?.includes('canonical form') && win.hex.startsWith('41 41'));
  const vers = [mkVer('v1', 10, '2026-12-01T09:00:00Z', [], 'extended by 1'), mkVer('v2', 20, '2026-12-01T10:00:00Z', ['v1'], 'extends 1', true)];
  const ext = sv.selectDefaultVersion(vers);
  const div = sv.selectDefaultVersion([mkVer('vb', 30, '2026-12-01T11:00:00Z', [], 'divergent 1'), mkVer('va', 5, '2026-12-01T08:00:00Z', [], 'divergent 1')]);
  const fork = sv.selectDefaultVersion([
    mkVer('v1', 5, '2026-12-01T08:00:00Z', [], 'extended'),
    mkVer('v2a', 10, '2026-12-01T09:00:00Z', ['v1'], 'extends 1'),
    mkVer('v2b', 20, '2026-12-01T10:00:00Z', ['v1'], 'extends 1'),
  ]);
  assert.deepEqual([ext.selected?.key, ext.label, div.selected?.key, div.label, fork.selected?.key], ['v2', 'version 2 of 2', 'va', 'version 1 of 2', 'v2a']);
  const viewHtml = render(createElement(sv.SessionView, { transcripts: [mkTr(rec.transcriptIdentity, [], [1, 2])], records: [rec, recV1], versions: vers }));
  assert.ok(
    hasAll(viewHtml, ['version 2 of 2', 'extends 1', '2 occurrences, 2 custodians', 'copied while live', 'acquisition #2 first record', 'v2-only-body']),
  );
  assert.equal(viewHtml.includes('v1-hidden-body'), false);
});

test('REQ-UI-029 REQ-UI-104 REQ-PTH-015 claims-discipline wording, in-memory state toggles, and zero browser storage APIs', () => {
  const ctl = sv.createSessionViewState();
  const [s1, s2, s3] = [ctl.toggleSessionMode(), ctl.toggleRecordMode('row-1'), ctl.toggleSubtree('t:child-1')];
  assert.deepEqual([s1.sessionMode, s2.recordModes['row-1'], s3.collapsedTranscripts.has('t:child-1')], ['raw', 'formatted', true]);
  const rec = makeRecord({ rowHash: 'row-1', bytes: ENC.encode('Hello **world**') });
  const vp = { transcripts: [mkTr(rec.transcriptIdentity)], records: [rec], versions: [mkVer('v1', 1, '2026-12-01T10:00:00Z', [], 'none', true)], state: s2 };
  const html = render(createElement(sv.SessionView, vp));
  assert.ok(hasAll(html, ['vs-chrome-gutter', 'vs-content-column', 'data-row-form="formatted"', 'copied while live']));
  const okMsg = rv.formatIntegrityIndicator('match');
  assert.ok(hasAll(okMsg, ['bytes', 'ingest']));
  rv.assertClaimsDiscipline(okMsg);
  for (const banned of ['authentic', 'verified evidence', 'admissible', 'forensically sound'])
    assert.throws(() => rv.assertClaimsDiscipline(`Result is ${banned}.`), /REQ-UI-104|D7141-038/i);
  for (const name of fs.readdirSync(RENDERER_DIR).filter((f) => f.endsWith('.ts'))) {
    const src = fs.readFileSync(path.join(RENDERER_DIR, name), 'utf8');
    for (const api of ['localStorage', 'sessionStorage', 'indexedDB', 'document.cookie', 'window.caches'])
      assert.equal(src.includes(api), false, `${name} must not use ${api}`);
  }
});

test('REQ-UI-008 REQ-UI-023 REQ-UI-026 later-acquisition label renders as an observed RenderValue whose marked code points show as markers', () => {
  const ver = [mkVer('v1', 1, '2026-12-01T10:00:00Z')];
  const marked = makeRecord({ laterAcquisitionLabel: 'acquisition #3 \u202Erun-b\u200B first record' });
  const html = render(createElement(sv.SessionView, { transcripts: [mkTr(marked.transcriptIdentity)], records: [marked], versions: ver }));
  const rvOpen = '<span class="vs-later-acq"><span class="vs-render-value" data-rv-kind="field" data-field-class="observed">';
  assert.ok(html.includes(`${rvOpen}acquisition #3 [U+202E]run-b[U+200B] first record</span></span>`), html);
  assert.equal(html.includes('\u202E') || html.includes('\u200B'), false, 'no raw REQ-UI-026 code point reaches the markup');
  const plain = makeRecord({ laterAcquisitionLabel: 'acquisition #2 first record' });
  const plainHtml = render(createElement(sv.SessionView, { transcripts: [mkTr(plain.transcriptIdentity)], records: [plain], versions: ver }));
  assert.ok(plainHtml.includes(`${rvOpen}acquisition #2 first record</span></span>`), plainHtml);
});

test('REQ-UI-008 REQ-UI-041 REQ-UI-080 REQ-UI-026 open observation text renders as a computed RenderValue whose marked code points show as markers', () => {
  const ver = [mkVer('v1', 1, '2026-12-01T10:00:00Z')];
  const obs = [{ id: 'obs-7', kind: 'same-id', detail: 'Two stored records share natural key msg-\u20662 with differing bytes.' }];
  const rec = makeRecord({ uninterpretedPaths: ['$.extra.\u202Efield', '$.b'], observations: obs });
  const viewOf = (id: string): string =>
    render(
      createElement(sv.SessionView, {
        transcripts: [mkTr(rec.transcriptIdentity)],
        records: [rec],
        versions: ver,
        state: sv.createSessionViewState().openObservation(id),
      }),
    );
  const rvOpen = '<span class="vs-render-value" data-rv-kind="computed" data-field-class="computed">';
  const detailOpen = (id: string): string => `<div class="vs-observation-detail" role="region" data-open-observation="${id}">${rvOpen}`;
  const pathsId = `${rec.rowHash}:uninterpreted`;
  const pathsHtml = viewOf(pathsId);
  assert.ok(pathsHtml.includes(`${detailOpen(pathsId)}Observed uninterpreted paths: $.extra.[U+202E]field, $.b.</span></div>`), pathsHtml);
  assert.equal(pathsHtml.includes('\u202E'), false, 'no raw REQ-UI-026 code point reaches the markup');
  const obsHtml = viewOf('obs-7');
  assert.ok(obsHtml.includes(`${detailOpen('obs-7')}Two stored records share natural key msg-[U+2066]2 with differing bytes.</span></div>`), obsHtml);
  assert.equal(obsHtml.includes('\u2066'), false, 'no raw REQ-UI-026 code point reaches the markup');
  assert.ok(hasAll(obsHtml, ['data-observation-id="obs-7"', 'data-open-observation="obs-7"', 'observation: same-id', 'uninterpreted paths']));
});
