// Per-node source ranges of the content AST: every decoded character sits in a text node's range or a recorded syntax range, in source order, with markers kept opaque (RFC-0001 "Markers inside rendered content"; REQ-UI-006, 024, 026, 027, 028, 051, 102).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderStringWithMarkers } from '@viewsesh/core/render';
import * as ast from '../src/renderer/content-ast.ts';
import { decodeRecordBytes } from '../src/renderer/render-value.ts';

/** The source-map entry read through a local type, so this file type-checks against both the coarse and the per-node `SourceRange`. */
type R = { start: number; end: number; kind: string; node?: string; field?: string };
type FieldEntry = { key: string; field: string; value: string; nodeKind: string; target?: string };
type ParseOpts = NonNullable<Parameters<typeof ast.parseContentAst>[1]>;

const ENC = new TextEncoder();
/** `M` of the contract: the specified REQ-UI-026/027/051 marker transformation. */
const M = (s: string): string => renderStringWithMarkers(s);
const isMarked = (s: string): boolean => M(s) !== s;
const MARKER_TEXT_RE = /\[(?:U\+[0-9A-F]{4,6}|0x[0-9A-F]{2})(?: x\d+(?: bytes \d+\.\.\d+)?)?\]/g;
const sourceMapOf = (tree: ast.ContentAst): readonly R[] => tree.sourceMap as readonly R[];
/** A range's contract fields only, an unset `node` or `field` left out, for literal comparisons. */
const proj = (r: R): R => ({
  start: r.start,
  end: r.end,
  kind: r.kind,
  ...(r.node === undefined ? {} : { node: r.node }),
  ...(r.field === undefined ? {} : { field: r.field }),
});
const projMap = (tree: ast.ContentAst): R[] => sourceMapOf(tree).map(proj);
const show = (s: string): string => JSON.stringify(s.length > 400 ? `${s.slice(0, 400)}...` : s);

/** Enumerates every AST node key of the contract's A3 table, and every field of its A4 table, from the parsed blocks. */
function enumerateNodes(blocks: readonly ast.BlockNode[]): { keys: Set<string>; fields: FieldEntry[] } {
  const keys = new Set<string>();
  const fields: FieldEntry[] = [];
  const inlines = (nodes: readonly ast.InlineNode[], parent: string): void => {
    nodes.forEach((n, k) => {
      const key = `${parent}-i${k}`;
      keys.add(key);
      if (n.kind === 'text' || n.kind === 'code') fields.push({ key, field: 'text', value: n.text, nodeKind: n.kind });
      else if (n.kind === 'link-inert') {
        fields.push({ key, field: 'label', value: n.label, nodeKind: n.kind, target: n.target });
        fields.push({ key, field: 'target', value: n.target, nodeKind: n.kind });
      } else if (n.kind === 'em' || n.kind === 'strong' || n.kind === 'del') inlines(n.children, key);
    });
  };
  const block = (b: ast.BlockNode, key: string): void => {
    keys.add(key);
    if (b.kind === 'p' || b.kind === 'heading') inlines(b.children, key);
    else if (b.kind === 'blockquote') for (const [j, c] of b.children.entries()) block(c, `${key}-q${j}`);
    else if (b.kind === 'list')
      for (const [j, it] of b.items.entries()) {
        const k = `${key}-li${j}`;
        keys.add(k);
        fields.push({ key: k, field: 'marker', value: it.marker, nodeKind: 'list-item' });
        inlines(it.children, k);
      }
    else if (b.kind === 'table') {
      for (const [c, cell] of b.head.entries()) {
        keys.add(`${key}-h${c}`);
        inlines(cell, `${key}-h${c}`);
      }
      for (const [r, row] of b.rows.entries())
        for (const [c, cell] of row.entries()) {
          keys.add(`${key}-d${r}-${c}`);
          inlines(cell, `${key}-d${r}-${c}`);
        }
    } else if (b.kind === 'code-block') {
      if (b.info !== undefined) fields.push({ key, field: 'info', value: b.info, nodeKind: b.kind });
      fields.push({ key, field: 'text', value: b.text, nodeKind: b.kind });
    }
  };
  for (const [i, b] of blocks.entries()) block(b, `b${i}`);
  return { keys, fields };
}

