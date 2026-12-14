// Linear-time hostile-text AST parser for message Markdown, SGR command output, and order-preserving JSON tool calls (REQ-UI-007, 057..061, 091..101).
import { isMarkedCodePoint, renderStringWithMarkers } from '@viewsesh/core/render';

/** Maximum Markdown nesting depth before falling back to a plain code block (REQ-UI-094). */
export const MAX_MARKDOWN_NESTING_DEPTH = 32;
/** Default code-block tab-stop width when an adapter field catalog states none (REQ-UI-095). */
export const DEFAULT_TAB_WIDTH = 8;
/** Allow-listed SGR parameters for command output per RFC-0001 "Command output" (REQ-UI-059, 099). */
export const ALLOWED_SGR_PARAMS: ReadonlySet<number> = new Set([0, 1, 22, 30, 31, 32, 33, 34, 35, 36, 37, 39, 90, 91, 92, 93, 94, 95, 96, 97]);
/** Design-token CSS class mapping for allow-listed SGR parameters (REQ-UI-059). */
export const SGR_TOKEN_CLASSES: Readonly<Record<number, string>> = Object.freeze({
  1: 'vs-sgr-bold',
  ...Object.fromEntries([30, 31, 32, 33, 34, 35, 36, 37, 90, 91, 92, 93, 94, 95, 96, 97].map((c) => [c, `vs-sgr-fg-${c}`])),
});

export type ContentRenderKind = 'message' | 'tool-call' | 'tool-result' | 'command-output' | 'unparsed' | 'other';
export type TableAlign = 'left' | 'center' | 'right' | null;
export type SgrSegment = Readonly<{ text: string; classes: readonly string[] }>;
export type InlineNode =
  | Readonly<{ kind: 'text'; text: string }>
  | Readonly<{ kind: 'em' | 'strong' | 'del'; children: readonly InlineNode[] }>
  | Readonly<{ kind: 'code'; text: string }>
  | Readonly<{ kind: 'br' }>
  | Readonly<{ kind: 'link-inert'; isImage: boolean; label: string; target: string }>;
export type BlockNode =
  | Readonly<{ kind: 'p'; children: readonly InlineNode[] }>
  | Readonly<{ kind: 'heading'; level: 1 | 2 | 3 | 4 | 5 | 6; children: readonly InlineNode[] }>
  | Readonly<{ kind: 'blockquote'; children: readonly BlockNode[] }>
  | Readonly<{ kind: 'list'; ordered: boolean; items: readonly Readonly<{ marker: string; children: readonly InlineNode[] }>[] }>
  | Readonly<{ kind: 'code-block'; info?: string; text: string; tabWidth: number; reason?: string; sgrSegments?: readonly SgrSegment[] }>
  | Readonly<{ kind: 'hr' }>
  | Readonly<{ kind: 'table'; align: readonly TableAlign[]; head: readonly (readonly InlineNode[])[]; rows: readonly (readonly (readonly InlineNode[])[])[] }>;
/** The AST field a `text` source range fills (RFC-0001 "Markers inside rendered content"; REQ-UI-006). */
export type SourceField = 'text' | 'label' | 'target' | 'marker' | 'info';
/** A source range in UTF-16 offsets of the decoded input: `node` is the React key of the element built from its AST node (`''` for blank lines outside any block), `field` the field a `text` range fills (REQ-UI-006, 024, 028, 102). */
export type SourceRange = Readonly<{ start: number; end: number; kind: 'text' | 'syntax'; node?: string; field?: SourceField }>;
export type ContentAst = Readonly<{ blocks: readonly BlockNode[]; transformations: readonly string[] }> &
  Readonly<{ maxDepthExceeded: boolean; sourceMap: readonly SourceRange[] }>;
export type ToolCallFields = Readonly<{ toolName?: string; argumentsJson?: string; commandLine?: string; resultText?: string }> &
  Readonly<{ rawJson?: string; callLinkMethod?: string; callId?: string }>;
export type CodeBlockMetrics = Readonly<{ lineCount: number; maxColumns: number; lineColumns: readonly number[] }>;

const URL_SCHEMES = ['https://', 'http://', 'ftp://', 'mailto:', 'javascript:', 'data:', 'file:'];
const VOID_HTML = new Set('img br hr input meta link area base col embed source track wbr'.split(' '));
const MARKER_RE = /^\[(?:U\+[0-9A-F]{4,6}|0x[0-9A-F]{2})(?: x\d+(?: bytes \d+\.\.\d+)?)?\]/;
const JSON_CTRL: Readonly<Record<string, string>> = { b: '[U+0008]', f: '[U+000C]', r: '[U+000D]' };
const WIDE_RANGES = '1100-115f 2e80-303e 3041-a4cf ac00-d7a3 f900-faff fe10-fe6f ff01-ff60 ffe0-ffe6 20000-3fffd'
  .split(' ')
  .map((r) => r.split('-').map((x) => Number.parseInt(x, 16)) as [number, number]);
