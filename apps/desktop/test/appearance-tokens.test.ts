// RED tests for Wave 5F-4 token sets, contrast, CSS accessibility rules and settings (F-UI-225; RFC-0001 REQ-UI-005, 089, 109; RFC-0011 REQ-UI-220 to 234, 225 to 227).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type * as Screens from '../src/renderer/screens.ts';

const load = async <T>(p: string): Promise<T> => (await import(p).catch((e: unknown) => assert.fail(String(e)))) as T;
const RENDERER_DIR = path.resolve(import.meta.dirname, '..', 'src', 'renderer');
const CSS_PATH = path.join(RENDERER_DIR, 'tokens.css');
const readCss = (): string => {
  assert.ok(fs.existsSync(CSS_PATH), 'renderer/tokens.css exists');
  return fs.readFileSync(CSS_PATH, 'utf8');
};
const bare = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, '');
/** The block that follows `head`: its inner text and the offsets of the head and the closing brace. */
function blockAfter(css: string, head: string): { inner: string; start: number; end: number } {
  const start = css.indexOf(head);
  assert.ok(start >= 0, `tokens.css holds ${head}`);
  const open = css.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    depth += css[i] === '{' ? 1 : css[i] === '}' ? -1 : 0;
    if (css[i] === '}' && depth === 0) return { inner: css.slice(open + 1, i), start, end: i };
  }
  return assert.fail(`unclosed block after ${head}`);
}
const decls = (block: string): Map<string, string> =>
  new Map([...block.matchAll(/(--vs-[a-z0-9-]+)\s*:\s*([^;]+);/g)].map(([, k = '', v = '']) => [k, v.trim()]));
const rules = (css: string): { sel: string[]; body: string }[] =>
  [...bare(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, s = '', body = '']) => ({ sel: s.split(',').map((x) => x.trim()), body }));
const has = (css: string, sel: string, re: RegExp): boolean => rules(css).some((r) => r.sel.includes(sel) && re.test(r.body));
// WCAG 2.2 relative luminance and contrast ratio, unrounded (REQ-UI-229); written here, independent of the code under test.
const lin = (v: number): number => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
const lum = (hex: string): number => [0.2126, 0.7152, 0.0722].reduce((sum, w, i) => sum + w * lin(Number.parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16)), 0);
const ratio = (a: string, b: string): number => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const meets = (kind: string, fg: string, bg: string): boolean => ratio(fg, bg) >= (kind === 'text' ? 4.5 : 3);
const SETS = ['light', 'dark', 'export'] as const;
const COLOUR_TOKENS = (
  '--vs-bg-app --vs-bg-surface --vs-content-bg --vs-chrome-bg --vs-gutter-bg --vs-bg-mark --vs-bg-selected --vs-fg-primary --vs-fg-muted ' +
  '--vs-fg-chrome --vs-fg-accent --vs-fg-danger --vs-fg-mark --vs-fg-selected --vs-border-control --vs-border-chrome --vs-border-gutter --vs-border-content --vs-focus-color'
).split(' ');
const colours = (css: string, set: string): Map<string, string> =>
  new Map([...decls(blockAfter(css, `/* set: ${set} */`).inner)].filter(([k]) => COLOUR_TOKENS.includes(k)));
