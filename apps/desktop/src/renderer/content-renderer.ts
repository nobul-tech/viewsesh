// Pure TypeScript React element builder over the allow-listed hostile-text AST with zero HTML sinks (REQ-UI-006, 007, 024, 057..061, 091..101, 119, REQ-SEC-011).
import { HTML_ALLOWLIST_TAGS } from '@viewsesh/core/render';
import { createElement as el, Fragment, type ReactElement, type ReactNode } from 'react';
import * as ast from './content-ast.ts';
import { decodeRecordBytes } from './render-value.ts';

/** Allow-listed element tag names shared directly with `@viewsesh/core/render` (REQ-UI-007, 057). */
export const RENDERER_ALLOWLIST_TAGS: ReadonlySet<string> = HTML_ALLOWLIST_TAGS;
/** Fixed attribute allow-list emitted by the content renderer; transcript text supplies zero attributes (REQ-UI-091). */
export const RENDERER_ALLOWED_ATTRS: ReadonlySet<string> = new Set(
  'class style lang tabindex aria-label data-render-mode data-code-info data-code-reason data-tab-width data-line-count data-max-cols data-cut-left data-cut-right data-link-inert data-hidden-bytes data-hidden-lines'.split(
    ' ',
  ),
);
export type ContentRendererProps = Readonly<{ bytes: Uint8Array; kind?: ast.ContentRenderKind; mode?: 'formatted' | 'raw'; tabWidth?: number }> &
  Readonly<{ jsonUnescape?: boolean; toolCall?: ast.ToolCallFields; hiddenBytes?: number; hiddenLines?: number }> &
  Readonly<{ viewportColumns?: number; codeScrollCol?: number; windowedReason?: string }>;

const renderInline = (nodes: readonly ast.InlineNode[], pfx: string): ReactNode[] =>
  nodes.map((n, idx) => {
    const key = `${pfx}-i${idx}`;
    if (n.kind === 'text') return n.text;
    if (n.kind === 'br') return el('br', { key });
    if (n.kind === 'code') return el('code', { key, className: 'vs-inline-code' }, n.text);
    if (n.kind === 'link-inert') {
      const lead = n.isImage ? `image: ${n.label} ` : n.label !== n.target ? `${n.label} ` : '';
      return el('span', { key, className: 'vs-link-inert', 'data-link-inert': 'true' }, lead, el('code', null, n.target));
    }
    return el(n.kind, { key }, ...renderInline(n.children, key));
  });

