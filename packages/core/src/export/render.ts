/** Verbatim RFC-0002 REQ-PRV-027 attestation statement without admissibility or forensic-soundness claims (D7141-038, P8). */
export const EXPORT_ATTESTATION_STATEMENT =
  'viewsesh attests that these bytes match the hashes it recorded at ingest. That shows no change since ingest only when checked against a copy of those hashes kept outside the library. It attests nothing about the bytes before ingest, and does not check that a rendered page matches its data.';
/** Canonical Markdown export method identifier matching `docs/methodology.md` (REQ-EXP-212, REQ-EXP-219). */
export const MARKDOWN_EXPORT_METHOD = 'markdown-export-v1';
/** Content renderer version identifier bumped when parser, allow-list, or link tables change (REQ-EXP-224). */
export const CONTENT_RENDERER_VERSION = '1';
const L =
  'bash c cpp csharp css diff go html ini java javascript js json jsonc jsx kotlin lua markdown md php powershell ps1 py python ruby rust scss sh shell sql swift text toml ts tsx typescript xml yaml yml zsh';
/** Closed fence language allow-list fixed in `docs/methodology.md` ("Markdown export", REQ-SEC-264, D7141-091). */
export const MARKDOWN_ALLOWED_LANGUAGES: ReadonlySet<string> = new Set(L.split(' '));
/** Text renderer transformation registry IDs documented in `docs/methodology.md` (REQ-UI-028, REQ-UI-103). */
export const TEXT_RENDERER_TRANSFORMATIONS: readonly string[] = ['json-unescape', 'code-point-marker', 'invalid-byte-marker'];
/** Content renderer transformation registry IDs documented in `docs/methodology.md` (REQ-UI-028, REQ-UI-103). */
export const CONTENT_RENDERER_TRANSFORMATIONS: readonly string[] =
  'markdown html-as-text link-inert tab-stop pdf-line-continuation sgr-style json-indent'.split(' ');
/** Allow-listed HTML elements built by the hostile-text content renderer (REQ-UI-007, REQ-UI-057, D7141-072). */
export const HTML_ALLOWLIST_TAGS: ReadonlySet<string> = new Set(
  'p h1 h2 h3 h4 h5 h6 blockquote ul ol li pre code hr table thead tbody tr th td em strong del br span'.split(' '),
);
/** Result of decoding raw bytes into text with visible markers for invalid UTF-8 and control/invisible/bidi code points. */
export type RenderedBytesResult = Readonly<{ text: string; validUtf8: boolean; markedRuns: number }>;

const [CF_RE, ZS_RE, PUNCT] = [/\p{Cf}/u, /\p{Zs}/u, new Set('!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~')];
const SCHEMES = ['http://', 'https://', 'ftp://', 'mailto:', 'javascript:', 'data:', 'file:'];
const HTML_MAP: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const ESC_CTRL: Record<string, string> = { b: '\\u0008', f: '\\u000c', r: '\\u000d' };
const hexCp = (cp: number): string => `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`;
const mapLines = (s: string, fn: (l: string) => string): string => s.split('\n').map(fn).join('\n');
const maxTicks = (s: string): number => {
  let [best, cur] = [0, 0];
  for (let i = 0; i < s.length; i += 1) [cur, best] = s[i] === '`' ? [cur + 1, Math.max(best, cur + 1)] : [0, best];
  return best;
};
const expandTabs = (line: string, w: number): string => {
  let [out, col] = ['', 0];
  for (const ch of line) [out, col] = ch === '\t' ? [out + ' '.repeat(w - (col % w)), col + (w - (col % w))] : [out + ch, col + 1];
  return out;
};
function makeMarkerBuf() {
  const out: string[] = [];
  let [runs, rk, rn, rs, re]: [number, string, number, number | undefined, number | undefined] = [0, '', 0, undefined, undefined];
  const flushRun = (): void => {
    if (!rn) return;
    out.push(rn === 1 ? `[${rk}]` : re !== undefined ? `[${rk} x${rn} bytes ${rs}..${re}]` : `[${rk} x${rn}]`);
    [runs, rk, rn] = [runs + 1, '', 0];
  };
  const add = (k: string | null, v: string | number, e?: number): void => {
    if (k !== null && rn > 0 && rk === k) [rn, re] = [rn + 1, e];
    else {
      flushRun();
      if (k === null) out.push(String(v));
      else [rk, rn, rs, re] = [k, 1, typeof v === 'number' ? v : undefined, e];
    }
  };
  const done = (): { text: string; markedRuns: number } => {
    flushRun();
    return { text: out.join(''), markedRuns: runs };
  };
  return { add, done };
}
/** Tests whether a Unicode code point must be shown as a visible marker under RFC-0001 REQ-UI-026 (REQ-SEC-254).
 * @pre `cp` is an integer code point (`0 <= cp <= 0x10ffff`).
 * @post Returns `true` for Cc (except U+0009, U+000A), Cf, unpaired surrogates, bidi/invisible/tag/variation-selector ranges, and Zs other than U+0020.
 * @undefinedBehaviour Returns `false` for out-of-range or non-integer values without throwing. */