class DepthLimitError extends Error {}
/** One line of the marked text: its string, the marked-text offset of its first character, and the offset of the line break ending its source line (-1 for none). */
type Ln = Readonly<{ s: string; o: number; nl: number }>;
/** Marked-text spans gathered while parsing: `text` ranges with their node key and field, and `own` extents naming the node that owns the syntax inside them (REQ-UI-006). */
type Spans = { text: [number, number, string, SourceField][]; own: [number, number, string][] };
const NO_LN: Ln = { s: '', o: 0, nl: -1 };
const addText = (sp: Spans, a: number, b: number, node: string, field: SourceField): void => {
  if (b > a) sp.text.push([a, b, node, field]);
};
const addOwn = (sp: Spans, a: number, b: number, node: string): void => {
  if (b > a) sp.own.push([a, b, node]);
};
/** Owns lines `from..to` and the line breaks between them for `node`. */
function ownLines(sp: Spans, lines: readonly Ln[], from: number, to: number, node: string): void {
  for (let k = from; k <= to; k += 1) {
    const l = lines[k] ?? NO_LN;
    addOwn(sp, l.o, l.o + l.s.length, node);
    if (k < to && l.nl >= 0) addOwn(sp, l.nl, l.nl + 1, node);
  }
}
/** Records a block text built from line parts joined by line breaks: each part and each joining break is a `text` range of `node`. */
function addJoined(sp: Spans, parts: readonly Readonly<{ o: number; len: number; nl: number }>[], node: string): void {
  parts.forEach((p, k) => {
    addText(sp, p.o, p.o + p.len, node, 'text');
    if (k < parts.length - 1 && p.nl >= 0) addText(sp, p.nl, p.nl + 1, node, 'text');
  });
}

/** Tests whether a Unicode code point occupies two monospace columns (REQ-UI-058). @pre `cp` is an integer code point. @post Returns `true` for East Asian Wide/Fullwidth ranges. @undefinedBehaviour Non-integers return `false`. */
export const isWideCodePoint = (cp: number): boolean => Number.isInteger(cp) && WIDE_RANGES.some(([a, b]) => cp >= a && cp <= b);

/** Computes per-line display column widths honouring tab stops and wide characters (REQ-UI-058, 095, 119). @pre `text` is a string; `tabWidth` optional positive int. @post Returns line count, per-line columns, and max columns. @undefinedBehaviour Non-positive `tabWidth` defaults to 8. */
export function computeCodeBlockColumns(text: string, tabWidth = DEFAULT_TAB_WIDTH): CodeBlockMetrics {
  const [w, lines] = [Number.isInteger(tabWidth) && tabWidth > 0 ? tabWidth : DEFAULT_TAB_WIDTH, text.split('\n')];
  let maxColumns = 0;
  const lineColumns = lines.map((line) => {
    let col = 0;
    for (const ch of line) col += ch === '\t' ? w - (col % w) : isWideCodePoint(ch.codePointAt(0) ?? 0) ? 2 : 1;
    if (col > maxColumns) maxColumns = col;
    return col;
  });
  return { lineCount: lines.length, maxColumns, lineColumns };
}

/** Parses command-output SGR sequences into design-token segments while marking off-list/OSC/CSI/C1/truncated escapes (REQ-UI-026, 059, 099). @pre `raw` is command-output text. @post Styles allow-listed SGR only and renders all other escapes as REQ-UI-026 markers. @undefinedBehaviour None. */
export function parseCommandOutputSgr(raw: string): Readonly<{ segments: readonly SgrSegment[]; appliedSgr: boolean; hasMarkers: boolean }> {
  const { segments, appliedSgr, hasMarkers } = scanSgr(raw);
  return { segments, appliedSgr, hasMarkers };
}