/** Checks contract A2 (tiling), A3 (node keys), A4 (what each text range holds) and, unless `markers` is false, A5 (markers opaque). */
function checkSourceMap(label: string, text: string, tree: ast.ContentAst, opts: { markers?: boolean } = {}): void {
  const map = sourceMapOf(tree);
  const ctx = `${label}: input ${show(text)}`;
  // A2: non-empty ranges tile [0, text.length) in source order.
  if (text.length === 0) assert.deepEqual(map, [], `${ctx}: empty input gives an empty source map`);
  let pos = 0;
  for (const [i, r] of map.entries()) {
    assert.ok(r.start < r.end, `${ctx}: range ${i} ${JSON.stringify(r)} is empty or reversed`);
    assert.equal(r.start, pos, `${ctx}: range ${i} ${JSON.stringify(r)} leaves a gap or overlaps at ${pos}`);
    assert.ok(r.kind === 'text' || r.kind === 'syntax', `${ctx}: range ${i} has kind ${r.kind}`);
    pos = r.end;
  }
  assert.equal(pos, text.length, `${ctx}: ranges end at ${pos}, input length ${text.length}`);
  // A2.4 and A3: text ranges carry a resolvable node and a field; syntax ranges carry a node ('' or resolvable) and no field.
  const { keys, fields } = enumerateNodes(tree.blocks);
  const fieldByPair = new Map(fields.map((f) => [`${f.key}|${f.field}`, f]));
  for (const [i, r] of map.entries()) {
    const where = `${ctx}: range ${i} ${JSON.stringify(r)} slice ${show(text.slice(r.start, r.end))}`;
    assert.equal(typeof r.node, 'string', `${where}: every range names its node`);
    if (r.kind === 'text') {
      assert.equal(typeof r.field, 'string', `${where}: a text range names its field`);
      assert.ok(fieldByPair.has(`${r.node}|${r.field}`), `${where}: (node, field) names no text field of the AST`);
    } else {
      assert.equal(r.field, undefined, `${where}: a syntax range has no field`);
      if (r.node === '') assert.match(text.slice(r.start, r.end), /^[ \t\n]*$/, `${where}: node '' holds only blank-line whitespace`);
      else assert.ok(keys.has(r.node ?? ''), `${where}: node does not resolve to an AST node`);
    }
  }
  // A4: per (node, field), the marked slices concatenate to the field's string.
  for (const f of fields) {
    const group = map.filter((r) => r.kind === 'text' && r.node === f.key && r.field === f.field);
    const where = `${ctx}: ${f.nodeKind} ${f.key} field ${f.field} ${show(f.value)}`;
    if (f.value === '') {
      assert.equal(group.length, 0, `${where}: an empty field has no range`);
      continue;
    }
    if (f.field === 'label' && group.length === 0) {
      assert.equal(f.value, f.target, `${where}: a label without its own range shares the target's slice`);
      continue;
    }
    assert.ok(group.length > 0, `${where}: a non-empty field has at least one text range`);
    const joined = group.map((r) => M(text.slice(r.start, r.end))).join(f.field === 'marker' ? ' ' : '');
    assert.equal(joined, f.value, `${where}: marked slices ${JSON.stringify(group)} do not rebuild the field`);
  }
  if (opts.markers === false) return;
  // A5: marked code points, unpaired surrogates and marker text lie in text ranges.
  const inText = (s: number, e: number): boolean => map.some((r) => r.kind === 'text' && r.start <= s && e <= r.end);
  for (let i = 0; i < text.length; ) {
    const cp = text.codePointAt(i) ?? 0;
    const width = cp > 0xffff ? 2 : 1;
    if (isMarked(String.fromCodePoint(cp)) || (cp >= 0xd800 && cp <= 0xdfff))
      assert.ok(inText(i, i + width), `${ctx}: marked code point U+${cp.toString(16).toUpperCase()} at ${i} lies outside one text range`);
    i += width;
  }
  for (const m of text.matchAll(MARKER_TEXT_RE))
    assert.ok(inText(m.index, m.index + m[0].length), `${ctx}: marker ${m[0]} at ${m.index} is split or consumed by syntax`);
}

