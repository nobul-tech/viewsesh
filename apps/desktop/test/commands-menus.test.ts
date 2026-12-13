// RED tests for Wave 5F-4 command table, application menus, shortcut rules, record reference and Go to Record (F-UI-200; RFC-0011 REQ-UI-212 to 214, 238, 239).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as wm from '../src/main/window-menu.ts';
import type * as Cmd from '../src/renderer/commands.ts';
import type * as Main from '../src/renderer/main.ts';
import type * as Screens from '../src/renderer/screens.ts';
import type * as Shared from '../src/shared/commands.ts';

const load = async <T>(p: string): Promise<T> => (await import(p).catch((e: unknown) => assert.fail(String(e)))) as T;
const [SHARED, CMD] = ['../src/shared/commands.ts', '../src/renderer/commands.ts'];
const PLATFORMS = ['darwin', 'win32', 'linux'] as const;
type P = (typeof PLATFORMS)[number];
type Entry = Shared.CommandEntry;
const noop = (): void => undefined;
const esc = (s: string): string => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const CTX = { libraryOpen: false, sessionOpen: false, recordActive: false, searchResultOpen: false, indexingPaused: false, semanticAvailable: false };
const shell = { openExternal: noop, openPath: () => '', showItemInFolder: noop };
const menuOf = (platform: P, extra: Record<string, unknown> = {}) =>
  wm.buildApplicationMenuTemplate({
    platform,
    flavour: 'release',
    onCommand: noop,
    shell,
    getLogDirectory: () => 'logs',
    listDir: () => [],
    ...extra,
  } as wm.BuildMenuOptions);
const flat = (items: readonly wm.MenuItemSpec[]): wm.MenuItemSpec[] => items.flatMap((i) => [i, ...flat(i.submenu ?? [])]);
const ids = (items?: readonly wm.MenuItemSpec[]): string[] => (items ?? []).flatMap((i) => (i.id ? [i.id] : []));
const prefixed = (prefix: string, names: string): string[] => names.split(' ').map((x) => `${prefix}.${x}`);
const MENUS = {
  file: prefixed(
    'file',
    'add-folder open-handover export export-png export-pdf verify-library reparse pause-indexing resume-indexing reindex rebuild-keyword-index close-window',
  ),
  edit: prefixed('edit', 'copy-record-ref find find-next find-prev go-to-record'),
  view: prefixed('view', 'library-pane detail-panel status-bar provenance-band raw-text appearance zoom-in zoom-out zoom-actual'),
  help: prefixed('help', 'shortcuts methodology preserving notices show-logs-folder copy-diagnostics verbose-logging'),
};
// Design "Shortcuts": [macOS keys, Windows and Linux keys].
const KEYS: Record<string, [string[], string[]]> = {
  'file.add-folder': [['Command+O'], ['Control+O']],
  'file.export': [['Command+Shift+E'], ['Control+Shift+E']],
  'app.settings': [['Command+,'], ['Control+,']],
  'edit.find-next': [['Command+G'], ['F3']],
  'edit.find-prev': [['Command+Shift+G'], ['Shift+F3']],
  'help.shortcuts': [['Command+/'], ['Control+/', 'F1']],
  'key.context-menu': [['Shift+F10'], ['Shift+F10']],
  'record.raw': [[], []],
};
// [command, the context flag that flips it, enabled without that flag]
const WHEN: [string, keyof typeof CTX, boolean][] = [
  ['edit.find-next', 'searchResultOpen', false],
  ['edit.go-to-record', 'sessionOpen', false],
  ['file.pause-indexing', 'indexingPaused', true],
  ['file.resume-indexing', 'indexingPaused', false],
  ['file.reindex', 'semanticAvailable', false],
  ['edit.copy-record-ref', 'recordActive', false],
];
/** A seeded table entry: a File-menu command acting window-wide, with the same keys on every OS unless given per OS. */
const mk = (id: string, keys: readonly string[] | Partial<Record<P, readonly string[]>>, over: Partial<Entry> = {}): Entry => ({
  id,
  kind: 'command',
  label: `Test ${id}`,
  keys: Array.isArray(keys) ? { darwin: keys, win32: keys, linux: keys } : { darwin: [], win32: [], linux: [], ...keys },
  menu: { darwin: 'file', win32: 'file', linux: 'file' },
  scope: 'window',
  when: 'always',
  ...over,
});
const BIND = { kind: 'binding', menu: null } as const;
const RECORDS = ['line 1, offset 0:ab12', 'line 2, offset 40:ab34', 'line 3, offset 90:cd56'].map((r) => {
  const [locator = '', hash = ''] = r.split(':');
  return { locator, recordHash: hash.padEnd(64, '0') };
});