/** Scans command output as `parseCommandOutputSgr` does and also returns the `[start, end)` offsets of each allow-listed SGR sequence it renders as a style. */
function scanSgr(raw: string): Readonly<{ segments: readonly SgrSegment[]; appliedSgr: boolean; hasMarkers: boolean; sequences: readonly [number, number][] }> {
  const [segments, sequences] = [[] as SgrSegment[], [] as [number, number][]];
  let [bold, fg, appliedSgr, hasMarkers, buf] = [false, null as number | null, false, false, ''];
  const flush = (): void => {
    if (!buf) return;
    const marked = renderStringWithMarkers(buf);
    if (marked !== buf) hasMarkers = true;
    const classes = [...(bold ? [SGR_TOKEN_CLASSES[1] ?? 'vs-sgr-bold'] : []), ...(fg !== null && SGR_TOKEN_CLASSES[fg] ? [SGR_TOKEN_CLASSES[fg]] : [])];
    segments.push({ text: marked, classes });
    buf = '';
  };
  for (let i = 0; i < raw.length; ) {
    if (raw[i] === '\u001b' && raw[i + 1] === '[') {
      let j = i + 2;
      while (j < raw.length && ((raw.charCodeAt(j) >= 0x30 && raw.charCodeAt(j) <= 0x39) || raw[j] === ';')) j += 1;
      if (j < raw.length && raw[j] === 'm') {
        const nums = (raw.slice(i + 2, j) || '0').split(';').map((p) => (p === '' ? 0 : Number(p)));
        if (nums.every((n) => Number.isInteger(n) && ALLOWED_SGR_PARAMS.has(n))) {
          flush();
          sequences.push([i, j + 1]);
          appliedSgr = true;
          for (const n of nums) [bold, fg] = n === 0 ? [false, null] : n === 1 ? [true, fg] : n === 22 ? [false, fg] : n === 39 ? [bold, null] : [bold, n];
          i = j + 1;
          continue;
        }
      }
    }
    [buf, i] = [buf + (raw[i] ?? ''), i + 1];
  }
  flush();
  return { segments, appliedSgr, hasMarkers, sequences };
}

/** Indents JSON from raw token text preserving key order, duplicates, numbers, string escapes, and REQ-UI-026 escape markers (REQ-UI-061, 101). @pre `raw` is a string. @post Returns 2-space indented JSON keeping original token spelling. @undefinedBehaviour Malformed JSON falls back to marked text without throwing. */
export function formatPreservingJson(raw: string): Readonly<{ formatted: string; valid: boolean; appliedIndent: boolean }> {
  const fail = () => ({ formatted: renderStringWithMarkers(raw), valid: false, appliedIndent: false });
  const tokens: string[] = [];
  for (let i = 0; i < raw.length; ) {
    const ch = raw[i] ?? '';
    if (' \t\r\n'.includes(ch)) i += 1;
    else if ('{}[]:,'.includes(ch)) [tokens[tokens.length], i] = [ch, i + 1];
    else if (ch === '"') {
      let [j, tok] = [i + 1, '"'];
      while (j < raw.length && raw[j] !== '"') {
        if (raw[j] === '\\' && j + 1 < raw.length) {
          const esc = raw[j + 1] ?? '';
          const hex = esc === 'u' ? raw.slice(j + 2, j + 6) : '';
          if (/^[0-9a-fA-F]{4}$/.test(hex)) {
            const hi = Number.parseInt(hex, 16);
            const loHex = hi >= 0xd800 && hi <= 0xdbff && raw.slice(j + 6, j + 8) === '\\u' ? raw.slice(j + 8, j + 12) : '';
            const lo = /^[0-9a-fA-F]{4}$/.test(loHex) ? Number.parseInt(loHex, 16) : -1;
            if (lo >= 0xdc00 && lo <= 0xdfff) {
              const cp = 0x10000 + ((hi - 0xd800) << 10) + (lo - 0xdc00);
              const mk = isMarkedCodePoint(cp) ? `[U+${cp.toString(16).toUpperCase()}]` : '';
              [tok, j] = [tok + `\\u${hex}\\u${loHex}${mk}`, j + 12];
            } else [tok, j] = [tok + `\\u${hex}${isMarkedCodePoint(hi) ? `[U+${hex.toUpperCase()}]` : ''}`, j + 6];
          } else [tok, j] = [tok + `\\${esc}${JSON_CTRL[esc] ?? ''}`, j + 2];
        } else {
          const step = (raw.codePointAt(j) ?? 0) > 0xffff ? 2 : 1;
          [tok, j] = [tok + renderStringWithMarkers(raw.slice(j, j + step)), j + step];
        }
      }
      if (j >= raw.length) return fail();
      [tokens[tokens.length], i] = [`${tok}"`, j + 1];
    } else {
      const m = /^(?:-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null)/.exec(raw.slice(i));
      if (!m) return fail();
      [tokens[tokens.length], i] = [m[0], i + m[0].length];
    }
  }
  if (tokens.length === 0) return { formatted: '', valid: false, appliedIndent: false };
  const out: string[] = [];
  let depth = 0;
  for (let i = 0; i < tokens.length; i += 1) {
    const [t, nxt] = [tokens[i] ?? '', tokens[i + 1] ?? ''];
    if ((t === '{' && nxt === '}') || (t === '[' && nxt === ']')) [out[out.length], i] = [`${t}${nxt}`, i + 1];
    else if (t === '{' || t === '[') [depth, out[out.length]] = [depth + 1, `${t}\n${'  '.repeat(depth + 1)}`];
    else if (t === '}' || t === ']') {
      depth -= 1;
      if (depth < 0) return fail();
      out.push(`\n${'  '.repeat(depth)}${t}`);
    } else out.push(t === ':' ? ': ' : t === ',' ? `,\n${'  '.repeat(depth)}` : t);
  }
  return depth === 0 ? { formatted: out.join(''), valid: true, appliedIndent: true } : fail();
}