/** Text index spans covered by the text ranges of one (node, field), adjacent ranges merged. */
function spansOf(tree: ast.ContentAst, node: string, field: string): number[][] {
  const out: number[][] = [];
  for (const r of sourceMapOf(tree)) {
    if (r.kind !== 'text' || r.node !== node || r.field !== field) continue;
    const last = out.at(-1);
    if (last && last[1] === r.start) last[1] = r.end;
    else out.push([r.start, r.end]);
  }
  return out;
}

// ---- Seeded generator of hostile Markdown (no dependency; deterministic). ----
type Rng = () => number;
function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = <T>(rng: Rng, xs: readonly T[]): T => xs[Math.floor(rng() * xs.length)] as T;
const int = (rng: Rng, lo: number, hi: number): number => lo + Math.floor(rng() * (hi - lo + 1));

/** One piece of a generated document: `s` is its string form, `b` (when set) the bytes that replace it on the byte path. */
type Piece = Readonly<{ s: string; b?: readonly number[] }>;
const t = (s: string): Piece => ({ s });
const MARKED_CPS = [
  '\u202E',
  '\u200B',
  '\u0007',
  '\u00A0',
  '\uFEFF',
  '\u2066',
  '\u3164',
  '\u2028',
  '\u0000',
  '\u001B',
  '\u009B',
  '\r',
  '\u000B',
  '\uFE0F',
  '\u3000',
  '\u{E0041}',
  '\u{E0101}',
];
const WORDS = [
  'alpha',
  'beta ',
  'gamma',
  '中文',
  '😀',
  'x y',
  '  ',
  '\t',
  'a_b',
  '1.5',
  '&amp;',
  '&#x202E;',
  '#',
  '-',
  '+',
  '|',
  '>',
  '!',
  '(',
  ')',
  ']',
  '\\*',
  ':',
  '=',
];
const LITERAL_MARKERS = ['[U+202E]', '[0xFF]', '[U+0007 x3 bytes 0..3]', '[U+E0041]', '[U+00412]', '[0xC0 x2 bytes 4..6]'];
const BAD_BYTES: readonly (readonly number[])[] = [[0xff], [0xff, 0xff], [0xc0, 0x80], [0xe2, 0x82], [0xf4, 0x90, 0x80, 0x80], [0xfe, 0xff, 0xfe]];
const HTML_INLINE = ['<b>', '<img src=x onerror=alert(1)>', '</i>', '<svg onload="x">', '<a href="javascript:alert(1)">'];
const UNCLOSED = ['*open', '**', '`', '[', '[a](', '<', '~~', '![x]', '[x]', '``'];
const TARGETS = ['https://t.example/p', 'javascript:alert(1)', 'data:text/html,x', 'file:///etc/x', 'mailto:a@b.example', '', 'x (y) z'];