test('REQ-UI-212 one command table holds each entry with its label, keys per OS and condition, the menu takes its items from it, and unavailable rows show disabled', async () => {
  const [sh, cmd] = [await load<typeof Shared>(SHARED), await load<typeof Cmd>(CMD)];
  const norm = (k: string | undefined, p: P): string | undefined => k && sh.normalizeAccelerator(k, p);
  const byId = (id: string): Entry => sh.COMMAND_TABLE.find((e) => e.id === id) ?? assert.fail(`no ${id}`);
  assert.ok(Object.isFrozen(sh.COMMAND_TABLE) && Object.isFrozen(sh.COMMAND_LABELS));
  assert.equal(new Set(sh.COMMAND_TABLE.map((e) => e.id)).size, sh.COMMAND_TABLE.length, 'unique ids');
  for (const e of sh.COMMAND_TABLE) {
    assert.ok(e.label.length > 0 && e.label === sh.COMMAND_LABELS[e.id] && PLATFORMS.every((p) => Array.isArray(e.keys[p])), e.id);
    assert.ok(e.kind === 'command' || e.menu === null, `${e.id} is a key binding without a menu place`);
  }
  for (const [id, [mac, other]] of Object.entries(KEYS))
    for (const p of PLATFORMS) {
      const want = (p === 'darwin' ? mac : other).map((k) => norm(k, p));
      assert.deepEqual(
        byId(id).keys[p].map((k) => norm(k, p)),
        want,
        `${p} ${id}`,
      );
    }
  for (const p of PLATFORMS) {
    const items = flat(menuOf(p)).filter((i) => i.id !== undefined && i.id in sh.COMMAND_LABELS);
    for (const i of items) {
      const e = byId(i.id ?? '');
      assert.deepEqual([i.label, norm(i.accelerator, p)], [e.label, norm(e.keys[p][0], p)], `${p} ${i.id} label and accelerator`);
    }
    const missing = sh.COMMAND_TABLE.filter((e) => e.menu?.[p] != null && !(p === 'darwin' && e.id === 'app.quit') && !items.some((i) => i.id === e.id));
    assert.deepEqual(
      missing.map((e) => e.id),
      [],
      `${p}: every placed command is in the menu`,
    );
  }
  assert.equal(sh.isCommandEnabled(byId('file.add-folder'), CTX), true);
  for (const [id, flag, without] of WHEN)
    assert.deepEqual([sh.isCommandEnabled(byId(id), CTX), sh.isCommandEnabled(byId(id), { ...CTX, [flag]: true })], [without, !without], `${id} by ${flag}`);
  const open = { libraryOpen: true, sessionOpen: true, recordActive: true, searchResultOpen: true, indexingPaused: false, semanticAvailable: true };
  const [row, all] = [cmd.buildRowContextMenu(CTX), cmd.buildRowContextMenu(open)];
  const rowIds = ['record.provenance:Provenance', 'record.raw:Raw', 'view.raw-text:Raw Text', 'edit.copy-record-ref:Copy Record Reference'];
  assert.deepEqual(
    row.map((v) => `${v.id}:${v.label}`),
    rowIds,
  );
  const enabled = [row.filter((v) => v.id !== 'view.raw-text').map((v) => v.enabled), all.map((v) => v.enabled)];
  assert.deepEqual(enabled, [Array(3).fill(false), Array(4).fill(true)], 'disabled, never hidden');
});

test('REQ-UI-212 application menu items show disabled while their command is unavailable in the given context, never hidden', async () => {
  await load<typeof Shared>(SHARED);
  const gated = ['edit.find-next', 'edit.find-prev', 'edit.go-to-record', 'edit.copy-record-ref', 'file.resume-indexing', 'file.reindex'];
  const all = { libraryOpen: true, sessionOpen: true, recordActive: true, searchResultOpen: true, indexingPaused: true, semanticAvailable: true };
  for (const p of PLATFORMS) {
    const enabled = (extra?: Record<string, unknown>): unknown[] =>
      [...gated, 'file.add-folder'].map((id) => (flat(menuOf(p, extra)).find((i) => i.id === id) as { enabled?: unknown } | undefined)?.enabled);
    assert.deepEqual(enabled(), [...gated.map(() => false), true], `${p}: nothing open by default`);
    assert.deepEqual(enabled({ context: CTX }), [...gated.map(() => false), true], `${p}: nothing open`);
    assert.deepEqual(enabled({ context: all }), [...gated.map(() => true), true], `${p}: everything open`);
    const pause = flat(menuOf(p, { context: all })).find((i) => i.id === 'file.pause-indexing') as { enabled?: unknown } | undefined;
    assert.equal(pause?.enabled, false, `${p}: Pause Indexing shows disabled while indexing is paused`);
  }
});