function findLabelEnd(line: string, start: number): number {
  for (let k = start; k < line.length; ) {
    const mm = line[k] === '[' ? MARKER_RE.exec(line.slice(k)) : null;
    if (mm) k += mm[0].length;
    else if (line[k] === ']') return k;
    else k += 1;
  }
  return -1;
}

/** Parses one line of inline Markdown; `off` is the marked-text offset of `line[0]` and `parent` the key of the node holding the result, for the source map. */
function parseInline(line: string, tr: Set<string>, sp: Spans, off: number, parent: string): InlineNode[] {
  const out: InlineNode[] = [];
  for (let i = 0; i < line.length; ) {
    const [ch, n2, key, start] = [line[i] ?? '', line.slice(i, i + 2), `${parent}-i${out.length}`, i];
    const mk = ch === '[' ? MARKER_RE.exec(line.slice(i)) : null;
    if (mk) [out[out.length], i] = [{ kind: 'text', text: mk[0] }, i + mk[0].length];
    else if (n2 === '![' && MARKER_RE.test(line.slice(i + 1))) [out[out.length], i] = [{ kind: 'text', text: '!' }, i + 1];
    else if (ch === '`') {
      const tk = /^`+/.exec(line.slice(i))?.[0] ?? '`';
      const cl = line.indexOf(tk, i + tk.length);
      if (cl !== -1) {
        addOwn(sp, off + i, off + cl + tk.length, key);
        addText(sp, off + i + tk.length, off + cl, key, 'text');
      }
      [out[out.length], i] = cl !== -1 ? [{ kind: 'code', text: line.slice(i + tk.length, cl) }, cl + tk.length] : [{ kind: 'text', text: tk }, i + tk.length];
    } else if (n2 === '![' || ch === '[') {
      const [isImage, lb] = [ch === '!', ch === '!' ? i + 1 : i];
      const rb = findLabelEnd(line, lb + 1);
      let rp = -1;
      if (rb !== -1 && line[rb + 1] === '(') {
        for (let k = rb + 2, d = 1; k < line.length && rp === -1; k += 1) {
          d += line[k] === '(' ? 1 : line[k] === ')' ? -1 : 0;
          if (d === 0) rp = k;
        }
      }
      if (rp !== -1) {
        tr.add('link-inert');
        addOwn(sp, off + i, off + rp + 1, key);
        addText(sp, off + lb + 1, off + rb, key, 'label');
        addText(sp, off + rb + 2, off + rp, key, 'target');
        [out[out.length], i] = [{ kind: 'link-inert', isImage, label: line.slice(lb + 1, rb), target: line.slice(rb + 2, rp) }, rp + 1];
      } else [out[out.length], i] = [{ kind: 'text', text: ch }, i + 1];
    } else if (ch === '<' && line.indexOf('>', i + 1) !== -1) {
      const gt = line.indexOf('>', i + 1);
      const inner = line.slice(i + 1, gt);
      const isUrl = URL_SCHEMES.some((sc) => inner.toLowerCase().startsWith(sc));
      tr.add(isUrl ? 'link-inert' : 'html-as-text');
      const node: InlineNode = isUrl ? { kind: 'link-inert', isImage: false, label: inner, target: inner } : { kind: 'code', text: line.slice(i, gt + 1) };
      addOwn(sp, off + i, off + gt + 1, key);
      if (isUrl) addText(sp, off + i + 1, off + gt, key, 'target');
      else addText(sp, off + i, off + gt + 1, key, 'text');
      [out[out.length], i] = [node, gt + 1];
    } else if ((n2 === '**' || n2 === '~~') && line.indexOf(n2, i + 2) !== -1) {
      const cl = line.indexOf(n2, i + 2);
      addOwn(sp, off + i, off + cl + 2, key);
      [out[out.length], i] = [{ kind: ch === '*' ? 'strong' : 'del', children: parseInline(line.slice(i + 2, cl), tr, sp, off + i + 2, key) }, cl + 2];
    } else if (ch === '*' && line[i + 1] !== '*' && line.indexOf('*', i + 1) !== -1) {
      const cl = line.indexOf('*', i + 1);
      addOwn(sp, off + i, off + cl + 1, key);
      [out[out.length], i] = [{ kind: 'em', children: parseInline(line.slice(i + 1, cl), tr, sp, off + i + 1, key) }, cl + 1];
    } else if (URL_SCHEMES.some((sc) => line.slice(i, i + sc.length).toLowerCase() === sc)) {
      let e = i;
      while (e < line.length && !' \t<>()[]"\'`'.includes(line[e] ?? '')) e += 1;
      tr.add('link-inert');
      addText(sp, off + i, off + e, key, 'target');
      [out[out.length], i] = [{ kind: 'link-inert', isImage: false, label: line.slice(i, e), target: line.slice(i, e) }, e];
    } else {
      let nx = i + 1;
      while (nx < line.length && !'`![<*~'.includes(line[nx] ?? '') && !URL_SCHEMES.some((sc) => line.slice(nx, nx + sc.length).toLowerCase() === sc)) nx += 1;
      [out[out.length], i] = [{ kind: 'text', text: line.slice(i, nx) }, nx];
    }
    // Every text node is the slice it consumed.
    if (out.at(-1)?.kind === 'text') addText(sp, off + start, off + i, key, 'text');
  }
  return out;
}