function atom(rng: Rng, depth: number): Piece[] {
  const k = int(rng, 0, 16);
  if (k <= 3) return [t(pick(rng, WORDS))];
  if (k === 4) return [t(pick(rng, MARKED_CPS))];
  if (k === 5) return [t(pick(rng, LITERAL_MARKERS))];
  if (k === 6) {
    // A lone surrogate on the string path; its CESU-8 bytes (invalid UTF-8) on the byte path.
    return rng() < 0.5 ? [{ s: '\uD83Dq', b: [0xed, 0xa0, 0xbd, 0x71] }] : [{ s: 'q\uDC80', b: [0x71, ...pick(rng, BAD_BYTES)] }];
  }
  if (k <= 9 && depth < 3) {
    const d = pick(rng, ['*', '**', '~~']);
    return [t(d), ...inlineSeq(rng, depth + 1, 3), t(d)];
  }
  if (k === 10) return [t(pick(rng, ['`', '``'])), ...simpleSeq(rng), t(pick(rng, ['`', '``']))];
  if (k === 11) return [t(pick(rng, ['[', '!['])), ...simpleSeq(rng), t(']('), t(pick(rng, TARGETS)), ...(rng() < 0.3 ? simpleSeq(rng) : []), t(')')];
  if (k === 12) return [t('<https://auto.example/'), ...simpleSeq(rng), t('>')];
  if (k === 13) return [t(pick(rng, ['https://bare.example/', 'HTTP://Up.example/', 'ftp://f.example/'])), t(pick(rng, WORDS))];
  if (k === 14) return [t(pick(rng, HTML_INLINE))];
  if (k === 15) return [t(pick(rng, UNCLOSED))];
  return [t(pick(rng, ['[', ']', '(', ')', '*', '~', '`', '<', '>', '!']))];
}
function simpleSeq(rng: Rng): Piece[] {
  const out: Piece[] = [];
  for (let n = int(rng, 0, 3); n > 0; n -= 1) {
    const k = int(rng, 0, 4);
    out.push(k === 0 ? t(pick(rng, MARKED_CPS)) : k === 1 ? t(pick(rng, LITERAL_MARKERS)) : t(pick(rng, WORDS)));
  }
  return out;
}
function inlineSeq(rng: Rng, depth = 0, max = 6): Piece[] {
  const out: Piece[] = [];
  for (let n = int(rng, 1, max); n > 0; n -= 1) out.push(...atom(rng, depth));
  return out;
}
const ws = (rng: Rng): Piece => t(pick(rng, ['', '', '', ' ', '  ', '\t', ' \t']));

/** Generates one block as lines of pieces. */
function blockLines(rng: Rng, quoteDepth: number): Piece[][] {
  const k = int(rng, 0, 12);
  if (k <= 1) return [[ws(rng), ...inlineSeq(rng), ws(rng)]];
  if (k === 2) return [[ws(rng), t('#'.repeat(int(rng, 1, 7))), t(pick(rng, [' ', ' ', '\t', ''])), ...inlineSeq(rng), ws(rng)]];
  if (k === 3) return [[t(pick(rng, ['', ' ', '\t', '   ', ' \t ']))]];
  if (k === 4) return [[t(pick(rng, ['---', '***', '___', ' --- ', '- - -']))]];
  if (k === 5) {
    const ordered = rng() < 0.4;
    const task = !ordered && rng() < 0.4;
    const bullet = pick(rng, ['-', '*', '+']);
    return Array.from({ length: int(rng, 1, 4) }, (_, j) => {
      const marker = ordered ? `${pick(rng, [1, 2, 10, 99])}.` : rng() < 0.8 ? bullet : pick(rng, ['-', '*', '+']);
      const box = task ? [t(pick(rng, ['[x]', '[ ]', '[X]'])), t(pick(rng, [' ', '\t', '  ']))] : [];
      return [ws(rng), t(marker), t(pick(rng, [' ', '\t', '  '])), ...box, ...inlineSeq(rng, 0, 4), ...(j === 0 ? [] : [ws(rng)])];
    });
  }
  if (k === 6) {
    const cols = int(rng, 1, 3);
    const edge = rng() < 0.7;
    const row = (): Piece[] => {
      const out: Piece[] = edge ? [t('| ')] : [];
      for (let c = 0; c < cols; c += 1)
        out.push(...(c > 0 ? [t(pick(rng, [' | ', '|', ' |\t']))] : []), ...simpleSeq(rng), ...(rng() < 0.3 ? atom(rng, 2) : []));
      return edge ? [...out, t(' |')] : out;
    };
    const sep = Array.from({ length: cols }, () => pick(rng, ['---', ':---', '---:', ':---:', '-----'])).join(' | ');
    return [row(), [t(edge ? `| ${sep} |` : sep)], ...Array.from({ length: int(rng, 0, 3) }, row)];
  }
  if (k === 7) {
    const fence = pick(rng, ['```', '~~~', '````']);
    const body = Array.from({ length: int(rng, 0, 3) }, () => [ws(rng), ...simpleSeq(rng), ...(rng() < 0.3 ? [t('\tcol')] : [])]);
    const close = rng() < 0.8 ? [[ws(rng), t(fence)]] : [];
    return [[ws(rng), t(fence), ...simpleSeq(rng)], ...body, ...close];
  }
  if (k === 8)
    return Array.from({ length: int(rng, 1, 3) }, () => [t(pick(rng, ['    ', '\t', '     ', '    \t'])), ...simpleSeq(rng), t(pick(rng, ['', 'x', '<raw>']))]);
  if (k === 9) {
    const open = pick(rng, ['<div>', '<!-- c', '<?php', '<!DOCTYPE html>', '<br>', '<pre class="x">', '</section>', '<custom-el a=1/>']);
    const close = pick(rng, ['</div>', '-->', '?>', '</pre>', '']);
    return [[ws(rng), t(open)], ...Array.from({ length: int(rng, 0, 2) }, () => [...simpleSeq(rng)]), [t(close)]];
  }
  if (k <= 11 && quoteDepth < 3) {
    const prefix = pick(rng, ['> ', '>', '>\t', ' > ', '>  ']);
    const inner = blockLines(rng, quoteDepth + 1);
    return inner.map((line) => [t(prefix), ...line]);
  }
  return [[...inlineSeq(rng), t(pick(rng, ['', ' ', '  ']))]];
}