test('REQ-UI-212 the Keyboard Shortcuts view lists every table entry that has keys on the OS, its keys in words', async () => {
  const [sh, cmd] = [await load<typeof Shared>(SHARED), await load<typeof Cmd>(CMD)];
  assert.deepEqual([cmd.formatKeys(['CommandOrControl+/', 'F1'], 'win32'), cmd.formatKeys(['CommandOrControl+O'], 'darwin')], ['Ctrl+/ or F1', 'Command+O']);
  for (const p of PLATFORMS) {
    const html = renderToStaticMarkup(createElement(cmd.KeyboardShortcutsView, { platform: p, onBack: noop }));
    const [keyed, rows] = [sh.COMMAND_TABLE.filter((e) => e.keys[p].length > 0), html.split('<tr').length - 1];
    assert.ok(keyed.length > 20 && (rows === keyed.length || rows === keyed.length + 1), `${p}: ${rows} rows for ${keyed.length} entries`);
    assert.match(html, /<h2[^>]*>Keyboard Shortcuts<\/h2>/);
    for (const e of keyed) assert.ok(html.includes(`>${esc(e.label)}<`) && html.includes(esc(cmd.formatKeys(e.keys[p], p))), `${p} ${e.id}`);
  }
});

test('REQ-UI-213 each OS gets the Design menus: macOS About, Settings… and Quit in the app menu; elsewhere Settings… and Exit in File, About in Help, & access keys', async () => {
  const sh = await load<typeof Shared>(SHARED);
  for (const p of PLATFORMS) {
    const [menu, mac] = [menuOf(p), p === 'darwin'];
    const sub = (i: number): readonly wm.MenuItemSpec[] => menu[mac ? i + 1 : i]?.submenu ?? [];
    const tops = mac ? ['viewsesh', 'File', 'Edit', 'View', 'Window', 'Help'] : ['&File', '&Edit', '&View', '&Window', '&Help'];
    assert.deepEqual(
      menu.map((m) => m.label),
      tops,
      `${p} menu bar`,
    );
    const help = mac ? MENUS.help : [...MENUS.help, 'help.about'];
    const want = [mac ? MENUS.file : [...MENUS.file, 'app.settings', 'app.quit'], MENUS.edit, MENUS.view, help];
    assert.deepEqual([ids(sub(0)), ids(sub(1)), ids(sub(2)), ids(sub(4))], want, `${p} File, Edit, View, Help`);
    const roles = [sub(1).flatMap((i) => (i.role ? [i.role] : [])), menu[mac ? 4 : 3]?.role, sub(3).map((i) => i.role)];
    assert.deepEqual(roles, [['undo', 'redo', 'cut', 'copy', 'paste', 'selectAll'], 'windowMenu', ['minimize', 'zoom']], `${p} roles`);
    const host = mac ? (menu[0]?.submenu ?? []) : sub(0);
    const settings = host.find((i) => i.id === 'app.settings');
    const shortcut = sh.normalizeAccelerator(mac ? 'Command+,' : 'Control+,', p);
    assert.deepEqual([settings?.label, sh.normalizeAccelerator(settings?.accelerator ?? '', p)], ['Settings…', shortcut], `${p} Settings…`);
    if (mac) assert.deepEqual([ids(host), host.at(-1)?.role, host[0]?.label], [['help.about', 'app.settings'], 'quit', 'About viewsesh']);
    else assert.deepEqual([host.at(-1)?.label, host.at(-1)?.role, sub(4).at(-1)?.label], ['Exit', 'quit', 'About viewsesh']);
  }
});