function renderBlock(block: ast.BlockNode, key: string, opts?: Readonly<{ viewportColumns?: number; codeScrollCol?: number }>): ReactElement {
  if (block.kind === 'hr') return el('hr', { key, className: 'vs-hr' });
  if (block.kind === 'p') return el('p', { key, lang: '' }, ...renderInline(block.children, key));
  if (block.kind === 'heading') return el(`h${block.level}`, { key, lang: '' }, ...renderInline(block.children, key));
  if (block.kind === 'blockquote')
    return el('blockquote', { key, className: 'vs-blockquote', lang: '' }, ...block.children.map((c, j) => renderBlock(c, `${key}-q${j}`, opts)));
  if (block.kind === 'list') {
    const items = block.items.map((it, j) => el('li', { key: `${key}-li${j}` }, `${it.marker} `, ...renderInline(it.children, `${key}-li${j}`)));
    return el(block.ordered ? 'ol' : 'ul', { key, className: 'vs-list', lang: '' }, ...items);
  }
  if (block.kind === 'table') {
    const st = (c: number) => (block.align[c] ? { textAlign: block.align[c] ?? undefined } : undefined);
    const ths = block.head.map((h, c) => el('th', { key: `${key}-h${c}`, style: st(c) }, ...renderInline(h, `${key}-h${c}`)));
    const trs = block.rows.map((r, ri) =>
      el(
        'tr',
        { key: `${key}-r${ri}` },
        ...r.map((cell, ci) => el('td', { key: `${key}-d${ri}-${ci}`, style: st(ci) }, ...renderInline(cell, `${key}-d${ri}-${ci}`))),
      ),
    );
    return el('table', { key, className: 'vs-table', lang: '' }, el('thead', null, el('tr', null, ...ths)), el('tbody', null, ...trs));
  }
  const [m, vp, sc] = [ast.computeCodeBlockColumns(block.text, block.tabWidth), opts?.viewportColumns ?? 0, Math.max(0, opts?.codeScrollCol ?? 0)];
  const over = vp > 0 && m.maxColumns > vp;
  const [cutL, cutR] = [over ? Math.min(sc, m.maxColumns) : 0, over ? Math.max(0, m.maxColumns - (sc + vp)) : 0];
  const body: ReactNode[] = block.sgrSegments
    ? block.sgrSegments.map((s, si) => (s.classes.length > 0 ? el('span', { key: `${key}-s${si}`, className: s.classes.join(' ') }, s.text) : s.text))
    : [block.text];
  const baseAttrs = {
    key: `${key}-pre`,
    className: 'vs-code-block',
    lang: '',
    tabIndex: over ? 0 : undefined,
    'aria-label': `Code block, ${m.lineCount} lines`,
  };
  const dataAttrs = { 'data-tab-width': String(block.tabWidth), 'data-line-count': String(m.lineCount), 'data-max-cols': String(m.maxColumns) };
  const cutAttrs = { 'data-cut-left': cutL > 0 ? String(cutL) : undefined, 'data-cut-right': cutR > 0 ? String(cutR) : undefined };
  const style = { whiteSpace: 'pre' as const, tabSize: block.tabWidth, overflowX: over ? ('auto' as const) : undefined };
  const parts: ReactElement[] = [
    ...(block.info ? [el('p', { key: `${key}-info`, className: 'vs-code-info', 'data-code-info': 'true' }, el('code', null, block.info))] : []),
    ...(block.reason ? [el('p', { key: `${key}-rsn`, className: 'vs-code-reason', 'data-code-reason': 'true' }, block.reason)] : []),
    ...(cutL > 0 ? [el('span', { key: `${key}-cl`, className: 'vs-code-cut-marker', 'data-cut-left': String(cutL) }, `+${cutL} cols left`)] : []),
    el('pre', { ...baseAttrs, ...dataAttrs, ...cutAttrs, style }, el('code', null, ...body)),
    ...(cutR > 0 ? [el('span', { key: `${key}-cr`, className: 'vs-code-cut-marker', 'data-cut-right': String(cutR) }, `+${cutR} cols right`)] : []),
  ];
  return parts.length === 1 ? (parts[0] as ReactElement) : el(Fragment, { key }, ...parts);
}

/** Converts a parsed `ContentAst` into React elements restricted strictly to `HTML_ALLOWLIST_TAGS` and fixed attributes (REQ-UI-007, 057, 091, REQ-SEC-011). @pre `tree` is from `parseContentAst`. @post Emits allow-listed elements with zero HTML sinks. @undefinedBehaviour None. */
export const renderContentAst = (tree: ast.ContentAst, options?: Readonly<{ viewportColumns?: number; codeScrollCol?: number }>): readonly ReactElement[] =>
  tree.blocks.map((block, i) => renderBlock(block, `b${i}`, options));

/** Renders stored transcript record bytes through the allow-listed React element builder (REQ-UI-006, 007, 024, 057..061, 091..101, 119, REQ-SEC-011). @pre `props.bytes` holds raw stored bytes. @post Emits only `HTML_ALLOWLIST_TAGS` elements with inert HTML/links/images, uncoloured code blocks, and optional REQ-UI-006 hidden-size marker. @undefinedBehaviour None. */
export function ContentRenderer(props: ContentRendererProps): ReactElement {
  const [mode, kind, hb, hl] = [props.mode ?? 'formatted', props.kind ?? 'message', props.hiddenBytes ?? 0, props.hiddenLines ?? 0];
  const { text } = decodeRecordBytes(props.bytes, { jsonUnescape: props.jsonUnescape, preserveEsc: kind === 'command-output' && mode === 'formatted' });
  const parseOpts = { kind, tabWidth: props.tabWidth, toolCall: props.toolCall, rawMode: mode === 'raw', windowedReason: props.windowedReason };
  const nodes = [...renderContentAst(ast.parseContentAst(text, parseOpts), { viewportColumns: props.viewportColumns, codeScrollCol: props.codeScrollCol })];
  if (hb > 0 || hl > 0) {
    const hAttrs = { key: 'hidden', className: 'vs-hidden-marker', 'data-hidden-bytes': String(hb), 'data-hidden-lines': String(hl) };
    nodes.push(el('p', hAttrs, `[not shown: ${hb} bytes, ${hl} lines]`));
  }
  return el(Fragment, null, ...nodes);
}