const splitCells = (row: string): string[] =>
  row
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((c) => c.trim());
const parseTableAlign = (sep: string): TableAlign[] | null => {
  const cells = splitCells(sep);
  return cells.length > 0 && cells.every((c) => /^:?-{3,}:?$/.test(c))
    ? cells.map((c) => (c.startsWith(':') && c.endsWith(':') ? 'center' : c.endsWith(':') ? 'right' : c.startsWith(':') ? 'left' : null))
    : null;
};

/** The cells `splitCells` returns for a row, each with the marked-text offset of its first character. */
function cellSpans(row: Ln): { s: string; o: number }[] {
  const t = row.s.trim();
  let [a, b] = [t[0] === '|' ? 1 : 0, t.length];
  if (b > a && t[b - 1] === '|') b -= 1;
  const out: { s: string; o: number }[] = [];
  let k = row.o + (row.s.length - row.s.trimStart().length) + a;
  for (const part of t.slice(a, b).split('|')) {
    out.push({ s: part.trim(), o: k + (part.length - part.trimStart().length) });
    k += part.length + 1;
  }
  return out;
}
/** Offset of the first non-whitespace character of a line in the marked text. */
const leadOf = (l: Ln): number => l.o + (l.s.length - l.s.trimStart().length);
/** A line's part `[p, end)` as a block-text part with the line break that ends its source line. */
const partOf = (l: Ln, p: number) => ({ o: l.o + p, len: l.s.length - p, nl: l.nl });

