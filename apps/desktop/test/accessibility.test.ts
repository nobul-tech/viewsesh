// RED tests for Wave 5F-4 keyboard reach, region focus order, title-free views and accessibility wording (F-UI-215; RFC-0011 REQ-UI-215, 216, 224, 237).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement, type FunctionComponent, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type * as Docs from '../src/renderer/bundled-docs.ts';
import type * as Cmd from '../src/renderer/commands.ts';
import type * as Main from '../src/renderer/main.ts';
import type * as Screens from '../src/renderer/screens.ts';
import type * as Strings from '../src/renderer/strings.ts';
import type * as Shared from '../src/shared/commands.ts';

const load = async <T>(p: string): Promise<T> => (await import(p).catch((e: unknown) => assert.fail(String(e)))) as T;
const PLATFORMS = ['darwin', 'win32', 'linux'] as const;
const noop = (): void => undefined;
const html = (C: unknown, props: Record<string, unknown>): string => renderToStaticMarkup(createElement(C as FunctionComponent, props as never));
const esc = (s: string): string =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#x27;');
const CTX = { libraryOpen: false, sessionOpen: false, recordActive: false, searchResultOpen: false, indexingPaused: false, semanticAvailable: false };
const SESSIONS = [
  { id: 's1', harness: 'claude-code', contentRootPrefix: 'c0ffee12', latestParsedInstant: '2026-12-01T10:00:00Z', recordCount: 3 },
  { id: 's2', harness: 'codex', contentRootPrefix: 'decade34', latestParsedInstant: null, recordCount: 1 },
];
const ABOUT = {
  version: '0.1.0',
  buildHash: 'b'.repeat(40),
  updateMode: 'notify',
  updateModeSource: 'settings',
  lastCheck: null,
  buildDateIso: '2026-01-01T00:00:00Z',
};
const PHRASE = 'designed and tested against WCAG 2.2 AA';
const wordingOk = (t: string): boolean => !/conform|complian/i.test(t) && (!/accessib|wcag/i.test(t) || t.includes(PHRASE));
const leaves = (v: unknown): string[] => (typeof v === 'string' ? [v] : typeof v === 'object' && v !== null ? Object.values(v).flatMap(leaves) : []);
type El = ReactElement<{ children?: unknown; onCancel?: (e: unknown) => void }>;
const isEl = (n: unknown): n is El => typeof n === 'object' && n !== null && 'props' in n;
/** Calls nested function components so the host elements they return can be inspected. */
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
function run(C: unknown, props: Record<string, unknown>): { tree: unknown; html: string } {
  let tree: unknown;
  const Wrapper = (): ReactElement => {
    const out = (C as (p: unknown) => ReactElement)(props);
    tree = expand(out);
    return out;
  };
  return { html: renderToStaticMarkup(createElement(Wrapper)), tree };
}

test('REQ-UI-215 every command has a menu or row place on each OS, the table validates, and the toolbar holds only native buttons', async () => {
  const sh = await load<typeof Shared>('../src/shared/commands.ts');
  const cmd = await load<typeof Cmd>('../src/renderer/commands.ts');
  for (const p of PLATFORMS) {
    assert.deepEqual(sh.validateCommandTable(p), [], `${p} command table`);
    const unplaced = sh.COMMAND_TABLE.filter((e) => e.kind === 'command' && e.menu?.[p] == null && e.row !== true).map((e) => e.id);
    assert.deepEqual(unplaced, [], `${p}: commands with no menu item or row place`);
  }
  for (const e of sh.COMMAND_TABLE) assert.ok(e.label.length > 0 && e.label === sh.COMMAND_LABELS[e.id], `${e.id} label`);
  const ids = ['file.add-folder', 'file.export', 'view.provenance-band', 'view.raw-text', 'edit.find'];
  assert.deepEqual(
    cmd.buildToolbarCommands(CTX).map((v) => v.id),
    ids,
  );
  const m = await load<typeof Main>('../src/renderer/main.ts');
  assert.equal(typeof m.App, 'function');
  const app = html(m.App, { platform: 'linux', firstRun: false, sessions: SESSIONS });
  const at = app.search(/<div[^>]*role="toolbar"/);
  assert.ok(at >= 0 && app.slice(at, at + 80).includes('aria-label="Toolbar"'), 'a labelled toolbar');
  const ends = ['<nav', '<main'].map((t) => app.indexOf(t, at)).filter((i) => i > at);
  const bar = app.slice(at, Math.min(...ends));
  assert.deepEqual([(bar.match(/<button/g) ?? []).length, (bar.match(/<button type="button"/g) ?? []).length], [5, 5], 'five native toolbar buttons');
  for (const id of ids) assert.ok(bar.includes(esc(sh.COMMAND_LABELS[id] ?? '?')), `toolbar ${id}`);
});

