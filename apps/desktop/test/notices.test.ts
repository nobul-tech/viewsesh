// RED tests for Wave 5F-4 first-run notices, bundled documents and the build-age notice (F-UI-010; RFC-0001 REQ-UI-010, 039, 110 to 112, REQ-SEC-011; RFC-0011 REQ-UI-202).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type * as Docs from '../src/renderer/bundled-docs.ts';
import type * as Main from '../src/renderer/main.ts';
import type * as Screens from '../src/renderer/screens.ts';
import type * as Strings from '../src/renderer/strings.ts';

const load = async <T>(p: string): Promise<T> => (await import(p).catch((e: unknown) => assert.fail(String(e)))) as T;
const RENDERER_DIR = path.resolve(import.meta.dirname, '..', 'src', 'renderer');
const esc = (s: string): string =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#x27;');
const noop = (): void => undefined;
type El = ReactElement<{ children?: unknown; onClick?: () => void }>;
const isEl = (n: unknown): n is El => typeof n === 'object' && n !== null && 'props' in n;
const textOf = (n: unknown): string =>
  typeof n === 'string' || typeof n === 'number' ? String(n) : Array.isArray(n) ? n.map(textOf).join('') : isEl(n) ? textOf(n.props.children) : '';
const buttonsOf = (n: unknown, out: El[] = []): El[] => {
  if (Array.isArray(n)) for (const c of n) buttonsOf(c, out);
  else if (isEl(n)) {
    if (n.type === 'button') out.push(n);
    buttonsOf(n.props.children, out);
  }
  return out;
};
/** Renders `C(props)` inside a wrapper component so hooks run, returning the element tree and the markup. */
function run<P>(C: (p: P) => ReactElement, props: P): { tree: unknown; html: string } {
  let tree: unknown;
  const Wrapper = (): ReactElement => {
    const out = C(props);
    tree = out;
    return out;
  };
  return { html: renderToStaticMarkup(createElement(Wrapper)), tree };
}
const NOTICE_IDS = ['handover', 'indexers', 'live-copy', 'retention', 'sync-damage', 'undetected-sync', 'unencrypted', 'updates'];
const NOTICE_WORDS: Readonly<Record<string, readonly RegExp[]>> = {
  unencrypted: [/unencrypted/i, /back(?:ed)? up/i],
  indexers: [/Spotlight/, /file names/i, /no text/i],
  'live-copy': [/may not open/i],
  handover: [/hand-over/i],
  'sync-damage': [/sync/i, /damage/i],
  'undetected-sync': [/Dropbox/, /\bBox\b/, /Google Drive/],
  updates: [/GitHub/, /IP address/i, /Updates/, /\bOff\b/],
};

test('REQ-UI-112 bundled documents are the two app:// stand-ins, shown in an in-app region with Back and no link, navigation or frame', async () => {
  const d = await load<typeof Docs>('../src/renderer/bundled-docs.ts');
  assert.deepEqual(Object.keys(d.BUNDLED_DOCUMENTS).sort(), ['methodology', 'preserving-agent-sessions']);
  for (const id of ['methodology', 'preserving-agent-sessions'] as const) {
    const doc = d.getBundledDocument(id);
    assert.deepEqual([doc.id, doc.appUrl, doc.standIn], [id, `app://viewsesh/docs/${id}.html`, true]);
    const html = renderToStaticMarkup(createElement(d.BundledDocumentView, { docId: id, onBack: noop }));
    for (const want of ['role="region"', 'aria-labelledby=', '<h2', '<button type="button"', `data-app-url="app://viewsesh/docs/${id}.html"`])
      assert.ok(html.includes(want), `${id}: ${want}`);
    for (const bad of ['<a', 'href', '<iframe', '<webview', 'file://', 'https://']) assert.equal(html.includes(bad), false, `${id} view holds ${bad}`);
  }
  for (const bad of ['../methodology', 'notices', 'https://example.invalid/x']) assert.throws(() => d.getBundledDocument(bad));
});