/** Generates one document as pieces joined by line breaks. */
function generateDoc(rng: Rng): Piece[] {
  const lines: Piece[][] = [];
  for (let n = int(rng, 1, 6); n > 0; n -= 1) {
    lines.push(...blockLines(rng, 0));
    if (rng() < 0.4) lines.push([t(pick(rng, ['', ' ', '\t']))]);
  }
  const out: Piece[] = [];
  for (const [i, line] of lines.entries()) out.push(...(i > 0 ? [t(pick(rng, ['\n', '\n', '\n', '\r\n']))] : []), ...line);
  if (rng() < 0.3) out.push(t('\n'));
  return out;
}

/** The string form, with a `z` placed between two adjacent identical marked code points (contract A4: run markers carry whole-input offsets). */
function stringForm(pieces: readonly Piece[]): string {
  const s = pieces.map((p) => p.s).join('');
  let [out, prev] = ['', -1];
  for (const ch of s) {
    const cp = ch.codePointAt(0) ?? 0;
    if (cp === prev && isMarked(ch)) out += 'z';
    out += ch;
    prev = cp;
  }
  return out;
}
/** The byte form: each piece's UTF-8 bytes, or its invalid-byte override. */
function byteForm(pieces: readonly Piece[]): Uint8Array {
  const parts = pieces.map((p) => (p.b ? Uint8Array.from(p.b) : ENC.encode(p.s)));
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

const CASES = 300;

test('REQ-UI-024 REQ-UI-026 REQ-UI-027 REQ-UI-051 REQ-UI-006 source-map precursor over generated raw Markdown with marked code points: per-node source ranges tile the input, resolve to AST nodes, rebuild each node field through the marker transformation, and keep markers opaque', () => {
  const rng = mulberry32(0x65ce2410);
  for (let c = 0; c < CASES; c += 1) {
    const text = stringForm(generateDoc(rng));
    checkSourceMap(`raw case ${c}`, text, ast.parseContentAst(text, { kind: 'message' }));
  }
});

test('REQ-UI-024 REQ-UI-026 REQ-UI-027 REQ-UI-051 REQ-UI-006 source-map precursor over generated Markdown decoded from record bytes: per-node source ranges (invalid UTF-8, JSON-escaped and literal markers, runs included) tile the decoded text and keep every marker whole in one text range', () => {
  const rng = mulberry32(0x7141072);
  for (let c = 0; c < CASES; c += 1) {
    const pieces = generateDoc(rng);
    const decoded = decodeRecordBytes(byteForm(pieces)).text;
    checkSourceMap(`bytes case ${c}`, decoded, ast.parseContentAst(decoded, { kind: 'message' }));
    if (c % 2 === 0) {
      const json = decodeRecordBytes(ENC.encode(JSON.stringify(pieces.map((p) => p.s).join(''))), { jsonUnescape: true }).text;
      checkSourceMap(`json case ${c}`, json, ast.parseContentAst(json, { kind: 'message' }));
    }
  }
});

test('REQ-UI-060 REQ-UI-094 REQ-UI-058 REQ-UI-006 raw mode, a windowed reason, kinds other, unparsed and tool-result, and the over-deep fallback map the whole input to one text range on b0', () => {
  const rng = mulberry32(0x60060);
  const inputs = [
    '# Title **bold** \u202E\u202E [a](b)\n\n| a | b |\n| --- | --- |\n| c | d |',
    `${'> '.repeat(35)}deep \u2066`,
    `${'>\t'.repeat(33)}deep`,
    ...Array.from({ length: 40 }, () => stringForm(generateDoc(rng))),
  ];
  const variants: readonly [string, ParseOpts][] = [
    ['rawMode', { kind: 'message', rawMode: true }],
    ['windowed', { kind: 'message', windowedReason: 'Field loaded in windows of at most 1 MiB.' }],
    ['other', { kind: 'other' }],
    ['unparsed', { kind: 'unparsed' }],
    ['tool-result', { kind: 'tool-result' }],
    ['command-output raw', { kind: 'command-output', rawMode: true }],
  ];
  for (const [i, text] of inputs.entries()) {
    for (const [name, opts] of variants) {
      const tree = ast.parseContentAst(text, opts);
      checkSourceMap(`${name} input ${i}`, text, tree);
      assert.deepEqual(projMap(tree), [{ start: 0, end: text.length, kind: 'text', node: 'b0', field: 'text' }], `${name} input ${i}`);
    }
  }
  for (const deep of inputs.slice(1, 3)) {
    const tree = ast.parseContentAst(deep, { kind: 'message' });
    assert.equal(tree.maxDepthExceeded, true);
    checkSourceMap('over-deep', deep, tree);
    assert.deepEqual(projMap(tree), [{ start: 0, end: deep.length, kind: 'text', node: 'b0', field: 'text' }]);
  }
  const call = ast.parseContentAst('{"a":1}', { kind: 'tool-call', toolCall: { toolName: 'run', argumentsJson: '{"a":1}' } });
  assert.deepEqual(projMap(call), [{ start: 0, end: 7, kind: 'text' }], 'tool-call keeps its single coarse range');
});

test('REQ-UI-006 REQ-UI-024 empty input gives an empty source map for every kind and form', () => {
  const variants: readonly ParseOpts[] = [
    { kind: 'message' },
    { kind: 'other' },
    { kind: 'unparsed' },
    { kind: 'tool-result' },
    { kind: 'command-output' },
    { kind: 'message', rawMode: true },
    { kind: 'message', windowedReason: 'windowed' },
  ];
  for (const opts of variants) assert.deepEqual(sourceMapOf(ast.parseContentAst('', opts)), [], `empty input, ${JSON.stringify(opts)}`);
});

test('REQ-UI-059 REQ-UI-099 REQ-UI-026 REQ-UI-006 command output records each allow-listed SGR sequence as one syntax range on b0 and every other character, off-list escapes included, in b0 text ranges', () => {
  // ESC at 1 (allow-listed 1;32), 10 (allow-listed 0), 15 (off-list 38;5;196), 29 (allow-listed empty list), 36 (cut off by the end).
  const text = 'A\u001b[1;32mok\u001b[0m \u001b[38;5;196mbad\u001b[m\tend\u001b[3';
  const tree = ast.parseContentAst(text, { kind: 'command-output' });
  checkSourceMap('command-output', text, tree, { markers: false });
  const syntax = projMap(tree).filter((r) => r.kind === 'syntax');
  assert.deepEqual(syntax, [
    { start: 1, end: 8, kind: 'syntax', node: 'b0' },
    { start: 10, end: 14, kind: 'syntax', node: 'b0' },
    { start: 29, end: 32, kind: 'syntax', node: 'b0' },
  ]);
  assert.deepEqual(spansOf(tree, 'b0', 'text'), [
    [0, 1],
    [8, 10],
    [14, 29],
    [32, 39],
  ]);
  assert.equal(tree.blocks[0]?.kind === 'code-block' ? tree.blocks[0].text : null, 'Aok [U+001B][38;5;196mbad\tend[U+001B][3');
});

const E1 = [
  '# Title *em* and **bold**',
  '> quote `code` [lab](https://t.example/x)',
  '> > nested ~~del~~',
  '',
  '- [x] done <b>',
  '1. one https://bare.example/p',
  '',
  '| h1 | h2 |',
  '| --- | :---: |',
  '| c\u202E | <i> |',
  '',
  '```js info',
  'a\tb',
  '```',
  '    indented',
  '<div>',
  'x',
  '</div>',
  '---',
].join('\n');
const E2 = ['> ``` sh', '>   run\t1', '> ```', '>  * [ ] task', '', '\t', '**unclosed'].join('\n');

test('REQ-UI-051 REQ-UI-026 REQ-UI-024 REQ-UI-006 source-map example: a run of identical marked code points is one whole text range in a paragraph and in a link label and target', () => {
  const para = 'a\u{202E}\u{202E}b';
  const pTree = ast.parseContentAst(para, { kind: 'message' });
  assert.deepEqual(pTree.blocks, [
    {
      kind: 'p',
      children: [
        { kind: 'text', text: 'a' },
        { kind: 'text', text: '[U+202E x2 bytes 1..7]' },
        { kind: 'text', text: 'b' },
      ],
    },
  ]);
  assert.deepEqual(projMap(pTree), [
    { start: 0, end: 1, kind: 'text', node: 'b0-i0', field: 'text' },
    { start: 1, end: 3, kind: 'text', node: 'b0-i1', field: 'text' },
    { start: 3, end: 4, kind: 'text', node: 'b0-i2', field: 'text' },
  ]);
  const link = '[l\u{202E}\u{202E}](t\u{2066}\u{2066})';
  const lTree = ast.parseContentAst(link, { kind: 'message' });
  assert.deepEqual(lTree.blocks, [
    { kind: 'p', children: [{ kind: 'link-inert', isImage: false, label: 'l[U+202E x2 bytes 2..8]', target: 't[U+2066 x2 bytes 11..17]' }] },
  ]);
  assert.deepEqual(projMap(lTree), [
    { start: 0, end: 1, kind: 'syntax', node: 'b0-i0' },
    { start: 1, end: 4, kind: 'text', node: 'b0-i0', field: 'label' },
    { start: 4, end: 6, kind: 'syntax', node: 'b0-i0' },
    { start: 6, end: 9, kind: 'text', node: 'b0-i0', field: 'target' },
    { start: 9, end: 10, kind: 'syntax', node: 'b0-i0' },
  ]);
});

test('REQ-UI-057 REQ-UI-007 REQ-UI-024 REQ-UI-026 REQ-UI-006 example documents keep their AST and map each node field to its exact source span', () => {
  const tx = (text: string) => ({ kind: 'text' as const, text });
  const e1 = ast.parseContentAst(E1, { kind: 'message' });
  assert.deepEqual(e1.blocks, [
    { kind: 'heading', level: 1, children: [tx('Title '), { kind: 'em', children: [tx('em')] }, tx(' and '), { kind: 'strong', children: [tx('bold')] }] },
    {
      kind: 'blockquote',
      children: [
        {
          kind: 'p',
          children: [
            tx('quote '),
            { kind: 'code', text: 'code' },
            tx(' '),
            { kind: 'link-inert', isImage: false, label: 'lab', target: 'https://t.example/x' },
          ],
        },
        { kind: 'blockquote', children: [{ kind: 'p', children: [tx('nested '), { kind: 'del', children: [tx('del')] }] }] },
      ],
    },
    { kind: 'list', ordered: false, items: [{ marker: '- [x]', children: [tx('done '), { kind: 'code', text: '<b>' }] }] },
    {
      kind: 'list',
      ordered: true,
      items: [
        { marker: '1.', children: [tx('one '), { kind: 'link-inert', isImage: false, label: 'https://bare.example/p', target: 'https://bare.example/p' }] },
      ],
    },
    { kind: 'table', align: [null, 'center'], head: [[tx('h1')], [tx('h2')]], rows: [[[tx('c'), tx('[U+202E]')], [{ kind: 'code', text: '<i>' }]]] },
    { kind: 'code-block', info: 'js info', text: 'a\tb', tabWidth: 8 },
    { kind: 'code-block', text: 'indented', tabWidth: 8 },
    { kind: 'code-block', text: '<div>\nx\n</div>', tabWidth: 8 },
    { kind: 'hr' },
  ]);
  assert.deepEqual([e1.transformations, e1.maxDepthExceeded], [['markdown', 'link-inert', 'html-as-text', 'tab-stop'], false]);
  const e2 = ast.parseContentAst(E2, { kind: 'message' });
  assert.deepEqual(e2.blocks, [
    {
      kind: 'blockquote',
      children: [
        { kind: 'code-block', info: 'sh', text: '  run\t1', tabWidth: 8 },
        { kind: 'list', ordered: false, items: [{ marker: '* [ ]', children: [tx('task')] }] },
      ],
    },
    { kind: 'p', children: [tx('*'), tx('*unclosed')] },
  ]);
  assert.deepEqual([e2.transformations, e2.maxDepthExceeded], [['markdown', 'tab-stop'], false]);
  checkSourceMap('E1', E1, e1);
  checkSourceMap('E2', E2, e2);
  const want1: readonly [string, string, number[][]][] = [
    ['b0-i0', 'text', [[2, 8]]],
    ['b0-i1-i0', 'text', [[9, 11]]],
    ['b0-i2', 'text', [[12, 17]]],
    ['b0-i3-i0', 'text', [[19, 23]]],
    [
      'b2-li0',
      'marker',
      [
        [88, 89],
        [90, 93],
      ],
    ],
    ['b4-d0-0-i0', 'text', [[164, 165]]],
    ['b4-d0-0-i1', 'text', [[165, 166]]],
    ['b5', 'info', [[179, 186]]],
    ['b5', 'text', [[187, 190]]],
  ];
  for (const [node, field, spans] of want1) assert.deepEqual(spansOf(e1, node, field), spans, `E1 ${node} ${field}`);
  const want2: readonly [string, string, number[][]][] = [
    ['b0-q0', 'info', [[6, 8]]],
    ['b0-q0', 'text', [[11, 18]]],
    [
      'b0-q1-li0',
      'marker',
      [
        [28, 29],
        [30, 33],
      ],
    ],
    ['b0-q1-li0-i0', 'text', [[34, 38]]],
    ['b1-i0', 'text', [[42, 43]]],
    ['b1-i1', 'text', [[43, 52]]],
  ];
  for (const [node, field, spans] of want2) assert.deepEqual(spansOf(e2, node, field), spans, `E2 ${node} ${field}`);
});