test('REQ-UI-216 F6 and Shift+F6 cycle the shown regions in RFC-0011 order, skipping hidden ones and wrapping', async () => {
  await load<typeof Shared>('../src/shared/commands.ts');
  const cmd = await load<typeof Cmd>('../src/renderer/commands.ts');
  const ALL = ['toolbar', 'library', 'band', 'session', 'detail', 'status'] as const;
  assert.deepEqual(cmd.REGION_F6_ORDER, ALL);
  const next = cmd.nextRegionFocus;
  assert.deepEqual([next(ALL, 'toolbar'), next(ALL, 'session'), next(ALL, 'status')], ['library', 'detail', 'toolbar']);
  assert.deepEqual([next(ALL, 'toolbar', true), next(ALL, 'library', true)], ['status', 'toolbar']);
  assert.deepEqual([next(['status', 'session', 'toolbar'], 'toolbar'), next(['toolbar', 'session', 'status'], 'session', true)], ['session', 'toolbar']);
  assert.deepEqual([next(['session'], 'session'), next([], 'toolbar')], ['session', null]);
  for (const p of PLATFORMS) {
    const keys = (id: string): unknown => cmd.COMMAND_TABLE.find((e) => e.id === id)?.keys[p];
    assert.deepEqual([keys('key.next-region'), keys('key.prev-region'), keys('key.back')], [['F6'], ['Shift+F6'], ['Escape']], p);
  }
});

test('REQ-UI-216 dialogs open modal, not by the open attribute, and their cancel (Escape) is prevented and closes only the dialog', async () => {
  const sc = await load<typeof Screens>('../src/renderer/screens.ts');
  const calls: string[] = [];
  const on = (name: string) => () => void calls.push(name);
  const goTo = run(sc.GoToRecordDialog, { records: [], query: '', onQueryChange: noop, onGo: on('go'), onClose: on('close') });
  const settings = run(sc.SettingsView, {
    ...{ settings: sc.DEFAULT_RENDERER_SETTINGS, reset: [], confirming: 'appearance', onChange: on('change'), onRestoreSection: on('restore') },
    ...{ onConfirmRestore: on('confirm'), onCancelRestore: on('cancel'), onBack: on('back') },
  });
  const prevented: number[] = [];
  for (const [name, v] of [
    ['Go to Record', goTo],
    ['Restore Defaults confirmation', settings],
  ] as const) {
    assert.equal(/<dialog[^>]*\sopen\b/.test(v.html), false, `${name} opens with showModal, not the open attribute`);
    const dialog = els(v.tree).find((e) => e.type === 'dialog');
    assert.equal(typeof dialog?.props.onCancel, 'function', `${name} handles the dialog's cancel event`);
    let n = 0;
    dialog?.props.onCancel?.({ type: 'cancel', preventDefault: () => void n++, stopPropagation: noop });
    prevented.push(n);
  }
  assert.deepEqual(
    [prevented, calls],
    [
      [1, 1],
      ['close', 'cancel'],
    ],
    'Escape closes only the dialog and cancelling the confirmation clears it',
  );
});

test('REQ-UI-216 the app closes an overlay view on Escape only when no dialog or handler has taken the key', async () => {
  const m = await load<typeof Main>('../src/renderer/main.ts');
  const guard = (m as unknown as Record<string, unknown>).isOverlayEscape as ((e: unknown) => boolean) | undefined;
  assert.equal(typeof guard, 'function', 'main.ts exports isOverlayEscape, the guard its keydown handler uses');
  const [outside, inDialog] = [{ closest: () => null }, { closest: (s: string) => (s.includes('dialog') ? {} : null) }];
  const cases: [Record<string, unknown>, boolean][] = [
    [{ key: 'Escape', defaultPrevented: false, target: outside }, true],
    [{ key: 'Escape', defaultPrevented: false, target: null }, true],
    [{ key: 'Escape', defaultPrevented: true, target: outside }, false],
    [{ key: 'Escape', defaultPrevented: false, target: inDialog }, false],
    [{ key: 'Enter', defaultPrevented: false, target: outside }, false],
  ];
  assert.deepEqual(
    cases.map(([e]) => guard?.(e)),
    cases.map(([, want]) => want),
  );
});