const REQUIRED_PAIRS = [
  ...['primary', 'muted', 'accent', 'danger'].flatMap((f) => ['bg-app', 'bg-surface', 'content-bg'].map((b) => `text --vs-fg-${f} on --vs-${b}`)),
  ...[
    'text --vs-fg-chrome on --vs-chrome-bg',
    'text --vs-fg-chrome on --vs-gutter-bg',
    'text --vs-fg-mark on --vs-bg-mark',
    'text --vs-fg-selected on --vs-bg-selected',
  ],
  ...['boundary --vs-border-control on --vs-bg-surface', 'boundary --vs-border-control on --vs-bg-app', 'boundary --vs-border-chrome on --vs-chrome-bg'],
  ...['boundary --vs-border-gutter on --vs-gutter-bg', 'state --vs-bg-selected on --vs-bg-surface'],
  ...['bg-app', 'bg-surface', 'content-bg', 'chrome-bg'].map((b) => `focus --vs-focus-color on --vs-${b}`),
];
const BAND_FIELDS = 'harness native-session-id transcript-id source-file locator-range content-root app-version build-hash render-time'.split(' ');
const DEFAULTS = {
  confirmedLocations: [],
  appearance: 'system',
  zoom: 100,
  'panes.library': true,
  'panes.detail': true,
  'panes.statusBar': true,
  displayZone: 'UTC',
};
const DEFAULTS_B = { 'band.on': true, 'band.fields': BAND_FIELDS, 'band.edge': 'top', 'band.density': 'regular', updates: 'automatic' };
const DEFAULT_SETTINGS = {
  ...DEFAULTS,
  ...DEFAULTS_B,
  'search.semantic': true,
  'search.nearSpellings': false,
  'search.indexingPaused': false,
  'search.indexWorkers': null,
};
const noop = (): void => undefined;
const count = (s: string, x: string): number => s.split(x).length - 1;