function parseMarkdownBlocks(lines: readonly Ln[], tw: number, tr: Set<string>, sp: Spans, prefix: string, depth = 0): BlockNode[] {
  if (depth > MAX_MARKDOWN_NESTING_DEPTH) throw new DepthLimitError();
  const blocks: BlockNode[] = [];
  const at = (k: number): Ln => lines[k] ?? NO_LN;
  for (let i = 0; i < lines.length; i += 1) {
    const [line, trimmed, first, key] = [at(i).s, at(i).s.trim(), i, `${prefix}${blocks.length}`];
    if (!trimmed) continue;
    if (line.startsWith('    ') || line.startsWith('\t')) {
      const [body, parts] = [[] as string[], [] as ReturnType<typeof partOf>[]];
      for (; i < lines.length && (at(i).s.startsWith('    ') || at(i).s.startsWith('\t') || !at(i).s.trim()); i += 1) {
        const cur = at(i).s;
        const p = cur.startsWith('\t') ? 1 : cur.startsWith('    ') ? 4 : cur.length;
        [body[body.length], parts[parts.length]] = [cur.slice(p), partOf(at(i), p)];
      }
      i -= 1;
      while (body.at(-1) === '') {
        body.pop();
        parts.pop();
      }
      const txt = body.join('\n');
      if (txt.includes('\t')) tr.add('tab-stop');
      ownLines(sp, lines, first, i, key);
      addJoined(sp, parts, key);
      blocks.push({ kind: 'code-block', text: txt, tabWidth: tw });
      continue;
    }
    const [fm, hm, tagM] = [/^(`{3,}|~{3,})(.*)$/.exec(trimmed), /^(#{1,6}) (.*)$/.exec(trimmed), /^<([a-z][a-z0-9-]{0,31})(?=[\s/>]|$)/i.exec(trimmed)];
    if (fm) {
      const [fence, rest, info, body] = [fm[1] ?? '```', fm[2] ?? '', (fm[2] ?? '').trim(), [] as string[]];
      const infoO = leadOf(at(i)) + fence.length + (rest.length - rest.trimStart().length);
      let j = i + 1;
      for (; j < lines.length && !(at(j).s.trim().length >= fence.length && [...at(j).s.trim()].every((c) => c === fence[0])); j += 1) body.push(at(j).s);
      const txt = body.join('\n');
      if (txt.includes('\t')) tr.add('tab-stop');
      ownLines(sp, lines, i, Math.min(j, lines.length - 1), key);
      addText(sp, infoO, infoO + info.length, key, 'info');
      addJoined(
        sp,
        lines.slice(i + 1, j).map((l) => partOf(l, 0)),
        key,
      );
      [blocks[blocks.length], i] = [{ kind: 'code-block', info: info || undefined, text: txt, tabWidth: tw }, j];
    } else if (trimmed.startsWith('<!--') || trimmed.startsWith('<!') || trimmed.startsWith('<?') || /^<\/?[a-z][a-z0-9-]{0,31}(?:[\s/>]|$)/i.test(trimmed)) {
      tr.add('html-as-text');
      const [chunk, tag] = [[line], (tagM?.[1] ?? '').toLowerCase()];
      const close = trimmed.startsWith('<!--') ? '-->' : tag && !VOID_HTML.has(tag) && !trimmed.endsWith('/>') ? `</${tag}>` : '';
      if (close && !trimmed.toLowerCase().includes(close)) {
        while (i + 1 < lines.length && at(i + 1).s.trim() !== '') {
          chunk.push(at(++i).s);
          if (at(i).s.toLowerCase().includes(close)) break;
        }
      }
      ownLines(sp, lines, first, i, key);
      addJoined(
        sp,
        lines.slice(first, i + 1).map((l) => partOf(l, 0)),
        key,
      );
      blocks.push({ kind: 'code-block', text: chunk.join('\n'), tabWidth: tw });
    } else if (trimmed === '---' || trimmed === '***' || trimmed === '___') {
      ownLines(sp, lines, i, i, key);
      blocks.push({ kind: 'hr' });
    } else if (trimmed.startsWith('>')) {
      const inner: Ln[] = [];
      for (; i < lines.length && at(i).s.trim().startsWith('>'); i += 1) {
        const t = at(i).s.trim();
        const cut = t[1] === ' ' || t[1] === '\t' ? 2 : 1;
        inner.push({ s: t.slice(cut), o: leadOf(at(i)) + cut, nl: at(i).nl });
      }
      ownLines(sp, lines, first, i - 1, key);
      [blocks[blocks.length], i] = [{ kind: 'blockquote', children: parseMarkdownBlocks(inner, tw, tr, sp, `${key}-q`, depth + 1) }, i - 1];
    } else if (hm) {
      ownLines(sp, lines, i, i, key);
      const content = hm[2] ?? '';
      const contentO = leadOf(at(i)) + trimmed.length - content.length;
      blocks.push({
        kind: 'heading',
        level: Math.min(6, Math.max(1, hm[1]?.length ?? 1)) as 1 | 2 | 3 | 4 | 5 | 6,
        children: parseInline(content, tr, sp, contentO, key),
      });
    } else if (line.includes('|') && i + 1 < lines.length && parseTableAlign(at(i + 1).s.trim()) !== null) {
      const align = parseTableAlign(at(++i).s.trim()) ?? [];
      const splitRow = (r: Ln, cellKey: (c: number) => string) => cellSpans(r).map((c, ci) => parseInline(c.s, tr, sp, c.o, cellKey(ci)));
      const [head, rows] = [splitRow(at(first), (c) => `${key}-h${c}`), [] as (readonly InlineNode[])[][]];
      while (i + 1 < lines.length && at(i + 1).s.includes('|') && at(i + 1).s.trim() !== '') {
        const r = rows.length;
        rows.push(splitRow(at(++i), (c) => `${key}-d${r}-${c}`));
      }
      ownLines(sp, lines, first, i, key);
      blocks.push({ kind: 'table', align, head, rows });
    } else if (/^(?:[-*+]|(\d+)\.)[ \t]+/.test(trimmed)) {
      const [ordered, items] = [/^\d+\./.test(trimmed), [] as { marker: string; children: readonly InlineNode[] }[]];
      for (; i < lines.length; i += 1) {
        const t = at(i).s.trim();
        const lm = (ordered ? /^(\d+\.)[ \t]+(.*)$/ : /^([-*+])[ \t]+(.*)$/).exec(t);
        if (!lm) {
          i -= 1;
          break;
        }
        const [itemKey, lo, rest] = [`${key}-li${items.length}`, leadOf(at(i)), lm[2] ?? ''];
        const restO = lo + t.length - rest.length;
        const tm = /^(\[[ xX]\])[ \t]+(.*)$/.exec(rest);
        const content = tm ? (tm[2] ?? '') : rest;
        addOwn(sp, at(i).o, at(i).o + at(i).s.length, itemKey);
        addText(sp, lo, lo + (lm[1] ?? '').length, itemKey, 'marker');
        if (tm) addText(sp, restO, restO + (tm[1] ?? '').length, itemKey, 'marker');
        const contentO = restO + rest.length - content.length;
        items.push({ marker: tm ? `${lm[1]} ${tm[1]}` : (lm[1] ?? '-'), children: parseInline(content, tr, sp, contentO, itemKey) });
      }
      ownLines(sp, lines, first, Math.min(i, lines.length - 1), key);
      blocks.push({ kind: 'list', ordered, items });
    } else {
      ownLines(sp, lines, i, i, key);
      blocks.push({ kind: 'p', children: parseInline(line, tr, sp, at(i).o, key) });
    }
  }
  return blocks;
}

/** Maps each marked-text offset that starts a character or marker to its offset in `text`; offsets inside a marker map to -1 (REQ-UI-026, 051). */
function markedOffsets(text: string, marked: string): Int32Array {
  const m2t = new Int32Array(marked.length + 1).fill(-1);
  let [i, j] = [0, 0];
  while (i < text.length && j < marked.length) {
    const cp = text.codePointAt(i) ?? 0;
    const w = cp > 0xffff ? 2 : 1;
    m2t[j] = i;
    if (!isMarkedCodePoint(cp)) {
      if (w === 2) m2t[j + 1] = i + 1;
      [i, j] = [i + w, j + w];
      continue;
    }
    // A run of identical marked code points is one marker, which ends at its first `]`.
    let e = i + w;
    while (e < text.length && text.codePointAt(e) === cp) e += w;
    const close = marked.indexOf(']', j);
    // Unreached arm: `renderStringWithMarkers` writes every marker as `[...]`, so a `]` always follows `j`.
    [i, j] = [e, close === -1 ? marked.length : close + 1];
  }
  m2t[j] = i;
  return m2t;
}

/** Turns the marked-text spans into source ranges over `text` that tile it in order: `text` ranges as recorded, and every other stretch a `syntax` range of the innermost node owning it, or of `''` (REQ-UI-006, 024, 028, 102). */
function buildSourceMap(text: string, marked: string, sp: Spans): SourceRange[] {
  const m2t = markedOffsets(text, marked);
  const [owner, keys, ids, out] = [new Int32Array(marked.length).fill(-1), [] as string[], new Map<string, number>(), [] as SourceRange[]];
  // Inner nodes have longer keys, so painting by key depth lets the innermost owner win.
  const depthOf = new Map<string, number>();
  for (const [, , node] of sp.own) if (!depthOf.has(node)) depthOf.set(node, node.split('-').length);
  const order = sp.own.map((e, n) => [depthOf.get(e[2]) ?? 0, n] as const).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  for (const [, n] of order) {
    const [a, b, node] = sp.own[n] ?? [0, 0, ''];
    if (!ids.has(node)) ids.set(node, keys.push(node) - 1);
    owner.fill(ids.get(node) ?? -1, a, b);
  }
  const push = (a: number, b: number, r: Readonly<{ kind: 'text' | 'syntax'; node: string; field?: SourceField }>): void => {
    const [s, e] = [m2t[a] ?? -1, m2t[b] ?? -1];
    // Unreached guard: spans start and end only between characters or markers (syntax never splits a marker), so `s >= 0` and `e > s` always hold.
    if (s >= 0 && e > s) out.push({ start: s, end: e, ...r });
  };
  let pos = 0;
  const syntaxTo = (end: number): void => {
    for (let s = pos, k = pos + 1; k <= end; k += 1) {
      // Unreached arm `m2t[k] < 0`: every marker lies in a text range, so a syntax stretch holds no offset inside a marker.
      if (k < end && (owner[k] === owner[s] || (m2t[k] ?? -1) < 0)) continue;
      push(s, k, { kind: 'syntax', node: keys[owner[s] ?? -1] ?? '' });
      s = k;
    }
    pos = end;
  };
  for (const [a, b, node, field] of [...sp.text].sort((x, y) => x[0] - y[0])) {
    if (a > pos) syntaxTo(a);
    if (b > pos) push(Math.max(a, pos), b, { kind: 'text', node, field });
    pos = Math.max(pos, b);
  }
  if (pos < marked.length) syntaxTo(marked.length);
  return out;
}

/** Parses decoded hostile transcript text into a strictly allow-listed AST with source map and transformations (REQ-UI-007, 057..061, 091..101). @pre `text` is decoded transcript text. @post Returns an AST with only allow-listed structures, falling back to a single code block past 32 nesting levels. @undefinedBehaviour None. */
export function parseContentAst(
  text: string,
  options?: Readonly<{ kind?: ContentRenderKind; tabWidth?: number; toolCall?: ToolCallFields; rawMode?: boolean; windowedReason?: string }>,
): ContentAst {
  const tw = options?.tabWidth && Number.isInteger(options.tabWidth) && options.tabWidth > 0 ? options.tabWidth : DEFAULT_TAB_WIDTH;
  const [kind, tr] = [options?.kind ?? 'message', new Set<string>()];
  // One `text` range on the single code block `b0` (raw mode, windowed fields, plain kinds, the over-deep fallback).
  const whole: readonly SourceRange[] = text ? [{ start: 0, end: text.length, kind: 'text', node: 'b0', field: 'text' }] : [];
  const mk = (blocks: readonly BlockNode[], transformations: readonly string[], maxDepthExceeded = false, sourceMap = whole): ContentAst => {
    return { blocks, transformations, maxDepthExceeded, sourceMap };
  };
  if (options?.rawMode === true || options?.windowedReason !== undefined) {
    const marked = renderStringWithMarkers(text);
    return mk([{ kind: 'code-block', text: marked, tabWidth: tw, reason: options.windowedReason }], marked.includes('\t') ? ['tab-stop'] : []);
  }
  if (kind === 'command-output') {
    const sgr = scanSgr(text);
    const list = [...(sgr.appliedSgr ? ['sgr-style'] : []), ...(text.includes('\t') ? ['tab-stop'] : [])];
    const map: SourceRange[] = [];
    let pos = 0;
    for (const [s, e] of [...sgr.sequences, [text.length, text.length] as const]) {
      if (s > pos) map.push({ start: pos, end: s, kind: 'text', node: 'b0', field: 'text' });
      if (e > s) map.push({ start: s, end: e, kind: 'syntax', node: 'b0' });
      pos = e;
    }
    return mk([{ kind: 'code-block', text: sgr.segments.map((s) => s.text).join(''), tabWidth: tw, sgrSegments: sgr.segments }], list, false, map);
  }
  if (kind === 'tool-call') {
    // Tool-call blocks come from the tool-call fields and JSON re-indentation, not from `text` in order: one coarse range.
    const [tc, coarse] = [options?.toolCall, [{ start: 0, end: text.length, kind: 'text' as const }]];
    if (tc?.toolName) {
      const blocks: BlockNode[] = [{ kind: 'p', children: [{ kind: 'strong', children: [{ kind: 'text', text: renderStringWithMarkers(tc.toolName) }] }] }];
      if (tc.argumentsJson !== undefined) {
        const ind = formatPreservingJson(tc.argumentsJson);
        if (ind.appliedIndent) tr.add('json-indent');
        blocks.push({ kind: 'code-block', info: 'arguments', text: ind.formatted, tabWidth: tw });
      }
      if (tc.commandLine !== undefined) blocks.push({ kind: 'code-block', info: 'command', text: renderStringWithMarkers(tc.commandLine), tabWidth: tw });
      if (tc.resultText !== undefined) blocks.push({ kind: 'code-block', info: 'result', text: renderStringWithMarkers(tc.resultText), tabWidth: tw });
      return mk(blocks, [...tr], false, coarse);
    }
    const ind = formatPreservingJson(tc?.rawJson ?? text);
    return mk([{ kind: 'code-block', text: ind.formatted, tabWidth: tw }], ind.appliedIndent ? ['json-indent'] : [], false, coarse);
  }
  const marked = renderStringWithMarkers(text);
  if (kind !== 'message') return mk([{ kind: 'code-block', text: marked, tabWidth: tw }], marked.includes('\t') ? ['tab-stop'] : []);
  tr.add('markdown');
  const lines = marked.split('\n');
  const reason = `Markdown nesting exceeded ${MAX_MARKDOWN_NESTING_DEPTH} levels; rendered as plain code block.`;
  const fallback = (): ContentAst => mk([{ kind: 'code-block', text: marked, tabWidth: tw, reason }], [...tr], true);
  if (lines.some((l) => (l.match(/^[ \t>]*/)?.[0].split('>').length ?? 1) - 1 > MAX_MARKDOWN_NESTING_DEPTH)) return fallback();
  const [lns, sp] = [[] as Ln[], { text: [], own: [] } as Spans];
  for (let [k, o] = [0, 0]; k < lines.length; k += 1) {
    const s = lines[k] ?? '';
    lns.push({ s, o, nl: k < lines.length - 1 ? o + s.length : -1 });
    o += s.length + 1;
  }
  try {
    const blocks = parseMarkdownBlocks(lns, tw, tr, sp, 'b', 0);
    return mk(blocks, [...tr], false, buildSourceMap(text, marked, sp));
  } catch (err) {
    if (err instanceof DepthLimitError) return fallback();
    throw err;
  }
}