test('REQ-UI-224 no rendered view puts information in a title attribute', async () => {
  const [d, cmd, sc] = [
    await load<typeof Docs>('../src/renderer/bundled-docs.ts'),
    await load<typeof Cmd>('../src/renderer/commands.ts'),
    await load<typeof Screens>('../src/renderer/screens.ts'),
  ];
  const m = await load<typeof Main>('../src/renderer/main.ts');
  assert.equal(typeof m.App, 'function');
  const status = {
    libraryName: 'Library',
    libraryVariable: 'VIEWSESH_LIBRARY',
    jobs: [{ id: 'j1', label: 'Ingest' }],
    onCancelJob: noop,
    reparseCount: 2,
    onReparse: noop,
  };
  const status2 = {
    update: { version: '0.1.1' },
    onRestart: noop,
    indexing: { examined: 5, total: 9, paused: false },
    onPauseIndexing: noop,
    onResumeIndexing: noop,
  };
  const settings = { settings: sc.DEFAULT_RENDERER_SETTINGS, reset: ['zoom'], confirming: 'appearance', onChange: noop, onRestoreSection: noop };
  const views: [string, unknown, Record<string, unknown>][] = [
    ['shortcuts', cmd.KeyboardShortcutsView, { platform: 'win32', onBack: noop }],
    ['document', d.BundledDocumentView, { docId: 'preserving-agent-sessions', onBack: noop }],
    ['first run', sc.FirstRunView, { onContinue: noop, onOpenDoc: noop, onChooseLocation: noop }],
    ['empty', sc.EmptyLibraryView, { onAddFolder: noop }],
    ['library', sc.LibraryPane, { sessions: SESSIONS, selectedIds: ['s1', 's2'], onSelectionChange: noop }],
    ['detail', sc.DetailPanel, { title: 'Record', entries: [{ label: 'Locator', value: 'line 1, offset 0' }], onClose: noop }],
    ['status', sc.StatusBar, { ...status, ...status2, locationWarning: 'synced', failure: 'Settings: could not be read. Choose Restore Defaults.' }],
    ['settings', sc.SettingsView, { ...settings, onConfirmRestore: noop, onCancelRestore: noop }],
    ['about', sc.AboutView, { ...ABOUT, nowIso: '2026-12-13T00:00:00Z', onBack: noop }],
    [
      'go to',
      sc.GoToRecordDialog,
      { records: [{ locator: 'line 1, offset 0', recordHash: 'ab'.repeat(32) }], query: 'ab', onQueryChange: noop, onGo: noop, onClose: noop },
    ],
    ...['none', 'settings', 'about', 'shortcuts', 'doc:methodology'].map((o): [string, unknown, Record<string, unknown>] => [
      `app ${o}`,
      m.App,
      { platform: 'darwin', firstRun: false, sessions: SESSIONS, overlay: o, about: { ...ABOUT, nowIso: '2026-12-13T00:00:00Z', onBack: noop } },
    ]),
  ];
  for (const [name, C, props] of views) assert.equal(/\stitle=/.test(html(C, props)), false, `${name} view uses a title attribute`);
});

test('REQ-UI-237 the statement and every string say designed and tested against WCAG 2.2 AA and how, and a conformance claim throws', async () => {
  const [s, sc] = [await load<typeof Strings>('../src/renderer/strings.ts'), await load<typeof Screens>('../src/renderer/screens.ts')];
  const st = s.ACCESSIBILITY_STATEMENT;
  assert.ok(
    st.includes(PHRASE) && /axe-core/i.test(st) && /keyboard/i.test(st) && /screen.reader/i.test(st) && wordingOk(st),
    'statement names how it is tested',
  );
  const all = [...leaves(s.STRINGS), ...s.FIRST_RUN_NOTICES.map((n) => n.text)];
  assert.ok(all.length > 40, 'the string table is walked');
  for (const t of all) assert.ok(wordingOk(t), `string breaks REQ-UI-237: ${t}`);
  for (const t of [...all, st]) assert.doesNotThrow(() => s.assertAccessibilityWording(t), t);
  for (const bad of ['viewsesh conforms to WCAG 2.2 AA.', 'WCAG 2.2 AA compliant.', 'Full accessibility support.', `${PHRASE}, in full compliance.`])
    assert.throws(() => s.assertAccessibilityWording(bad), bad);
  const about = html(sc.AboutView, { ...ABOUT, nowIso: '2026-12-13T00:00:00Z', onBack: noop });
  assert.ok(about.includes(esc(st)), 'About shows the accessibility statement');
});