test('REQ-UI-229 every declared token pair holds 4.5:1 as text and 3:1 otherwise in each set, unrounded', () => {
  assert.ok(Math.abs(ratio('#000000', '#ffffff') - 21) < 1e-9, 'black on white is 21:1');
  assert.deepEqual([meets('text', '#777777', '#ffffff'), meets('text', '#767676', '#ffffff')], [false, true], '4.478:1 fails text though it rounds to 4.5');
  assert.deepEqual(
    [meets('boundary', '#959595', '#ffffff'), meets('boundary', '#949494', '#ffffff')],
    [false, true],
    '2.995:1 fails 3:1 though it rounds to 3.0',
  );
  const css = readCss();
  const pairs = [...css.matchAll(/\/\* pair: (text|large-text|boundary|state|focus) (--vs-[a-z0-9-]+) on (--vs-[a-z0-9-]+) \*\//g)].map(
    ([, k = '', f = '', b = '']) => [k, f, b],
  );
  const declared = new Set(pairs.map(([k, f, b]) => `${k} ${f} on ${b}`));
  assert.deepEqual(
    REQUIRED_PAIRS.filter((p) => !declared.has(p)),
    [],
    'every required pair is declared',
  );
  const failures: string[] = [];
  for (const set of SETS) {
    const c = colours(css, set);
    for (const [k = '', f = '', b = ''] of pairs) {
      const [fg, bg] = [c.get(f), c.get(b)];
      if (!fg || !bg || !meets(k, fg, bg)) failures.push(`${set}: ${k} ${f} ${fg} on ${b} ${bg} = ${fg && bg ? ratio(fg, bg) : 'undeclared'}`);
    }
  }
  assert.deepEqual(failures, []);
});

test('REQ-UI-109 REQ-UI-089 light, dark and export sets declare the same lowercase-hex colour tokens, band and gutter apart from content', () => {
  const css = readCss();
  assert.match(css, /\/\* set: light \*\/\s*:root\s*\{/);
  assert.match(css, /\/\* set: dark \*\/\s*@media \(prefers-color-scheme: dark\)\s*\{\s*:root\s*\{/);
  assert.match(css, /\/\* set: export \*\/\s*\[data-theme="export"\]\s*\{/);
  for (const set of SETS) {
    const c = colours(css, set);
    assert.deepEqual([...c.keys()].sort(), [...COLOUR_TOKENS].sort(), `${set} declares every colour token`);
    for (const [k, v] of c) assert.match(v, /^#[0-9a-f]{6}$/, `${set} ${k}`);
    for (const [k, v] of decls(blockAfter(css, `/* set: ${set} */`).inner))
      assert.ok(!/^#|rgb|hsl/i.test(v) || COLOUR_TOKENS.includes(k), `${set}: extra colour ${k}`);
    const differ = [
      ['--vs-chrome-bg', '--vs-content-bg'],
      ['--vs-gutter-bg', '--vs-content-bg'],
      ['--vs-border-chrome', '--vs-border-content'],
    ];
    for (const [a = '', b = ''] of differ) assert.notEqual(c.get(a), c.get(b), `${set}: ${a} differs from ${b}`);
  }
  assert.notDeepEqual(colours(css, 'light'), colours(css, 'dark'));
});

test('REQ-UI-220 REQ-UI-222 focus-visible draws a 2px token outline and buttons, options and inputs are at least 24 by 24 px', () => {
  const css = bare(readCss());
  assert.ok(Number(/--vs-focus-width:\s*([\d.]+)px/.exec(css)?.[1]) >= 2 && Number(/--vs-target-min:\s*([\d.]+)px/.exec(css)?.[1]) >= 24);
  assert.ok(has(css, ':focus-visible', /outline:\s*var\(--vs-focus-width\)\s+solid\s+var\(--vs-focus-color\)/), 'focus outline rule');
  for (const sel of ['button', '[role="option"]', 'input', 'select'])
    assert.ok(has(css, sel, /min-width:\s*var\(--vs-target-min\)/) && has(css, sel, /min-height:\s*var\(--vs-target-min\)/), `${sel} target size`);
});

test('REQ-UI-230 REQ-UI-231 forced colours map to system colours keeping band, gutter and focus edges, and reduced motion stops all motion', () => {
  const css = bare(readCss());
  const forced = blockAfter(css, '@media (forced-colors: active)').inner;
  for (const sys of ['Canvas', 'CanvasText', 'Highlight', 'ButtonText', 'GrayText']) assert.match(forced, new RegExp(`:\\s*${sys}\\b`), sys);
  assert.ok(has(forced, '.vs-band', /border[a-z-]*:\s*1px solid/) && has(forced, '.vs-gutter', /border[a-z-]*:\s*1px solid/) && /outline/.test(forced));
  const motion = blockAfter(css, '@media (prefers-reduced-motion: reduce)');
  assert.ok(has(motion.inner, '*', /animation:\s*none\s*!important/) && has(motion.inner, '*', /transition:\s*none\s*!important/));
  const outside = css.slice(0, motion.start) + css.slice(motion.end + 1);
  assert.equal(/\binfinite\b/.test(outside), false, 'no looping animation');
  for (const [d, n = '', u] of outside.matchAll(/(\d*\.?\d+)(ms|s)\b/g)) assert.ok(Number(n) * (u === 's' ? 1000 : 1) <= 1000, `duration ${d} over 1 s`);
});

test('REQ-UI-233 REQ-UI-234 narrow layout hides panes, wraps text, caps the band at a third and rows size by content', () => {
  const css = bare(readCss());
  const narrow = blockAfter(css, '@media (max-width: 719px)').inner;
  assert.ok(
    has(narrow, '.vs-pane-narrow-hidden', /display:\s*none/) && has(narrow, '.vs-app', /min-width:\s*320px/) && /overflow-wrap:\s*anywhere/.test(narrow),
  );
  for (const re of [/max-height:\s*33\.333vh/, /overflow-y:\s*auto/, /flex-wrap:\s*wrap/]) assert.ok(has(narrow, '.vs-band', re), `narrow band ${re}`);
  assert.match(css, /overflow-x:\s*auto/, 'code blocks scroll in their own container');
  assert.ok(has(css, '.vs-session-row', /(?<![-\w])height:\s*auto/));
  assert.deepEqual(
    rules(css).filter((r) => r.sel.some((s) => s.includes('row')) && /(?<![-\w])height:\s*[\d.]+px/.test(r.body)),
    [],
    'no fixed px row height',
  );
});

test('REQ-UI-005 renderer components name no colour or font and tokens.css carries generic font tokens', () => {
  const tokens = decls(readCss());
  for (const f of ['--vs-font-ui', '--vs-font-mono']) assert.ok(tokens.has(f) && !/url\(|local\(/.test(tokens.get(f) ?? ''), `${f} generic family`);
  for (const name of fs.readdirSync(RENDERER_DIR).filter((f) => f.endsWith('.ts'))) {
    const src = fs.readFileSync(path.join(RENDERER_DIR, name), 'utf8');
    assert.equal(/#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\(|font-?family/i.test(src), false, `${name} names a colour or font`);
  }
});

const settingsView = (sc: typeof Screens, over: Record<string, unknown>): string =>
  renderToStaticMarkup(
    createElement(sc.SettingsView, {
      ...{ settings: { ...DEFAULT_SETTINGS, displayZone: 'Europe/Paris' }, reset: [], confirming: null, onChange: noop },
      ...{ onRestoreSection: noop, onConfirmRestore: noop, onCancelRestore: noop, ...over },
    } as never),
  );

test('REQ-UI-225 settings default per RFC-0011 and the view shows seven labelled sections with values, alpha and no Apply', async () => {
  const sc = await load<typeof Screens>('../src/renderer/screens.ts');
  assert.deepEqual(sc.DEFAULT_RENDERER_SETTINGS, DEFAULT_SETTINGS);
  assert.deepEqual(Object.keys(sc.SETTINGS_SECTIONS).sort(), ['appearance', 'band', 'layout', 'library', 'search', 'time', 'updates']);
  assert.deepEqual(Object.values(sc.SETTINGS_SECTIONS).flat().sort(), Object.keys(DEFAULT_SETTINGS).sort(), 'each setting in one section');
  const html = settingsView(sc, {});
  assert.deepEqual([count(html, '<fieldset'), count(html, '<legend'), count(html, '>Restore Defaults<')], [7, 7, 7]);
  assert.ok(count(html, '<label') >= 15 && html.includes('Europe/Paris') && html.includes('alpha'));
  for (const bad of ['>Apply<', 'title=', '<dialog', 'role="status"']) assert.equal(html.includes(bad), false, bad);
});

test('REQ-UI-226 an invalid value falls back to its default, is reported as reset and stays in the raw values; library is left to main', async () => {
  const sc = await load<typeof Screens>('../src/renderer/screens.ts');
  const raw = { appearance: 'neon', zoom: 333, 'band.edge': 'middle', 'band.fields': ['harness', 'no-such-field'], 'search.indexWorkers': 9 };
  const raw2 = { ...raw, confirmedLocations: ['not-hex'], updates: 'off', 'panes.detail': false, library: 42 };
  const before = structuredClone(raw2);
  const out = sc.resolveSettingsWithFallback(raw2);
  assert.deepEqual(raw2, before, 'the raw values are untouched');
  assert.deepEqual([...out.reset].sort(), ['appearance', 'band.edge', 'band.fields', 'confirmedLocations', 'search.indexWorkers', 'zoom']);
  assert.deepEqual(out.settings, { ...DEFAULT_SETTINGS, updates: 'off', 'panes.detail': false });
  const valid = { 'search.indexWorkers': 4, confirmedLocations: ['a'.repeat(64)], 'band.fields': ['source-path', 'harness'], zoom: 67 };
  assert.deepEqual(sc.resolveSettingsWithFallback(valid), { settings: { ...DEFAULT_SETTINGS, ...valid }, reset: [] });
  assert.equal(count(settingsView(sc, { reset: ['zoom'] }), 'role="status"'), 1, 'the reset setting is reported');
});

test('REQ-UI-227 Restore Defaults confirms, then resets only its section and never a library location', async () => {
  const sc = await load<typeof Screens>('../src/renderer/screens.ts');
  const cur = { ...DEFAULT_SETTINGS, appearance: 'dark', zoom: 150, 'band.edge': 'left', confirmedLocations: ['a'.repeat(64)], 'search.semantic': false };
  const restore = (s: string): unknown => sc.restoreSectionDefaults(cur as never, s as never);
  assert.deepEqual(restore('appearance'), { ...cur, appearance: 'system', zoom: 100 });
  assert.deepEqual(restore('band'), { ...cur, 'band.edge': 'top' });
  assert.deepEqual(restore('search'), { ...cur, 'search.semantic': true });
  assert.deepEqual(restore('library'), { ...cur, confirmedLocations: [] });
  const html = settingsView(sc, { confirming: 'appearance' });
  for (const want of ['<dialog', 'open=""', 'aria-modal="true"', '>Confirm<', '>Cancel<']) assert.ok(html.includes(want), want);
});