test('REQ-UI-214 the table is clean on each OS and seeded clashes, reserved keys, modifier-less shortcuts and lone character keys are reported', async () => {
  const sh = await load<typeof Shared>(SHARED);
  const v = (p: P, table: readonly Entry[]): readonly string[] => sh.validateCommandTable(p, table);
  const other = { win32: ['CommandOrControl+K'], linux: ['CommandOrControl+K'] };
  const [session, library] = [{ ...BIND, scope: 'session' } as const, { ...BIND, scope: 'library' } as const];
  const bad: [string, readonly P[], Entry[]][] = [
    ['a letter key alone', PLATFORMS, [mk('t.letter', ['K'], session)]],
    ['a digit with only Shift', PLATFORMS, [mk('t.shift', ['Shift+1'], session)]],
    ['F10', ['win32', 'linux'], [mk('t.f10', ['F10'])]],
    ['Command+question mark', ['darwin'], [mk('t.q', { darwin: ['Shift+Command+/'], ...other })]],
    ['Command+question mark, spelled another way', ['darwin'], [mk('t.q2', { darwin: ['CommandOrControl+Shift+/'], ...other })]],
    ['the Copy role key', PLATFORMS, [mk('t.copy', ['CommandOrControl+C'])]],
    ['a shared key across window and session', PLATFORMS, [mk('t.a', ['CommandOrControl+K']), mk('t.b', ['CommandOrControl+K'], { scope: 'session' })]],
    ['a shared key in one region', PLATFORMS, [mk('t.c', ['F7'], library), mk('t.d', ['F7'], library)]],
    ['Control+K beside CommandOrControl+K', ['win32', 'linux'], [mk('t.g', ['CommandOrControl+K']), mk('t.h', ['Control+K'])]],
    ['a shortcut without Command or Control', PLATFORMS, [mk('t.alt', ['Alt+K'])]],
    ['a command without menu place or row', PLATFORMS, [mk('t.nomenu', ['CommandOrControl+K'], { menu: null })]],
    ['an empty label', PLATFORMS, [mk('t.nolabel', ['CommandOrControl+K'], { label: '' })]],
  ];
  const clean = [mk('t.ok', ['CommandOrControl+K']), mk('t.fn', ['F5']), mk('t.esc', ['Escape'], session)];
  const apart = [mk('t.e', ['F7'], library), mk('t.f', ['F7'], { ...BIND, scope: 'detail' })];
  for (const p of PLATFORMS) {
    assert.deepEqual([sh.validateCommandTable(p), v(p, [...clean, ...apart])], [[], []], `${p}: COMMAND_TABLE and a clean seed`);
    for (const [what, fails, table] of bad) {
      const msgs = v(p, table);
      const named = fails.includes(p) ? table.every((e) => msgs.some((m) => m.includes(e.id))) : msgs.length === 0;
      assert.ok(named, `${what} on ${p}: ${msgs.join('; ') || 'no message'}`);
    }
    // Independent of validateCommandTable: WCAG 2.1.4 and the modifier rule over the real table.
    for (const e of sh.COMMAND_TABLE)
      for (const k of e.keys[p]) {
        const [mods, last] = [k.split('+').slice(0, -1), k.split('+').at(-1) ?? ''];
        assert.ok(last.length > 1 || mods.some((m) => m !== 'Shift'), `${p} ${e.id} ${k} is a character key alone or with Shift`);
        const held = mods.some((m) => /^(?:CommandOrControl|CmdOrCtrl|Command|Cmd|Control|Ctrl)$/.test(m)) || /^F(?:[1-9]|1\d|2[0-4])$/.test(last);
        assert.ok(e.kind === 'binding' || held, `${p} ${e.id} ${k} holds neither Command nor Control`);
      }
  }
  const n = sh.normalizeAccelerator;
  assert.deepEqual(
    [n('CommandOrControl+Shift+E', 'darwin'), n('CommandOrControl+Shift+E', 'win32'), n('Command+K', 'darwin') === n('Control+K', 'darwin')],
    [n('Shift+Command+E', 'darwin'), n('Shift+Control+E', 'win32'), false],
  );
  const reserved = sh.RESERVED_SHORTCUTS;
  assert.deepEqual([reserved.darwin.includes(n('Shift+Command+/', 'darwin')), reserved.darwin.includes('F10')], [true, false]);
  assert.deepEqual([reserved.win32.includes('F10'), reserved.linux.includes('F10')], [true, true]);
});