export function isMarkedCodePoint(cp: number): boolean {
  if (!Number.isInteger(cp) || cp < 0 || cp > 0x10ffff || cp === 0x09 || cp === 0x0a || cp === 0x20) return false;
  if (cp <= 0x1f || (cp >= 0x7f && cp <= 0x9f) || (cp >= 0xd800 && cp <= 0xdfff) || (cp >= 0x200b && cp <= 0x200d)) return true;
  if ((cp >= 0x2028 && cp <= 0x202e) || (cp >= 0x2066 && cp <= 0x2069) || cp === 0xfeff || cp === 0x115f || cp === 0x1160) return true;
  if (cp === 0x3164 || cp === 0xffa0 || (cp >= 0xfe00 && cp <= 0xfe0f) || (cp >= 0xe0000 && cp <= 0xe007f) || (cp >= 0xe0100 && cp <= 0xe01ef)) return true;
  return CF_RE.test(String.fromCodePoint(cp)) || ZS_RE.test(String.fromCodePoint(cp));
}
/** Decodes raw bytes strictly as UTF-8, surfacing invalid bytes and REQ-UI-026 code points as collapsed markers without ever emitting U+FFFD (REQ-UI-026, REQ-UI-027, REQ-UI-051, REQ-SEC-254).
 * @pre `bytes` is a `Uint8Array` of raw stored record bytes.
 * @post Returns valid UTF-8 text where invalid bytes and REQ-UI-026 code points appear as collapsed markers and leaves `bytes` unmutated.
 * @undefinedBehaviour None. */
export function renderBytesWithMarkers(bytes: Uint8Array): RenderedBytesResult {
  const [buf, u] = [makeMarkerBuf(), (i: number) => (bytes[i] ?? 0) & 0x3f];
  const cont = (i: number): boolean => i < bytes.length && ((bytes[i] ?? 0) & 0xc0) === 0x80;
  let [validUtf8, i] = [true, 0];
  while (i < bytes.length) {
    const b0 = bytes[i] ?? 0;
    let [cp, len] = [-1, 1];
    if (b0 < 0x80) cp = b0;
    else if (b0 >= 0xc2 && b0 <= 0xdf && cont(i + 1)) [cp, len] = [((b0 & 0x1f) << 6) | u(i + 1), 2];
    else if (b0 >= 0xe0 && b0 <= 0xef && cont(i + 1) && cont(i + 2)) {
      const v = ((b0 & 0x0f) << 12) | (u(i + 1) << 6) | u(i + 2);
      if (v >= 0x800 && (v < 0xd800 || v > 0xdfff)) [cp, len] = [v, 3];
    } else if (b0 >= 0xf0 && b0 <= 0xf4 && cont(i + 1) && cont(i + 2) && cont(i + 3)) {
      const v = ((b0 & 0x07) << 18) | (u(i + 1) << 12) | (u(i + 2) << 6) | u(i + 3);
      if (v >= 0x10000 && v <= 0x10ffff) [cp, len] = [v, 4];
    }
    const mk = cp < 0 ? `0x${b0.toString(16).toUpperCase().padStart(2, '0')}` : isMarkedCodePoint(cp) ? hexCp(cp) : null;
    buf.add(mk, mk ? i : String.fromCodePoint(cp), i + (cp < 0 ? 1 : len));
    [validUtf8, i] = [validUtf8 && cp >= 0, i + (cp < 0 ? 1 : len)];
  }
  return { ...buf.done(), validUtf8 };
}
/** Replaces every REQ-UI-026 code point and unpaired surrogate in a string with collapsed visible markers (REQ-UI-026, REQ-UI-051, REQ-SEC-254).
 * @pre `text` is a JavaScript string.
 * @post Returns valid UTF-8/UTF-16 text holding zero REQ-UI-026 code points and zero unpaired surrogates.
 * @undefinedBehaviour None. */
