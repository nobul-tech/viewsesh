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
export type SourceRange = Readonly<{ start: number; end: number; kind: 'text' | 'syntax' }>;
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
  const segments: SgrSegment[] = [];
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
  return { segments, appliedSgr, hasMarkers };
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

function parseInline(line: string, tr: Set<string>): InlineNode[] {
  const out: InlineNode[] = [];
  for (let i = 0; i < line.length; ) {
    const [ch, n2] = [line[i] ?? '', line.slice(i, i + 2)];
    const mk = ch === '[' ? MARKER_RE.exec(line.slice(i)) : null;
    if (mk) [out[out.length], i] = [{ kind: 'text', text: mk[0] }, i + mk[0].length];
    else if (n2 === '![' && MARKER_RE.test(line.slice(i + 1))) [out[out.length], i] = [{ kind: 'text', text: '!' }, i + 1];
    else if (ch === '`') {
      const tk = /^`+/.exec(line.slice(i))?.[0] ?? '`';
      const cl = line.indexOf(tk, i + tk.length);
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
        [out[out.length], i] = [{ kind: 'link-inert', isImage, label: line.slice(lb + 1, rb), target: line.slice(rb + 2, rp) }, rp + 1];
      } else [out[out.length], i] = [{ kind: 'text', text: ch }, i + 1];
    } else if (ch === '<' && line.indexOf('>', i + 1) !== -1) {
      const gt = line.indexOf('>', i + 1);
      const inner = line.slice(i + 1, gt);
      const isUrl = URL_SCHEMES.some((sc) => inner.toLowerCase().startsWith(sc));
      tr.add(isUrl ? 'link-inert' : 'html-as-text');
      const node: InlineNode = isUrl ? { kind: 'link-inert', isImage: false, label: inner, target: inner } : { kind: 'code', text: line.slice(i, gt + 1) };
      [out[out.length], i] = [node, gt + 1];
    } else if ((n2 === '**' || n2 === '~~') && line.indexOf(n2, i + 2) !== -1) {
      const cl = line.indexOf(n2, i + 2);
      [out[out.length], i] = [{ kind: ch === '*' ? 'strong' : 'del', children: parseInline(line.slice(i + 2, cl), tr) }, cl + 2];
    } else if (ch === '*' && line[i + 1] !== '*' && line.indexOf('*', i + 1) !== -1) {
      const cl = line.indexOf('*', i + 1);
      [out[out.length], i] = [{ kind: 'em', children: parseInline(line.slice(i + 1, cl), tr) }, cl + 1];
    } else if (URL_SCHEMES.some((sc) => line.slice(i, i + sc.length).toLowerCase() === sc)) {
      let e = i;
      while (e < line.length && !' \t<>()[]"\'`'.includes(line[e] ?? '')) e += 1;
      tr.add('link-inert');
      [out[out.length], i] = [{ kind: 'link-inert', isImage: false, label: line.slice(i, e), target: line.slice(i, e) }, e];
    } else {
      let nx = i + 1;
      while (nx < line.length && !'`![<*~'.includes(line[nx] ?? '') && !URL_SCHEMES.some((sc) => line.slice(nx, nx + sc.length).toLowerCase() === sc)) nx += 1;
      [out[out.length], i] = [{ kind: 'text', text: line.slice(i, nx) }, nx];
    }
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

function parseMarkdownBlocks(lines: readonly string[], tw: number, tr: Set<string>, depth = 0): BlockNode[] {
  if (depth > MAX_MARKDOWN_NESTING_DEPTH) throw new DepthLimitError();
  const blocks: BlockNode[] = [];
  for (let i = 0; i < lines.length; i += 1) {
    const [line, trimmed] = [lines[i] ?? '', (lines[i] ?? '').trim()];
    if (!trimmed) continue;
    if (line.startsWith('    ') || line.startsWith('\t')) {
      const body: string[] = [];
      for (; i < lines.length && ((lines[i] ?? '').startsWith('    ') || (lines[i] ?? '').startsWith('\t') || !(lines[i] ?? '').trim()); i += 1) {
        const cur = lines[i] ?? '';
        body.push(cur.startsWith('\t') ? cur.slice(1) : cur.startsWith('    ') ? cur.slice(4) : '');
      }
      i -= 1;
      while (body.at(-1) === '') body.pop();
      const txt = body.join('\n');
      if (txt.includes('\t')) tr.add('tab-stop');
      blocks.push({ kind: 'code-block', text: txt, tabWidth: tw });
      continue;
    }
    const [fm, hm, tagM] = [/^(`{3,}|~{3,})(.*)$/.exec(trimmed), /^(#{1,6}) (.*)$/.exec(trimmed), /^<([a-z][a-z0-9-]{0,31})(?=[\s/>]|$)/i.exec(trimmed)];
    if (fm) {
      const [fence, info, body] = [fm[1] ?? '```', (fm[2] ?? '').trim(), [] as string[]];
      let j = i + 1;
      for (; j < lines.length && !((lines[j] ?? '').trim().length >= fence.length && [...(lines[j] ?? '').trim()].every((c) => c === fence[0])); j += 1)
        body.push(lines[j] ?? '');
      const txt = body.join('\n');
      if (txt.includes('\t')) tr.add('tab-stop');
      [blocks[blocks.length], i] = [{ kind: 'code-block', info: info || undefined, text: txt, tabWidth: tw }, j];
    } else if (trimmed.startsWith('<!--') || trimmed.startsWith('<!') || trimmed.startsWith('<?') || /^<\/?[a-z][a-z0-9-]{0,31}(?:[\s/>]|$)/i.test(trimmed)) {
      tr.add('html-as-text');
      const [chunk, tag] = [[line], (tagM?.[1] ?? '').toLowerCase()];
      const close = trimmed.startsWith('<!--') ? '-->' : tag && !VOID_HTML.has(tag) && !trimmed.endsWith('/>') ? `</${tag}>` : '';
      if (close && !trimmed.toLowerCase().includes(close)) {
        while (i + 1 < lines.length && (lines[i + 1] ?? '').trim() !== '') {
          chunk.push(lines[++i] ?? '');
          if ((lines[i] ?? '').toLowerCase().includes(close)) break;
        }
      }
      blocks.push({ kind: 'code-block', text: chunk.join('\n'), tabWidth: tw });
    } else if (trimmed === '---' || trimmed === '***' || trimmed === '___') blocks.push({ kind: 'hr' });
    else if (trimmed.startsWith('>')) {
      const inner: string[] = [];
      for (; i < lines.length && (lines[i] ?? '').trim().startsWith('>'); i += 1) inner.push((lines[i] ?? '').trim().replace(/^>[ \t]?/, ''));
      [blocks[blocks.length], i] = [{ kind: 'blockquote', children: parseMarkdownBlocks(inner, tw, tr, depth + 1) }, i - 1];
    } else if (hm)
      blocks.push({ kind: 'heading', level: Math.min(6, Math.max(1, hm[1]?.length ?? 1)) as 1 | 2 | 3 | 4 | 5 | 6, children: parseInline(hm[2] ?? '', tr) });
    else if (line.includes('|') && i + 1 < lines.length && parseTableAlign((lines[i + 1] ?? '').trim()) !== null) {
      const align = parseTableAlign((lines[++i] ?? '').trim()) ?? [];
      const splitRow = (r: string) => splitCells(r).map((c) => parseInline(c, tr));
      const [head, rows] = [splitRow(line), [] as (readonly InlineNode[])[][]];
      while (i + 1 < lines.length && (lines[i + 1] ?? '').includes('|') && (lines[i + 1] ?? '').trim() !== '') rows.push(splitRow(lines[++i] ?? ''));
      blocks.push({ kind: 'table', align, head, rows });
    } else if (/^(?:[-*+]|(\d+)\.)[ \t]+/.test(trimmed)) {
      const [ordered, items] = [/^\d+\./.test(trimmed), [] as { marker: string; children: readonly InlineNode[] }[]];
      for (; i < lines.length; i += 1) {
        const lm = (ordered ? /^(\d+\.)[ \t]+(.*)$/ : /^([-*+])[ \t]+(.*)$/).exec((lines[i] ?? '').trim());
        if (!lm) {
          i -= 1;
          break;
        }
        const tm = /^(\[[ xX]\])[ \t]+(.*)$/.exec(lm[2] ?? '');
        items.push({ marker: tm ? `${lm[1]} ${tm[1]}` : (lm[1] ?? '-'), children: parseInline(tm ? (tm[2] ?? '') : (lm[2] ?? ''), tr) });
      }
      blocks.push({ kind: 'list', ordered, items });
    } else blocks.push({ kind: 'p', children: parseInline(line, tr) });
  }
  return blocks;
}

/** Parses decoded hostile transcript text into a strictly allow-listed AST with source map and transformations (REQ-UI-007, 057..061, 091..101). @pre `text` is decoded transcript text. @post Returns an AST with only allow-listed structures, falling back to a single code block past 32 nesting levels. @undefinedBehaviour None. */
export function parseContentAst(
  text: string,
  options?: Readonly<{ kind?: ContentRenderKind; tabWidth?: number; toolCall?: ToolCallFields; rawMode?: boolean; windowedReason?: string }>,
): ContentAst {
  const tw = options?.tabWidth && Number.isInteger(options.tabWidth) && options.tabWidth > 0 ? options.tabWidth : DEFAULT_TAB_WIDTH;
  const [kind, tr, sourceMap] = [options?.kind ?? 'message', new Set<string>(), [{ start: 0, end: text.length, kind: 'text' as const }]];
  const mk = (blocks: readonly BlockNode[], transformations: readonly string[], maxDepthExceeded = false): ContentAst => {
    return { blocks, transformations, maxDepthExceeded, sourceMap };
  };
  if (options?.rawMode === true || options?.windowedReason !== undefined) {
    const marked = renderStringWithMarkers(text);
    return mk([{ kind: 'code-block', text: marked, tabWidth: tw, reason: options.windowedReason }], marked.includes('\t') ? ['tab-stop'] : []);
  }
  if (kind === 'command-output') {
    const sgr = parseCommandOutputSgr(text);
    const list = [...(sgr.appliedSgr ? ['sgr-style'] : []), ...(text.includes('\t') ? ['tab-stop'] : [])];
    return mk([{ kind: 'code-block', text: sgr.segments.map((s) => s.text).join(''), tabWidth: tw, sgrSegments: sgr.segments }], list);
  }
  if (kind === 'tool-call') {
    const tc = options?.toolCall;
    if (tc?.toolName) {
      const blocks: BlockNode[] = [{ kind: 'p', children: [{ kind: 'strong', children: [{ kind: 'text', text: renderStringWithMarkers(tc.toolName) }] }] }];
      if (tc.argumentsJson !== undefined) {
        const ind = formatPreservingJson(tc.argumentsJson);
        if (ind.appliedIndent) tr.add('json-indent');
        blocks.push({ kind: 'code-block', info: 'arguments', text: ind.formatted, tabWidth: tw });
      }
      if (tc.commandLine !== undefined) blocks.push({ kind: 'code-block', info: 'command', text: renderStringWithMarkers(tc.commandLine), tabWidth: tw });
      if (tc.resultText !== undefined) blocks.push({ kind: 'code-block', info: 'result', text: renderStringWithMarkers(tc.resultText), tabWidth: tw });
      return mk(blocks, [...tr]);
    }
    const ind = formatPreservingJson(tc?.rawJson ?? text);
    return mk([{ kind: 'code-block', text: ind.formatted, tabWidth: tw }], ind.appliedIndent ? ['json-indent'] : []);
  }
  const marked = renderStringWithMarkers(text);
  if (kind !== 'message') return mk([{ kind: 'code-block', text: marked, tabWidth: tw }], marked.includes('\t') ? ['tab-stop'] : []);
  tr.add('markdown');
  const lines = marked.split('\n');
  const reason = `Markdown nesting exceeded ${MAX_MARKDOWN_NESTING_DEPTH} levels; rendered as plain code block.`;
  const fallback = (): ContentAst => mk([{ kind: 'code-block', text: marked, tabWidth: tw, reason }], [...tr], true);
  if (lines.some((l) => (l.match(/^[ \t>]*/)?.[0].split('>').length ?? 1) - 1 > MAX_MARKDOWN_NESTING_DEPTH)) return fallback();
  try {
    return mk(parseMarkdownBlocks(lines, tw, tr, 0), [...tr]);
  } catch (err) {
    if (err instanceof DepthLimitError) return fallback();
    throw err;
  }
}