test('REQ-SEC-011 bundled HTML uses only attribute-free allow-listed tags and mountBundledDocHtml refuses an unknown id before assigning', async () => {
  const d = await load<typeof Docs>('../src/renderer/bundled-docs.ts');
  const allowed = new Set(['h1', 'h2', 'p', 'ul', 'li', 'strong', 'em', 'code']);
  for (const doc of Object.values(d.BUNDLED_DOCUMENTS)) {
    const tags = [...doc.html.matchAll(/<\/?([a-zA-Z0-9-]+)([^>]*)>/g)];
    assert.ok(tags.length > 0 && /stand-in/i.test(doc.html), `${doc.id} is a marked stand-in summary`);
    for (const [, tag = '', attrs = ''] of tags) assert.deepEqual([allowed.has(tag), attrs.trim()], [true, ''], `${doc.id}: <${tag}${attrs}>`);
  }
  assert.ok(
    /cleanupPeriodDays/.test(d.BUNDLED_DOCUMENTS['preserving-agent-sessions'].html) && /30 days/.test(d.BUNDLED_DOCUMENTS['preserving-agent-sessions'].html),
  );
  const box = { innerHTML: 'untouched' };
  assert.throws(() => d.mountBundledDocHtml(box, '<img src=x onerror=alert(1)>'));
  assert.equal(box.innerHTML, 'untouched', 'an unknown id assigns nothing');
  assert.equal(d.mountBundledDocHtml(box, 'methodology').id, 'methodology');
  assert.equal(box.innerHTML, d.BUNDLED_DOCUMENTS.methodology.html);
});

test('REQ-UI-010 the retention notice gives Claude Code 30 days through cleanupPeriodDays with its exemption, unknown for the others, and names the document', async () => {
  const s = await load<typeof Strings>('../src/renderer/strings.ts');
  const text = s.FIRST_RUN_NOTICES.find((n) => n.id === 'retention')?.text ?? '';
  for (const re of [
    /Claude Code/,
    /30 days/,
    /cleanupPeriodDays/,
    /Claude Desktop/,
    /Cowork/,
    /Cursor/,
    /Antigravity/,
    /Codex/,
    /unknown/i,
    /Preserving agent sessions/i,
  ])
    assert.match(text, re);
});

test('REQ-UI-039 the build-age notice appears only more than 90 days after the build date, with no network access, and About shows it', async () => {
  const [s, sc] = [await load<typeof Strings>('../src/renderer/strings.ts'), await load<typeof Screens>('../src/renderer/screens.ts')];
  const realFetch = globalThis.fetch;
  let fetched = 0;
  globalThis.fetch = (async () => {
    fetched++;
    assert.fail('network');
  }) as typeof fetch;
  try {
    assert.equal(s.formatBuildAgeNotice('2026-01-01T00:00:00Z', '2026-04-01T00:00:00Z'), null, 'exactly 90 days is not older than 90');
    assert.equal(s.formatBuildAgeNotice('2026-01-01T00:00:00Z', '2026-01-02T00:00:00Z'), null);
    const due = s.formatBuildAgeNotice('2026-01-01T00:00:00Z', '2026-04-01T00:00:01Z');
    assert.ok(due?.includes('2026-01-01'), 'a due notice names the build date');
    const about = { version: '0.1.0', buildHash: 'b'.repeat(40), updateMode: 'notify', updateModeSource: 'settings', lastCheck: null, onBack: noop };
    const html = (b: string, n: string): string => renderToStaticMarkup(createElement(sc.AboutView, { ...about, buildDateIso: b, nowIso: n } as never));
    assert.ok(html('2026-01-01T00:00:00Z', '2026-04-01T00:00:01Z').includes(esc(due ?? '')));
    assert.equal(html('2026-01-01T00:00:00Z', '2026-02-01T00:00:00Z').includes(esc(due ?? '')), false);
  } finally {
    globalThis.fetch = realFetch;
  }
  assert.equal(fetched, 0);
});

