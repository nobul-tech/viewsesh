// RED tests for Wave 5F-4 search results presentation (F-UI-238; RFC-0011 REQ-UI-240 to 242; RFC-0012 REQ-SRC-010, 017, 018, 031, 153, 154, 343).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { createElement, type FunctionComponent, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { decodeRecordBytes } from '../src/renderer/render-value.ts';
import type * as Sr from '../src/renderer/search-results.ts';

const load = async <T>(p: string): Promise<T> => (await import(p).catch((e: unknown) => assert.fail(String(e)))) as T;
const SR = '../src/renderer/search-results.ts';
const noop = (): void => undefined;
type El = ReactElement<{ children?: unknown; role?: string; lang?: string; onClick?: (e: unknown) => void }>;
const isEl = (n: unknown): n is El => typeof n === 'object' && n !== null && 'props' in n;
const textOf = (n: unknown): string =>
  typeof n === 'string' || typeof n === 'number' ? String(n) : Array.isArray(n) ? n.map(textOf).join('') : isEl(n) ? textOf(n.props.children) : '';
/** Calls nested function components so host elements they return can be inspected and clicked. */
const expand = (n: unknown): unknown =>
  Array.isArray(n)
    ? n.map(expand)
    : !isEl(n)
      ? n
      : typeof n.type === 'function'
        ? expand((n.type as (p: unknown) => unknown)(n.props))
        : { ...n, props: { ...n.props, children: expand(n.props.children) } };
const els = (n: unknown): El[] => (Array.isArray(n) ? n.flatMap(els) : isEl(n) ? [n, ...els(n.props.children)] : []);
/** Renders `C(props)` inside a wrapper so hooks run, returning the expanded element tree and the markup. */
function run<P>(C: (p: P) => ReactElement, props: P): { tree: unknown; html: string } {
  let tree: unknown;
  const Wrapper = (): ReactElement => {
    const out = C(props);
    tree = expand(out);
    return out;
  };
  return { html: renderToStaticMarkup(createElement(Wrapper)), tree };
}
const show = (sr: typeof Sr, props: Record<string, unknown>) => run(sr.DefaultSearchResultsPresentation as (p: unknown) => ReactElement, props);
const seen: Record<string, unknown>[] = [];
/** A test-only presentation component standing in for a v0.2 layout (REQ-UI-240). */
const Alternate = (p: Record<string, unknown>): ReactElement => {
  seen.push(p);
  return createElement('p', null, `alternate ${(p.model as { requestId: string }).requestId}`);
};
const result = (n: number, group?: 'exact' | 'other', text = `match number ${n}`) => ({
  recordRef: {
    session: 'session-0001',
    version: 'version-0001',
    recordId: `record-${n}`,
    rowHash: String(n).repeat(64),
    locator: `line ${n}, offset ${n * 10}`,
  },
  ...{ harness: 'claude-code', nativeSessionId: n === 2 ? null : 'native-0001', kind: n === 3 ? 'tool-call' : 'message', role: n === 3 ? 'assistant' : 'user' },
  time: { raw: `2026-12-0${n}T10:00:00Z`, parsedInstant: `2026-12-0${n}T10:00:00.000Z` },
  ...(group ? { group } : {}),
  ...{ place: n, labels: n === 3 ? ['search-semantic-v1'] : ['search-exact-v1'], snippet: { text, ranges: [], truncatedStart: false, truncatedEnd: false } },
});
const KEYWORD = { leg: 'keyword', methodIds: ['search-exact-v1'], state: 'complete' };
const LEGS = [KEYWORD, { leg: 'semantic', methodIds: ['search-semantic-v1'], state: 'pending' }];
const model = (over: Record<string, unknown> = {}) => ({
  ...{ schemaVersion: 1, requestId: 'request-1', order: 'relevance', totalResults: 3, offset: 0, limit: 50, legs: LEGS },
  ...{ results: [result(1, 'exact'), result(2, 'exact'), result(3, 'other')], ...over },
});
const inOrder = (html: string, parts: readonly string[]): boolean =>
  parts.every((p, i) => html.indexOf(p) >= 0 && (i === 0 || html.indexOf(p) > html.indexOf(parts[i - 1] ?? '')));
const groupAt = (html: string, name: string): number => html.search(new RegExp(`<li(?=[^>]*role="group")(?=[^>]*aria-label="${name}")`));