export function renderStringWithMarkers(text: string): string {
  const buf = makeMarkerBuf();
  let bOff = 0;
  for (let i = 0; i < text.length; ) {
    const cp = text.codePointAt(i) ?? 0;
    const bl = cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
    const mk = isMarkedCodePoint(cp) ? hexCp(cp) : null;
    buf.add(mk, mk ? bOff : String.fromCodePoint(cp), bOff + bl);
    [i, bOff] = [i + (cp > 0xffff ? 2 : 1), bOff + bl];
  }
  return buf.done().text;
}
/** Serializes a value to JSON while escaping `<`, `>`, `&`, U+2028, U+2029, and every REQ-UI-026 code point (including `\b`, `\f`, `\r`) as `\uXXXX` (REQ-EXP-006, REQ-SEC-255).
 * @pre `value` is JSON-serializable.
 * @post Returns valid JSON containing zero literal `<`, `>`, `&`, U+2028, U+2029, or REQ-UI-026 characters; `JSON.parse` restores the exact value.
 * @undefinedBehaviour Throws `TypeError` on circular objects or BigInt values, matching `JSON.stringify`. */
export function escapeExportJson(value: unknown): string {
  const [raw, out, esc] = [JSON.stringify(value) ?? 'null', [] as string[], (u: number) => `\\u${u.toString(16).padStart(4, '0')}`];
  for (let i = 0; i < raw.length; ) {
    const [cp, cu] = [raw.codePointAt(i) ?? 0, raw.charCodeAt(i)];
    const step = cp > 0xffff ? 2 : 1;
    if (cu === 0x5c && i + 1 < raw.length) [out[out.length], i] = [ESC_CTRL[raw[i + 1] ?? ''] ?? `\\${raw[i + 1] ?? ''}`, i + 2];
    else if (cu === 0x3c || cu === 0x3e || cu === 0x26 || isMarkedCodePoint(cp))
      [out[out.length], i] = [step === 2 ? esc(cu) + esc(raw.charCodeAt(i + 1)) : esc(cu), i + step];
    else [out[out.length], i] = [raw.slice(i, i + step), i + step];
  }
  return out.join('');
}
/** Marks REQ-UI-026 code points and escapes HTML special characters (`&`, `<`, `>`, `"`, `'`) for safe text insertion (REQ-EXP-006, REQ-UI-091).
 * @pre `text` is a JavaScript string.
 * @post Returns HTML-safe text with zero unescaped HTML syntax characters or REQ-UI-026 code points.
 * @undefinedBehaviour None. */
export const escapeHtml = (text: string): string => [...renderStringWithMarkers(text)].map((c) => HTML_MAP[c] ?? c).join('');
/** Formats a transcript value as a padded CommonMark code span whose delimiter exceeds any inner backtick run and renders LF/empty/all-space values as markers (REQ-SEC-252).
 * @pre `value` is a JavaScript string.
 * @post Returns a single-line padded code span (`delim + ' ' + body + ' ' + delim`) with zero newlines or REQ-UI-026 code points.
 * @undefinedBehaviour None. */
export function formatCodeSpan(value: string): string {
  const r = renderStringWithMarkers(value).replaceAll('\n', '[U+000A]');
  const body = !r ? '[empty]' : /^ +$/.test(r) ? `[U+0020 x${r.length}]` : r;
  return `${'`'.repeat(maxTicks(body) + 1)} ${body} ${'`'.repeat(maxTicks(body) + 1)}`;
}
/** Formats a code/HTML/command block as an uncoloured fenced Markdown block with fence longer than any inner run, tab expansion, and closed-language allow-list enforcement (REQ-SEC-252, REQ-SEC-264, D7141-091).
 * @pre `value` is a string; `tabWidth` (optional) is a positive integer (default 8).
 * @post Emits an uncoloured fenced block whose info string is on `MARKDOWN_ALLOWED_LANGUAGES` (else `text` with an escaped label above) and expands tabs to spaces.
 * @undefinedBehaviour Non-positive `tabWidth` falls back to 8. */