test('REQ-UI-110 first run touches no harness setting: strings, bundled-docs and screens import no node: module or bridge, and FirstRunView reads only its three callbacks', async () => {
  for (const f of ['strings.ts', 'bundled-docs.ts', 'screens.ts']) {
    const p = path.join(RENDERER_DIR, f);
    assert.ok(fs.existsSync(p), `${f} exists`);
    const src = fs.readFileSync(p, 'utf8');
    assert.equal(/(?:from|import\(|require\()\s*['"]node:/.test(src), false, `${f} imports a node: module`);
    assert.equal(/\b(?:window|globalThis)\.viewsesh\b|PreloadBridgeApi|\b(?:getSettings|setSetting)\b/.test(src), false, `${f} names the preload bridge`);
  }
  const sc = await load<typeof Screens>('../src/renderer/screens.ts');
  const [read, touched] = [new Set<string>(), { bridge: 0 }];
  const trap = (t: object, k: string | symbol, r: unknown): unknown => {
    if (typeof k === 'string') read.add(k);
    return Reflect.get(t, k, r);
  };
  const props = new Proxy({ onContinue: noop, onOpenDoc: noop, onChooseLocation: noop }, { get: trap });
  Object.defineProperty(globalThis, 'viewsesh', { configurable: true, get: () => void touched.bridge++ });
  try {
    run(sc.FirstRunView as (p: typeof props) => ReactElement, props);
  } finally {
    Reflect.deleteProperty(globalThis, 'viewsesh');
  }
  assert.deepEqual([[...read].filter((k) => !['onContinue', 'onOpenDoc', 'onChooseLocation'].includes(k)), touched.bridge], [[], 0]);
});

test('REQ-UI-202 the first-run view comes before any other view and shows every notice with keyboard-operable buttons, opening the preserving document', async () => {
  const [s, sc] = [await load<typeof Strings>('../src/renderer/strings.ts'), await load<typeof Screens>('../src/renderer/screens.ts')];
  assert.deepEqual(s.FIRST_RUN_NOTICES.map((n) => n.id).sort(), NOTICE_IDS);
  for (const n of s.FIRST_RUN_NOTICES) for (const re of NOTICE_WORDS[n.id] ?? []) assert.match(n.text, re, `${n.id} notice`);
  const opened: string[] = [];
  const { tree, html } = run(sc.FirstRunView, { onContinue: noop, onOpenDoc: (id: string) => void opened.push(id), onChooseLocation: noop });
  for (const n of s.FIRST_RUN_NOTICES) assert.ok(html.includes(`data-notice="${n.id}"`) && html.includes(esc(n.text)), `notice ${n.id} shown`);
  assert.ok(html.includes('role="region"') && html.includes('<h1') && !html.includes('title=') && !html.includes('<a'));
  assert.equal((html.match(/<button/g) ?? []).length, (html.match(/<button type="button"/g) ?? []).length, 'every button is a native button');
  const labels = buttonsOf(tree).map((b) => textOf(b.props.children));
  for (const want of ['Preserving Agent Sessions', 'Choose Another Location…', 'Continue']) assert.ok(labels.includes(want), `button ${want}`);
  buttonsOf(tree)
    .find((b) => textOf(b.props.children) === 'Preserving Agent Sessions')
    ?.props.onClick?.();
  assert.deepEqual(opened, ['preserving-agent-sessions']);
  const m = await load<typeof Main>('../src/renderer/main.ts');
  assert.equal(typeof m.App, 'function');
  const app = renderToStaticMarkup(createElement(m.App, { platform: 'darwin', firstRun: true, sessions: [] }));
  assert.ok(app.includes('data-notice="retention"') && !app.includes('role="toolbar"') && !app.includes('<main'), 'first run shows only the notices');
});

test('REQ-UI-202 Help > Notices shows the first-run notices again as a view inside the main region, with a Back button', async () => {
  const s = await load<typeof Strings>('../src/renderer/strings.ts');
  const m = await load<typeof Main>('../src/renderer/main.ts');
  assert.equal(typeof m.App, 'function');
  const app = renderToStaticMarkup(createElement(m.App, { platform: 'linux', firstRun: false, sessions: [], overlay: 'notices' as never }));
  const main = app.slice(Math.max(0, app.search(/<main/)), app.lastIndexOf('</main>'));
  for (const n of s.FIRST_RUN_NOTICES) assert.ok(main.includes(`data-notice="${n.id}"`), `notice ${n.id} shown in <main>`);
  assert.ok(main.includes('>Back</button>') && app.includes('role="toolbar"'), 'a view with Back inside the main window');
});