test('REQ-UI-240 SearchResultsView renders only its Presentation component, handing it the shown, completed and previous result models unchanged', async () => {
  const sr = await load<typeof Sr>(SR);
  const props = { model: model(), completed: model({ legs: [KEYWORD, { ...KEYWORD, leg: 'semantic' }] }), previous: model({ requestId: 'request-0' }) };
  const all = { ...props, onShowCompleted: noop, onBack: (): void => undefined };
  const html = (C: unknown, props: unknown): string => renderToStaticMarkup(createElement(C as FunctionComponent, props as never));
  assert.equal(html(sr.SearchResultsView, { ...all, Presentation: Alternate }), '<p>alternate request-1</p>');
  assert.equal(seen.length, 1);
  for (const [k, v] of Object.entries(all)) assert.equal(seen[0]?.[k], v, `${k} passed unchanged`);
  assert.equal(html(sr.SearchResultsView, all), html(sr.DefaultSearchResultsPresentation, all), 'the default presentation is the v0.1 layout');
});

test('REQ-UI-240 REQ-SRC-154 the default presentation offers Results by meaning ready once a completed model arrives, and Back to a previous list', async () => {
  const sr = await load<typeof Sr>(SR);
  const calls: string[] = [];
  const on = { onShowCompleted: () => void calls.push('completed'), onBack: () => void calls.push('back') };
  const { tree } = show(sr, { model: model(), completed: model(), previous: model({ requestId: 'request-0' }), ...on });
  for (const label of ['Results by meaning ready', 'Back']) {
    const b = els(tree).find((e) => e.type === 'button' && textOf(e.props.children) === label);
    assert.ok(b, `a ${label} button`);
    b.props.onClick?.({ preventDefault: noop, stopPropagation: noop });
  }
  assert.deepEqual(calls, ['completed', 'back']);
  const plain = show(sr, { model: model() }).html;
  assert.deepEqual([plain.includes('Results by meaning ready'), plain.includes('>Back<')], [false, false]);
});

test('REQ-UI-241 REQ-SRC-010 REQ-SRC-153 the default presentation shows one list in model order, each result with its fields, method labels as text and an inert lang="" snippet', async () => {
  const sr = await load<typeof Sr>(SR);
  const hostile = 'see <img src=x onerror=alert(1)> \u0007 end';
  const marked = decodeRecordBytes(new TextEncoder().encode(hostile)).text;
  assert.notEqual(marked, hostile, 'the BEL byte gets a visible marker');
  const { tree, html } = show(sr, { model: model({ order: 'newest-first', results: [result(3, undefined, hostile), result(1), result(2)] }) });
  assert.deepEqual([html.split(/<ul(?=[^>]*role="listbox")/).length - 1, html.split(/<li(?=[^>]*role="option")/).length - 1], [1, 3]);
  assert.deepEqual([html.includes('role="group"'), html.includes('<h3')], [false, false], 'no groups outside relevance order');
  assert.ok(inOrder(html, ['line 3, offset 30', 'line 1, offset 10', 'line 2, offset 20']), 'the model order');
  const items = html.split(/<li(?=[^>]*role="option")/).slice(1);
  for (const [i, n] of [3, 1, 2].entries()) {
    const fields = [n === 2 ? 'none' : 'native-0001', `line ${n}, offset ${n * 10}`, n === 3 ? 'tool-call' : 'message', n === 3 ? 'assistant' : 'user'];
    for (const want of ['claude-code', ...fields, `2026-12-0${n}T10:00:00Z`, n === 3 ? 'search-semantic-v1' : 'search-exact-v1'])
      assert.ok(items[i]?.includes(want), `result ${n} shows ${want}`);
  }
  assert.ok(
    els(tree).some((e) => e.props.lang === '' && textOf(e.props.children) === marked),
    'the snippet sits in a lang="" element with markers',
  );
  assert.deepEqual([html.includes('<img'), html.includes('\u0007')], [false, false]);
});

test('REQ-UI-241 each result shows its place in the list as text, "7." for place 7, in both orders', async () => {
  const sr = await load<typeof Sr>(SR);
  const placed = [result(1, 'exact'), result(2, 'exact'), result(3, 'other')].map((r, i) => ({ ...r, place: 7 + i }));
  for (const order of ['relevance', 'newest-first']) {
    const { tree } = show(sr, { model: model({ order, results: placed }) });
    const options = els(tree).filter((e) => e.props.role === 'option');
    const places = options.map((o) => /(?:^|\s)(\d+\.)(?:\s|$)/.exec(textOf(o))?.[1]);
    assert.deepEqual(places, ['7.', '8.', '9.'], `${order}: each result's place`);
  }
});