export function formatFencedBlock(value: string, rawInfo?: string, tabWidth = 8): string {
  const body = mapLines(renderStringWithMarkers(value), (l) => expandTabs(l, Number.isInteger(tabWidth) && tabWidth > 0 ? tabWidth : 8));
  const [fence, info] = ['`'.repeat(Math.max(3, maxTicks(body) + 1)), (rawInfo ?? '').trim()];
  const word = info.split(/\s+/)[0]?.toLowerCase() ?? '';
  const [lang, pre] = word && MARKDOWN_ALLOWED_LANGUAGES.has(word) ? [word, ''] : ['text', word ? `language: ${formatCodeSpan(info)}\n` : ''];
  return `${pre}${fence}${lang}\n${body}\n${fence}`;
}
function isLinkable(tok: string): boolean {
  const low = tok.toLowerCase();
  if (SCHEMES.some((s) => low.startsWith(s)) || (low.startsWith('www.') && low.length > 5 && low.includes('.', 4))) return true;
  const [at, body, digits] = [
    low.indexOf('@'),
    low.startsWith('//') ? low.slice(2) : low,
    (x: string) => x.length > 0 && [...x].every((c) => c >= '0' && c <= '9'),
  ];
  if (at > 0 && at < low.length - 3 && !low.includes('@', at + 1) && low.indexOf('.', at + 2) > at + 2) return true;
  const h0 = body.split(/[/?#]/, 1)[0] ?? '';
  const ci = h0.indexOf(':');
  const host = ci > 0 && digits(h0.slice(ci + 1)) ? h0.slice(0, ci) : h0;
  const [p, tld] = [host.split('.'), host.split('.').at(-1) ?? ''];
  const isHost = (x: string) =>
    x.length > 0 && !x.startsWith('-') && !x.endsWith('-') && [...x].every((c) => (c >= 'a' && c <= 'z') || (c >= '0' && c <= '9') || c === '-');
  const okTld = /^(?:[a-z]{2,24}|xn--[a-z0-9]{2,})$/.test(tld);
  return (p.length === 4 && p.every((x) => digits(x) && x.length <= 3 && Number(x) <= 255)) || (p.length >= 2 && p.every(isHost) && okTld);
}
const isTokSplit = (s: string, i: number): boolean => {
  const c = s[i] ?? '';
  if ('()[]{}"\'<>,;=+|\\'.includes(c)) return true;
  if (!PUNCT.has(c)) return false;
  const rest = s.slice(i + 1).toLowerCase();
  return rest.startsWith('www.') || SCHEMES.some((sc) => rest.startsWith(sc));
};
/** Escapes ASCII punctuation and wraps linkable substrings (URLs, emails, IPs, bare domains, protocol-relative, punycode) in padded code spans for inert Markdown text (REQ-SEC-254, REQ-SEC-264).
 * @pre `text` is a JavaScript string.
 * @post Returns linear-time escaped Markdown text containing zero active links, HTML, or REQ-UI-026 code points.
 * @undefinedBehaviour None. */
export function escapeMarkdownText(text: string): string {
  const [s, out, esc] = [renderStringWithMarkers(text), [] as string[], (t: string) => [...t].map((c) => (PUNCT.has(c) ? `\\${c}` : c)).join('')];
  for (let i = 0; i < s.length; ) {
    const ch = s[i] ?? '';
    if (' \t\n'.includes(ch)) [out[out.length], i] = [ch, i + 1];
    else if (isTokSplit(s, i)) [out[out.length], i] = [esc(ch), i + 1];
    else {
      let e = i;
      while (e < s.length && !' \t\n'.includes(s[e] ?? '') && !isTokSplit(s, e)) e += 1;
      const seg = s.slice(i, e);
      let ce = seg.length;
      while (ce > 0 && '.,;:!?'.includes(seg[ce - 1] ?? '')) ce -= 1;
      const mid = seg.slice(0, ce);
      [out[out.length], i] = [mid && isLinkable(mid) ? formatCodeSpan(mid) + esc(seg.slice(ce)) : esc(seg), e];
    }
  }
  return out.join('');
}
function renderInline(line: string, html: boolean): string {
  const [out, txt] = [[] as string[], (s: string) => (html ? escapeHtml(s) : escapeMarkdownText(s))];
  const code = (s: string): string => (html ? `<code>${escapeHtml(s)}</code>` : formatCodeSpan(s));
  for (let i = 0; i < line.length; ) {
    const [ch, next2] = [line[i] ?? '', line.slice(i, i + 2)];
    if (ch === '`') {
      const tk = /^`+/.exec(line.slice(i))?.[0] ?? '`';
      const cl = line.indexOf(tk, i + tk.length);
      [out[out.length], i] = cl !== -1 ? [code(line.slice(i + tk.length, cl)), cl + tk.length] : [txt(tk), i + tk.length];
    } else if (next2 === '![' || ch === '[') {
      const [img, lb] = [ch === '!', ch === '!' ? i + 1 : i];
      const rb = line.indexOf(']', lb + 1);
      let rp = -1;
      if (rb !== -1 && line[rb + 1] === '(')
        for (let k = rb + 2, d = 1; k < line.length && rp === -1; k += 1) {
          d += line[k] === '(' ? 1 : line[k] === ')' ? -1 : 0;
          if (d === 0) rp = k;
        }
      if (rp !== -1) {
        const [lbl, tgt, pfx] = [line.slice(lb + 1, rb), line.slice(rb + 2, rp), img ? 'image: ' : ''];
        [out[out.length], i] = [html ? `<span>${pfx}${escapeHtml(lbl)} ${code(tgt)}</span>` : `${pfx}${escapeMarkdownText(lbl)} ${code(tgt)}`, rp + 1];
      } else [out[out.length], i] = [txt(ch), i + 1];
    } else if (ch === '<' && line.indexOf('>', i + 1) !== -1) {
      const gt = line.indexOf('>', i + 1);
      [out[out.length], i] = [code(line.slice(i, gt + 1)), gt + 1];
    } else if ((next2 === '**' || next2 === '~~') && line.indexOf(next2, i + 2) !== -1) {
      const [cl, tag] = [line.indexOf(next2, i + 2), ch === '*' ? 'strong' : 'del'];
      const inn = line.slice(i + 2, cl);
      [out[out.length], i] = [html ? `<${tag}>${escapeHtml(inn)}</${tag}>` : `${next2}${escapeMarkdownText(inn)}${next2}`, cl + 2];
    } else {
      let nx = i + 1;
      while (nx < line.length && !'`![<*~'.includes(line[nx] ?? '')) nx += 1;
      [out[out.length], i] = [txt(line.slice(i, nx)), nx];
    }
  }
  return out.join('');
}
function findHtmlEnd(lines: readonly string[], i: number, tr: string): number {
  const isCmt = i + 1 < lines.length && tr.startsWith('<!--') && !tr.includes('-->');
  const tm = i + 1 < lines.length && !isCmt ? /^<([a-z][a-z0-9-]{0,31})(?=[\s/>]|$)/i.exec(tr) : null;
  const close = isCmt ? '-->' : tm && !tr.endsWith('/>') ? `</${(tm[1] ?? '').toLowerCase()}>` : '';
  if (!close || tr.toLowerCase().includes(close)) return -1;
  let j = i;
  while (j + 1 < lines.length && (isCmt || (lines[j + 1] ?? '').trim())) if ((lines[++j] ?? '').toLowerCase().includes(close)) break;
  return j > i ? j : -1;
}
function renderBlocks(text: string, html: boolean, options?: { readonly kind?: string; readonly tabWidth?: number }): string {
  const [tw, marked] = [options?.tabWidth ?? 8, renderStringWithMarkers(text)];
  const quote = (b: string) => `${mapLines(b, (l) => (l ? `> ${l}` : '>'))}\n`;
  const rawH = (s: string) => `<pre><code>${escapeHtml(mapLines(s, (l) => expandTabs(l, tw)))}</code></pre>`;
  if (options?.kind === 'command-output' || options?.kind === 'tool-call' || options?.kind === 'unparsed')
    return html ? rawH(marked) : quote(formatFencedBlock(marked, 'text', tw));
  const lines = marked.split('\n');
  if (lines.some((l) => (l.match(/^[ >]*/)?.[0].split('>').length ?? 1) - 1 > 32))
    return html
      ? `<p>[nesting limit exceeded: &gt;32 levels]</p>${rawH(marked)}`
      : quote(`[nesting limit exceeded: >32 levels]\n${formatFencedBlock(marked, 'text', tw)}`);
  const out: string[] = [];
  for (let i = 0; i < lines.length; i += 1) {
    const [line, tr] = [lines[i] ?? '', (lines[i] ?? '').trim()];
    const [fm, hbEnd] = [/^(`{3,}|~{3,})(.*)$/.exec(tr), findHtmlEnd(lines, i, tr)];
    if (fm) {
      const [fence, info, body] = [fm[1] ?? '```', (fm[2] ?? '').trim(), [] as string[]];
      let j = i + 1;
      for (; j < lines.length && !((lines[j] ?? '').trim().length >= fence.length && [...(lines[j] ?? '').trim()].every((c) => c === fence[0])); j += 1)
        body.push(lines[j] ?? '');
      const bStr = body.join('\n');
      [out[out.length], i] = [html ? `${info ? `<p><code>${escapeHtml(info)}</code></p>` : ''}${rawH(bStr)}` : formatFencedBlock(bStr, info, tw), j];
    } else if (hbEnd > i)
      [out[out.length], i] = [html ? rawH(lines.slice(i, hbEnd + 1).join('\n')) : formatFencedBlock(lines.slice(i, hbEnd + 1).join('\n'), 'text', tw), hbEnd];
    else if (tr === '---' || tr === '***' || tr === '___') {
      if (!html && out.length > 0 && out.at(-1) !== '') out.push('');
      out.push(html ? '<hr>' : '***');
    } else if (tr) {
      const nxt = (lines[i + 1] ?? '').trim();
      const [hm, bm, om] = [/^(#{1,6}) (.*)$/.exec(tr), /^[-*+][ \t]+(?:\[([ xX])\][ \t]+)?(.*)$/.exec(tr), /^(\d+)\.[ \t]+(.*)$/.exec(tr)];
      if (hm) {
        const [lvl, txt] = [Math.min(6, (hm[1]?.length ?? 1) + 3), renderInline(hm[2] ?? '', html)];
        out.push(html ? `<h${lvl}>${txt}</h${lvl}>` : `${'#'.repeat(lvl)} ${txt}`);
      } else if (bm) {
        const [box, rest] = [bm[1], bm[2] ?? ''];
        out.push(html ? `<p>${renderInline(box ? `[${box}] ${rest}` : rest, true)}</p>` : `${box ? `- \\[${box}\\] ` : '- '}${renderInline(rest, false)}`);
      } else if (om) out.push(html ? `<p>${renderInline(`${om[1]}. ${om[2]}`, true)}</p>` : `- ${om[1]}\\. ${renderInline(om[2] ?? '', false)}`);
      else if (i + 1 < lines.length && /^(?:={1,}|-{1,})$/.test(nxt)) {
        const [lvl, txt] = [nxt.startsWith('=') ? 4 : 5, renderInline(tr, html)];
        [out[out.length], i] = [html ? `<h${lvl}>${txt}</h${lvl}>` : `${'#'.repeat(lvl)} ${txt}`, i + 1];
      } else out.push(html ? `<p>${renderInline(line, true)}</p>` : renderInline(line, false));
    } else if (!html) out.push('');
  }
  return html ? out.join('\n') : quote(out.join('\n'));
}
/** Renders hostile transcript content through the allow-listed renderer into a block-quoted inert Markdown section (REQ-UI-092..094, REQ-SEC-252, REQ-SEC-254, REQ-SEC-264, D7141-072, D7141-091).
 * @pre `text` is decoded transcript content; `options.tabWidth` (optional) is a positive integer (default 8).
 * @post Prefixes every line with `>` followed by a blank line; demotes headings to H4..H6, fences multi-line HTML blocks, renders HTML/links/URLs inert, restricts fences to `MARKDOWN_ALLOWED_LANGUAGES`, and falls back to fenced `text` past 32 nesting levels.
 * @undefinedBehaviour None. */
export const renderContentToMarkdownQuote = (text: string, o?: { readonly kind?: string; readonly tabWidth?: number }): string => renderBlocks(text, false, o);
/** Renders hostile transcript content exclusively through allow-listed HTML elements with zero raw HTML or transcript attributes (REQ-UI-007, REQ-UI-057, REQ-UI-091..094, REQ-EXP-008, REQ-EXP-014, D7141-072, D7141-091).
 * @pre `text` is decoded transcript content; `options.tabWidth` (optional) is a positive integer (default 8).
 * @post Emits HTML containing only tags from `HTML_ALLOWLIST_TAGS` and zero `<script>`, `<a>`, `<img>`, event handlers, or transcript-supplied attributes.
 * @undefinedBehaviour None. */
export const renderContentToSafeHtml = (text: string, o?: { readonly kind?: string; readonly tabWidth?: number }): string => renderBlocks(text, true, o);