test('REQ-UI-238 Copy Record Reference gives five labelled plain-text lines from the record and acts only on an active record', async () => {
  const [sh, cmd] = [await load<typeof Shared>(SHARED), await load<typeof Cmd>(CMD)];
  const [hash, root] = ['ab'.repeat(32), 'cd'.repeat(32)];
  const rec = { harness: 'claude-code', transcriptIdentity: 'transcript-0001', locator: 'line 3, offset 120', recordHash: hash, sessionContentRoot: root };
  const lines = ['Harness: claude-code', 'Transcript: transcript-0001', 'Locator: line 3, offset 120', `Record hash: ${hash}`, `Session content root: ${root}`];
  assert.deepEqual(cmd.formatRecordReference(rec).trimEnd().split(/\r?\n/), lines);
  assert.ok(cmd.formatRecordReference({ ...rec, harness: 'a<b>&c' }).includes('Harness: a<b>&c'), 'plain text, never markup');
  const e = sh.COMMAND_TABLE.find((x) => x.id === 'edit.copy-record-ref') ?? assert.fail('no edit.copy-record-ref');
  assert.deepEqual([e.label, e.row, e.menu?.darwin, e.menu?.win32], ['Copy Record Reference', true, 'edit', 'edit']);
  const keys = PLATFORMS.map((p) => e.keys[p].map((k) => sh.normalizeAccelerator(k, p)));
  assert.deepEqual(
    keys,
    PLATFORMS.map((p) => [sh.normalizeAccelerator('CommandOrControl+Shift+C', p)]),
  );
});

test('REQ-UI-238 the app writes the active record reference to the clipboard once on Copy Record Reference, and nothing without an active record', async () => {
  const main = await load<typeof Main>('../src/renderer/main.ts');
  assert.equal(typeof main.App, 'function');
  const [hash, root] = ['ab'.repeat(32), 'cd'.repeat(32)];
  const rec = { harness: 'claude-code', transcriptIdentity: 'transcript-0001', locator: 'line 3, offset 120', recordHash: hash, sessionContentRoot: root };
  const lines = ['Harness: claude-code', 'Transcript: transcript-0001', 'Locator: line 3, offset 120', `Record hash: ${hash}`, `Session content root: ${root}`];
  /** Renders the app, then sends the command through `commandRef`, the handler its menus, row menu and preload bridge call. */
  const copied = (activeRecord?: typeof rec): string[][] => {
    const [ref, written] = [{} as { current?: (id: string) => void }, [] as string[]];
    const props = { platform: 'linux', firstRun: false, sessions: [], activeRecord, commandRef: ref, writeClipboard: (t: string) => void written.push(t) };
    renderToStaticMarkup(createElement(main.App as never, props as never));
    ref.current?.('edit.copy-record-ref');
    return written.map((t) => t.trimEnd().split(/\r?\n/));
  };
  assert.deepEqual([copied(rec), copied()], [[lines], []]);
});

test('REQ-UI-239 Go to Record finds an exact locator or a record hash prefix, lists several matches and says when none matches', async () => {
  const cmd = await load<typeof Cmd>(CMD);
  const [r1, r2, r3] = RECORDS;
  const cases: [string, string, unknown[]][] = [
    ['line 2, offset 40', 'single', [r2]],
    ['  AB12 ', 'single', [r1]],
    ['ab', 'multiple', [r1, r2]],
    ['cd56', 'single', [r3]],
    ['line 2', 'none', []],
    ['ef', 'none', []],
  ];
  for (const [q, status, matches] of cases) assert.deepEqual(cmd.findMatchingRecords(RECORDS, q), { status, matches }, JSON.stringify(q));
  const sc = await load<typeof Screens>('../src/renderer/screens.ts');
  const dialog = (query: string): string =>
    renderToStaticMarkup(createElement(sc.GoToRecordDialog, { records: RECORDS, query, onQueryChange: noop, onGo: noop, onClose: noop }));
  const many = dialog('ab');
  for (const want of ['<dialog', 'aria-modal="true"', '<label', '<input', '>Go<', '>Close<', 'line 1, offset 0', 'line 2, offset 40'])
    assert.ok(many.includes(want), want);
  assert.equal(/<dialog[^>]*\sopen\b/.test(many), false, 'the dialog opens with showModal, not the open attribute (REQ-UI-216)');
  assert.deepEqual([many.includes('line 3, offset 90'), many.split('<button').length - 1], [false, 4], 'two match buttons, Go and Close');
  assert.ok(dialog('ef').includes('No record matches'));
});