test('REQ-SRC-010 each result shows its time with its precision, time source and zone source beside the raw time', async () => {
  const sr = await load<typeof Sr>(SR);
  const fields = { precision: 'ns', timeSource: 'unix-epoch-field', zoneSource: 'written' };
  const shown = (time: Record<string, unknown>): string => {
    const r = result(1);
    const { tree } = show(sr, { model: model({ order: 'newest-first', totalResults: 1, results: [{ ...r, time: { ...r.time, ...time } }] }) });
    return textOf(els(tree).find((e) => e.props.role === 'option'));
  };
  const [bare, full] = [shown({ precision: null, timeSource: null, zoneSource: null }), shown(fields)];
  for (const v of Object.values(fields)) assert.deepEqual([bare.includes(v), full.includes(v)], [false, true], v);
  assert.ok(full.includes('2026-12-01T10:00:00Z'), 'the raw time stays');
});

test('REQ-UI-242 in relevance order each group that holds results gets a labelled group and heading, exact before other', async () => {
  const sr = await load<typeof Sr>(SR);
  const { html } = show(sr, { model: model() });
  const [exact, other] = [groupAt(html, 'Exact matches'), groupAt(html, 'Other matches')];
  assert.ok(exact >= 0 && other > exact, 'two labelled groups in order');
  assert.ok(inOrder(html.slice(exact), ['<h3', 'Exact matches</h3>', 'line 1, offset 10', 'line 2, offset 20']), 'exact group with its heading');
  assert.ok(inOrder(html.slice(other), ['<h3', 'Other matches</h3>', 'line 3, offset 30']), 'other group with its heading');
  assert.equal(html.slice(exact, other).includes('line 3, offset 30'), false);
  const onlyExact = show(sr, { model: model({ totalResults: 1, results: [result(1, 'exact')] }) }).html;
  assert.deepEqual([groupAt(onlyExact, 'Exact matches') >= 0, onlyExact.includes('Other matches')], [true, false]);
  const onlyOther = show(sr, { model: model({ totalResults: 1, results: [result(3, 'other')] }) }).html;
  assert.deepEqual([onlyOther.includes('Exact matches'), groupAt(onlyOther, 'Other matches') >= 0], [false, true]);
});

test('REQ-SRC-343 a late result model applies only when its request ID matches the active search', async () => {
  const sr = await load<typeof Sr>(SR);
  const [active, late, stale] = [model(), model({ legs: [KEYWORD, { ...KEYWORD, leg: 'semantic' }] }), model({ requestId: 'request-0' })];
  const others = [stale, null, undefined].map((m) => sr.selectApplicableLateModel(active as never, m as never));
  assert.deepEqual([sr.selectApplicableLateModel(active as never, late as never), ...others], [late, null, null, null]);
});

test('REQ-SRC-018 REQ-SRC-017 no score shows, the count and methods are a status message, and an empty list says no match by its methods', async () => {
  const sr = await load<typeof Sr>(SR);
  const scored = model({ results: model().results.map((r) => ({ ...r, score: 0.987654, bm25: 12.5, similarity: 0.4321 })) });
  const { tree, html } = show(sr, { model: scored });
  assert.equal(/score|0\.987654|12\.5|0\.4321/i.test(html), false, 'no score in the markup');
  const status = (t: unknown): string[] => els(t).flatMap((e) => (e.props.role === 'status' ? [textOf(e.props.children)] : []));
  const counted = status(tree).some((t) => t.includes('3') && t.includes('search-exact-v1'));
  assert.ok(counted, `count and methods: ${status(tree).join(' | ')}`);
  const ran = [KEYWORD, { leg: 'semantic', methodIds: ['search-semantic-v1'], state: 'complete' }];
  const said = status(show(sr, { model: model({ totalResults: 0, results: [], legs: ran }) }).tree);
  const none = said.some((t) => t.includes('no match by') && t.includes('search-exact-v1') && t.includes('search-semantic-v1'));
  assert.ok(none, said.join(' | '));
});

test('REQ-UI-240 search-results.ts imports only react, a type from @viewsesh/core/search-query, render-value and strings', () => {
  const file = path.resolve(import.meta.dirname, '..', 'src', 'renderer', 'search-results.ts');
  assert.ok(fs.existsSync(file), 'renderer/search-results.ts exists');
  const src = fs.readFileSync(file, 'utf8');
  const allowed = ['react', '@viewsesh/core/search-query', './render-value.ts', './strings.ts'];
  const stray = [...src.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)].flatMap(([, s = '']) => (allowed.includes(s) ? [] : [s]));
  assert.deepEqual(stray, []);
  assert.equal(/\b(?:import|require)\s*\(|^\s*import\s+['"]/m.test(src), false, 'no dynamic, required or bare import');
  const core = [...src.matchAll(/^\s*(import|export)\s+(type\s+)?[^;]*?from\s+['"]@viewsesh\/core\/search-query['"]/gm)];
  const typeOnly = core.every(([, kind, type]) => kind === 'import' && type);
  assert.ok(typeOnly, 'search-query is imported for types only');
});
