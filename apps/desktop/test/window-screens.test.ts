// RED tests for Wave 5F-4 window landmarks, empty state, library selection, detail panel, views, status bar, errors and the string table (F-UI-200; RFC-0011 REQ-UI-200 to 211).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement, type FunctionComponent, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type * as Docs from '../src/renderer/bundled-docs.ts';
import type * as Cmd from '../src/renderer/commands.ts';
import type * as Main from '../src/renderer/main.ts';
import type * as Screens from '../src/renderer/screens.ts';
import type * as Strings from '../src/renderer/strings.ts';

const load = async <T>(p: string): Promise<T> => (await import(p).catch((e: unknown) => assert.fail(String(e)))) as T;
const [STR, SCR, CMD, MAIN] = ['../src/renderer/strings.ts', '../src/renderer/screens.ts', '../src/renderer/commands.ts', '../src/renderer/main.ts'];
const noop = (): void => undefined;
const esc = (s: string): string => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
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
const texts = (tree: unknown, keep: (e: El) => boolean): string[] => els(tree).flatMap((e) => (keep(e) ? [textOf(e.props.children)] : []));
const press = (tree: unknown, label: string): void => {
  const b = els(tree).find((e) => e.type === 'button' && textOf(e.props.children) === label);
  assert.ok(b, `a ${label} button`);
  b.props.onClick?.({ preventDefault: noop, stopPropagation: noop });
};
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
/** Renders `C(props(pass))` inside a wrapper so hooks run; a state update from a handler `step` calls re-runs the render as the next pass (React render-phase updates). `shallow` hands `step` the unexpanded tree, so passes that swap nested components keep one hook count. */
function passes(C: (p: never) => ReactElement, props: (pass: number) => unknown, step: (pass: number, tree: unknown) => void, shallow = false): string {
  let pass = 0;
  const Wrapper = (): ReactElement => {
    const out = C(props(pass) as never);
    step(pass++, shallow ? out : expand(out));
    return out;
  };
  return renderToStaticMarkup(createElement(Wrapper));
}
const session = (id: string, harness: string, contentRootPrefix: string, latestParsedInstant: string | null) => ({
  id,
  harness,
  contentRootPrefix,
  latestParsedInstant,
  recordCount: 2,
});
const SESSIONS = [
  session('s1', 'claude-code', 'c0ffee12aa34', '2026-12-01T10:00:00Z'),
  session('s2', 'codex', 'decade34bb56', null),
  session('s3', 'cursor', '0badf00d0001', '2026-12-05T08:00:00Z'),
  session('s4', 'antigravity', '0badf00d0000', '2026-12-05T08:00:00Z'),
];
const appHtml = async (props: Record<string, unknown>): Promise<string> => {
  const m = await load<typeof Main>(MAIN);
  assert.equal(typeof m.App, 'function');
  return renderToStaticMarkup(
    createElement(m.App as unknown as FunctionComponent, { platform: 'linux', firstRun: false, sessions: SESSIONS, ...props } as never),
  );
};
const tagAt = (html: string, tag: string, attrs: readonly string[]): number => html.search(new RegExp(`<${tag}${attrs.map((a) => `(?=[^>]*${a})`).join('')}`));
const ascending = (at: readonly number[]): boolean => (at[0] ?? -1) >= 0 && at.every((i, k) => k === 0 || i > (at[k - 1] ?? 0));
const STATUS = { libraryName: 'Evidence library', libraryVariable: 'VIEWSESH_LIBRARY', reparseCount: 2, update: { version: '0.1.1' } };
const BUSY = { ...STATUS, jobs: [{ id: 'j1', label: 'Ingest notes' }], indexing: { examined: 5, total: 9, paused: false }, locationWarning: 'synced' };
const HANDLERS = ['onCancelJob', 'onReparse', 'onRestart', 'onPauseIndexing', 'onResumeIndexing'];
const ABOUT = { version: '0.1.0', buildHash: 'b'.repeat(40), updateMode: 'notify', updateModeSource: 'settings', lastCheck: null };
const DATES = { buildDateIso: '2026-12-01T00:00:00Z', nowIso: '2026-12-13T00:00:00Z' };

test('REQ-UI-200 the main window holds labelled toolbar, library, session and status landmarks in Design order, sessions newest first', async () => {
  const [s, sc] = [await load<typeof Strings>(STR), await load<typeof Screens>(SCR)];
  const labels = { toolbar: 'Toolbar', library: 'Library', session: 'Session', detail: 'Details', status: 'Status bar' };
  for (const [k, v] of Object.entries(labels)) assert.equal((s.STRINGS.regions as Record<string, string>)[k], v, `region ${k}`);
  const app = await appHtml({});
  const nav = tagAt(app, 'nav', ['aria-label="Library"']);
  const at = [tagAt(app, 'div', ['role="toolbar"', 'aria-label="Toolbar"']), nav, tagAt(app, 'main', ['aria-label="Session"'])];
  assert.ok(ascending([...at, tagAt(app, 'footer', ['aria-label="Status bar"'])]), `landmarks in order: ${at.join(', ')}`);
  const input = structuredClone(SESSIONS);
  assert.deepEqual([sc.sortLibrarySessions(input).map((x) => x.id), input], [['s4', 's3', 's1', 's2'], SESSIONS], 'newest first, input untouched');
  const prefixes = ['0badf00d0000', '0badf00d0001', 'c0ffee12aa34', 'decade34bb56'];
  assert.ok(ascending(prefixes.map((p) => app.indexOf(p, nav))), 'the library pane lists newest first');
});

test('REQ-UI-201 an empty library shows a heading, an Add Folder… button that asks for a folder, and the drop hint', async () => {
  const [s, sc] = [await load<typeof Strings>(STR), await load<typeof Screens>(SCR)];
  const hint = s.STRINGS.empty.dropHint;
  assert.ok(/drop/i.test(hint) && /folder/i.test(hint) && /window/i.test(hint), hint);
  let asked = 0;
  const { tree, html } = run(sc.EmptyLibraryView, { onAddFolder: () => void asked++ });
  assert.match(html, /<h[1-3][^>]*>No sessions yet<\/h[1-3]>/);
  assert.ok(html.includes(esc(hint)) && html.includes('<button type="button"'));
  press(tree, 'Add Folder…');
  assert.equal(asked, 1);
  assert.deepEqual([(await appHtml({ sessions: [] })).includes('No sessions yet'), (await appHtml({})).includes('No sessions yet')], [true, false]);
});

test('REQ-UI-203 one session selected and unchanged for 300 ms opens it, a change restarts the wait, several open none and are counted', async () => {
  const sc = await load<typeof Screens>(SCR);
  const pending = new Map<number, { fn: () => void; ms: number }>();
  let n = 0;
  const timers = {
    setTimeout: (fn: () => void, ms: number): number => pending.set(++n, { fn, ms }).size && n,
    clearTimeout: (h: unknown) => pending.delete(h as number),
  };
  const waits = (): number[] => [...pending.values()].map((t) => t.ms);
  const fire = (): void => {
    for (const [k, t] of [...pending]) if (pending.delete(k)) t.fn();
  };
  const opened: string[] = [];
  const select = sc.createSelectionOpener((id) => void opened.push(id), undefined, timers);
  select(['s1']);
  assert.deepEqual(waits(), [300]);
  select(['s2']);
  fire();
  assert.deepEqual(opened, ['s2'], 'a change cancels the earlier wait');
  for (const sel of [['s1', 's2'], ['s3'], []]) select(sel);
  fire();
  assert.deepEqual(opened, ['s2'], 'several or no selected sessions open nothing');
  sc.createSelectionOpener((id) => void opened.push(id), 50, timers)(['s4']);
  assert.deepEqual(waits(), [50]);
  fire();
  assert.deepEqual(opened, ['s2', 's4']);
  const pane = (sel: string[]) => run(sc.LibraryPane, { sessions: SESSIONS, selectedIds: sel, onSelectionChange: noop });
  const two = pane(['s1', 's3']);
  assert.ok(tagAt(two.html, 'ul', ['role="listbox"', 'aria-multiselectable="true"', 'aria-label="Library"']) >= 0, 'a labelled multi-select list box');
  assert.deepEqual([two.html.split('role="option"').length - 1, two.html.split('aria-selected="true"').length - 1], [4, 2]);
  const status = (t: unknown): string[] => texts(t, (e) => e.props.role === 'status');
  assert.deepEqual([status(two.tree), status(pane(['s1']).tree)], [['2 selected'], []]);
});

test('REQ-UI-204 REQ-UI-211 the detail panel lists labels and inert lang="" values beside the session view, and Close calls onClose', async () => {
  const sc = await load<typeof Screens>(SCR);
  let closed = 0;
  const entries = [
    { label: 'Locator', value: 'line 1, offset 0' },
    { label: 'Content', value: '<img src=x onerror=alert(1)>' },
  ];
  const { tree, html } = run(sc.DetailPanel, { title: 'Record provenance', entries, onClose: () => void closed++ });
  assert.match(html, /<h[2-4][^>]*>Record provenance<\/h[2-4]>/);
  assert.deepEqual([html.includes('<dl'), texts(tree, (e) => e.type === 'dt')], [true, ['Locator', 'Content']]);
  const lang = texts(tree, (e) => e.props.lang === '');
  assert.ok(entries.every((e) => lang.includes(e.value)) && html.includes(esc(entries[1]?.value ?? '')) && !html.includes('<img'), 'inert lang="" values');
  press(tree, 'Close');
  assert.equal(closed, 1);
});

test('REQ-UI-204 the detail panel closes with Close and opens again for each new detail the app is given', async () => {
  const m = await load<typeof Main>(MAIN);
  assert.equal(typeof m.App, 'function');
  const [a, b] = ['Record A', 'Record B'].map((title) => ({ title, entries: [{ label: 'Locator', value: `${title} locator` }] }));
  /** Pass 0 shows `a` and presses Close; pass 1 gives the app `next`. */
  const shown = (next: unknown): boolean[] => {
    const out: boolean[] = [];
    const props = (pass: number) => ({ platform: 'linux', firstRun: false, sessions: SESSIONS, detail: pass === 0 ? a : next });
    passes(m.App, props, (pass, tree) => {
      out.push(/Record [AB] locator/.test(textOf(tree)));
      if (pass === 0) press(tree, 'Close');
    });
    return out;
  };
  assert.deepEqual(shown(a), [true, false], 'Close closes the panel');
  assert.deepEqual(shown(b), [true, true], 'a new detail opens the panel again');
});

test('REQ-UI-205 the View menu has one command each for the library pane, detail panel and status bar, and hidden panes leave the window', async () => {
  const [cmd, sc] = [await load<typeof Cmd>(CMD), await load<typeof Screens>(SCR)];
  const views = { 'view.library-pane': 'Library Pane', 'view.detail-panel': 'Detail Panel', 'view.status-bar': 'Status Bar' };
  for (const [id, label] of Object.entries(views)) {
    const e = cmd.COMMAND_TABLE.find((x) => x.id === id);
    assert.deepEqual([e?.label, e?.menu], [label, { darwin: 'view', win32: 'view', linux: 'view' }], id);
  }
  const shown = async (over: Record<string, unknown>): Promise<boolean[]> => {
    const html = await appHtml({ settings: { ...sc.DEFAULT_RENDERER_SETTINGS, ...over } });
    return [/<nav/, /<main/, /<footer/].map((re) => re.test(html));
  };
  assert.deepEqual(await shown({}), [true, true, true]);
  assert.deepEqual(await shown({ 'panes.library': false, 'panes.statusBar': false }), [false, true, false]);
});

test('REQ-UI-205 REQ-UI-233 View > Library Pane, Detail Panel and Status Bar hide and show their regions in the app, and in the narrow layout a pane shown replaces the session view', async () => {
  const m = await load<typeof Main>(MAIN);
  assert.equal(typeof m.App, 'function');
  const detail = { title: 'Record A', entries: [{ label: 'Locator', value: 'line 1' }] };
  /** nav, main, aside, footer: '-' gone, 'n' hidden in the narrow layout, 'S' shown. */
  const look = (tree: unknown): string =>
    ['nav', 'main', 'aside', 'footer']
      .map((tag) => els(tree).find((e) => e.type === tag) as ReactElement<{ className?: string }> | undefined)
      .map((e) => (e === undefined ? '-' : /\bvs-pane-narrow-hidden\b/.test(e.props.className ?? '') ? 'n' : 'S'))
      .join('');
  /** Sends `id` twice, one pass apart, through `commandRef`: the app's command handler, the one its toolbar and the preload bridge call. */
  const twice = (id: string): string[] => {
    const [ref, seen] = [{} as { current?: (id: string) => void }, [] as string[]];
    const session = { transcripts: [], records: [], versions: [] };
    passes(
      m.App,
      () => ({ platform: 'linux', firstRun: false, sessions: SESSIONS, session, detail, commandRef: ref }),
      (pass, tree) => {
        seen.push(look(tree));
        if (pass < 2) ref.current?.(id);
      },
    );
    return seen;
  };
  assert.deepEqual(twice('view.library-pane'), ['nSnS', '-SnS', 'SnnS'], 'Library Pane: gone, then shown alone');
  assert.deepEqual(twice('view.detail-panel'), ['nSnS', 'nS-S', 'nnSS'], 'Detail Panel: gone, then shown alone');
  assert.deepEqual(twice('view.status-bar'), ['nSnS', 'nSn-', 'nSnS'], 'Status Bar: gone, then back');
});

test('REQ-UI-239 Go to Record hands the one matching record to onGoToRecord and closes', async () => {
  const m = await load<typeof Main>(MAIN);
  assert.equal(typeof m.App, 'function');
  const timestamp = { tsRaw: null, tsUtc: null, precision: null, timeSource: null, zoneSource: null };
  const records = ['ab12', 'ab34'].map((h, i) => ({ locator: `line ${i + 1}, offset ${i * 40}`, recordHash: h.padEnd(64, '0'), timestamp }));
  const [went, open] = [[] as unknown[], [] as boolean[]];
  const session = { transcripts: [], records, versions: [] };
  const props = () => ({
    platform: 'linux',
    firstRun: false,
    sessions: SESSIONS,
    session,
    overlay: 'go-to-record',
    onGoToRecord: (r: unknown) => void went.push(r),
  });
  passes(m.App, props, (pass, tree) => {
    const dialog = els(tree).find((e) => e.type === 'dialog');
    open.push(dialog !== undefined);
    const input = els(dialog).find((e) => e.type === 'input') as ReactElement<{ onChange?: (e: unknown) => void }> | undefined;
    if (pass === 0) input?.props.onChange?.({ currentTarget: { value: 'line 2, offset 40' } });
    if (pass === 1) press(dialog, 'Go');
  });
  assert.deepEqual([went, open], [[records[1]], [true, true, false]]);
});

test('REQ-UI-206 Settings, About, Keyboard Shortcuts and documents open inside the main region over the kept session content, each with Back', async () => {
  const [cmd, sc] = [await load<typeof Cmd>(CMD), await load<typeof Screens>(SCR)];
  const d = await load<typeof Docs>('../src/renderer/bundled-docs.ts');
  const withBack: [unknown, Record<string, unknown>][] = [
    [cmd.KeyboardShortcutsView, { platform: 'darwin' }],
    [d.BundledDocumentView, { docId: 'methodology' }],
    [sc.AboutView, { ...ABOUT, ...DATES }],
  ];
  for (const [C, props] of withBack) {
    let back = 0;
    press(run(C as (p: unknown) => ReactElement, { ...props, onBack: () => void back++ }).tree, 'Back');
    assert.equal(back, 1, 'Back returns to the previous view');
  }
  const marks = {
    settings: '<fieldset',
    about: 'MIT',
    shortcuts: 'Keyboard Shortcuts',
    'doc:preserving-agent-sessions': 'docs/preserving-agent-sessions.html',
  };
  for (const [overlay, mark] of Object.entries(marks)) {
    const app = await appHtml({ sessions: [], overlay, about: { ...ABOUT, ...DATES, onBack: noop } });
    const main = app.slice(app.search(/<main/), app.lastIndexOf('</main>'));
    assert.ok(main.includes(mark), `${overlay} opens inside <main>`);
    assert.match(main, /\shidden=""[^>]*>[\s\S]*No sessions yet/, `${overlay} keeps the session content mounted and hidden`);
  }
  assert.equal((await appHtml({ sessions: [] })).includes('hidden=""'), false);
});

test('REQ-UI-206 overlayForCommand opens Notices, Settings, About, Keyboard Shortcuts, the documents and Go to Record as views, and leaves other commands to onCommand', async () => {
  const m = await load<typeof Main>(MAIN);
  const toOverlay = (m as unknown as Record<string, unknown>).overlayForCommand as ((id: string) => unknown) | undefined;
  assert.equal(typeof toOverlay, 'function', 'main.ts exports overlayForCommand');
  const views = {
    ...{ 'help.notices': 'notices', 'app.settings': 'settings', 'help.about': 'about', 'help.shortcuts': 'shortcuts' },
    ...{ 'help.methodology': 'doc:methodology', 'help.preserving': 'doc:preserving-agent-sessions', 'edit.go-to-record': 'go-to-record' },
  };
  const others = ['file.add-folder', 'edit.find', 'view.zoom-in', 'help.copy-diagnostics', 'help.show-logs-folder', 'app.quit', 'no.such-command'];
  const ids = [...Object.keys(views), ...others];
  assert.deepEqual(
    ids.map((id) => toOverlay?.(id)),
    [...Object.values(views), ...others.map(() => null)],
  );
});

type Ref<F> = { current?: F };
type Handlers = ReactElement<Record<string, ((...a: unknown[]) => void) | undefined>>;
/** The App's own (unexpanded) tree: the bundled document and first-run (notices) views it shows, and their handlers. */
const appViews = async () => {
  const [d, sc] = [await load<typeof Docs>('../src/renderer/bundled-docs.ts'), await load<typeof Screens>(SCR)];
  const find = (tree: unknown, type: unknown): Handlers | undefined => els(tree).find((e) => e.type === type) as Handlers | undefined;
  return {
    shown: (tree: unknown): string => (find(tree, d.BundledDocumentView) ? 'doc' : find(tree, sc.FirstRunView) ? 'notices' : 'none'),
    openDoc: (tree: unknown): void => find(tree, sc.FirstRunView)?.props.onOpenDoc?.('preserving-agent-sessions'),
    /** The document's Back when a document shows, else the Back button in the App's own markup. */
    back: (tree: unknown): void => {
      const doc = find(tree, d.BundledDocumentView);
      if (doc) doc.props.onBack?.();
      else press(tree, 'Back');
    },
  };
};
/** A keydown no handler prevented, outside any dialog: what `isOverlayEscape` accepts. */
const ESCAPE = { key: 'Escape', defaultPrevented: false, target: null, shiftKey: false, preventDefault: noop };

test('REQ-UI-206 Back or Escape on a document opened from Help > Notices returns to Notices, and on Notices to no view', async () => {
  const [m, v] = [await load<typeof Main>(MAIN), await appViews()];
  assert.equal(typeof m.App, 'function');
  /** Opens Notices through `commandRef`, its document through the Notices view, then closes twice; Escape goes to the handler on `keyRef`. */
  const walk = (close: 'Back' | 'Escape'): string[] => {
    const [cmd, key, seen] = [{} as Ref<(id: string) => void>, {} as Ref<(e: unknown) => void>, [] as string[]];
    const props = () => ({ platform: 'linux', firstRun: false, sessions: SESSIONS, commandRef: cmd, keyRef: key });
    const step = (pass: number, tree: unknown): void => {
      const at = v.shown(tree);
      seen.push(at);
      if (pass === 0) cmd.current?.('help.notices');
      else if (pass === 1) v.openDoc(tree);
      else if (at !== 'none' && close === 'Back') v.back(tree);
      else if (at !== 'none') key.current?.(ESCAPE);
    };
    passes(m.App, props, step, true);
    return seen;
  };
  const path = ['none', 'notices', 'doc', 'notices', 'none'];
  assert.deepEqual([walk('Back'), walk('Escape')], [path, path]);
});

test('REQ-UI-206 during first run Escape closes a bundled document opened from the first-run view', async () => {
  const [m, v] = [await load<typeof Main>(MAIN), await appViews()];
  assert.equal(typeof m.App, 'function');
  const [key, seen] = [{} as Ref<(e: unknown) => void>, [] as string[]];
  const props = () => ({ platform: 'linux', firstRun: true, sessions: [], keyRef: key });
  const step = (pass: number, tree: unknown): void => {
    seen.push(v.shown(tree));
    if (pass === 0) v.openDoc(tree);
    if (pass === 1) key.current?.(ESCAPE);
  };
  passes(m.App, props, step, true);
  assert.deepEqual(seen, ['notices', 'doc', 'notices']);
});

test('REQ-UI-208 the status bar shows the library and its variable, cancellable jobs, re-parse, update, indexing control and location warning', async () => {
  const [s, sc] = [await load<typeof Strings>(STR), await load<typeof Screens>(SCR)];
  const st = s.STRINGS.status;
  assert.ok(st.libraryFrom('VIEWSESH_LIBRARY').includes('VIEWSESH_LIBRARY') && st.reparseCount(2).includes('2') && st.updateReady('0.1.1').includes('0.1.1'));
  const named = [st.indexingProgress(5, 9), st.indexingPaused, /synced/i.test(st.syncedWarning), /unknown/i.test(st.unknownWarning)];
  assert.deepEqual(named, ['Indexing 5 of 9 records', 'Indexing paused', true, true]);
  const calls: string[] = [];
  const on = Object.fromEntries(HANDLERS.map((h) => [h, (...a: unknown[]) => void calls.push([h, ...a.filter((x) => typeof x === 'string')].join(' '))]));
  const busy = run(sc.StatusBar, { ...BUSY, ...on } as never);
  const shown = ['Evidence library', st.libraryFrom('VIEWSESH_LIBRARY'), 'Ingest notes', st.reparseCount(2), st.updateReady('0.1.1'), st.syncedWarning];
  for (const t of [...shown, 'Indexing 5 of 9 records']) assert.ok(busy.html.includes(esc(t)), t);
  for (const b of ['Cancel', 'Re-parse', 'Restart to Update', 'Pause Indexing']) press(busy.tree, b);
  assert.deepEqual(calls, ['onCancelJob j1', 'onReparse', 'onRestart', 'onPauseIndexing']);
  const idle = {
    ...STATUS,
    ...on,
    jobs: [],
    reparseCount: 0,
    update: undefined,
    indexing: { examined: 9, total: 9, paused: true },
    locationWarning: 'unknown',
  };
  const quiet = run(sc.StatusBar, idle as never);
  assert.ok(quiet.html.includes('Indexing paused') && quiet.html.includes(esc(st.unknownWarning)));
  for (const gone of ['>Re-parse<', 'Restart to Update', 'Pause Indexing', '>Cancel<']) assert.equal(quiet.html.includes(gone), false, gone);
  press(quiet.tree, 'Resume Indexing');
  assert.equal(calls.at(-1), 'onResumeIndexing');
});

test('REQ-UI-209 an error names the item, what happened and what to do, keeps the first line of each and refuses forbidden claims', async () => {
  const s = await load<typeof Strings>(STR);
  const read = {
    kind: 'file',
    item: 'notes/day-1.jsonl',
    happened: 'could not be read\n    at readFile (node:fs:1:1)',
    action: 'Add its folder again.',
  } as const;
  assert.equal(s.formatAppError(read), 'notes/day-1.jsonl: could not be read. Add its folder again.');
  const newer = { kind: 'session', item: 'codex decade34bb56', happened: 'has a newer schema', action: 'Update viewsesh.\nError: stack' } as const;
  assert.equal(s.formatAppError(newer), 'codex decade34bb56: has a newer schema. Update viewsesh.');
  for (const happened of ['is authentic', 'is now Verified Evidence'])
    assert.throws(() => s.formatAppError({ kind: 'setting', item: 'Appearance', happened, action: 'Choose a value.' }), happened);
});

test('REQ-UI-210 status bar messages are status messages and a failure is an alert, announced without a move of focus', async () => {
  const [s, sc] = [await load<typeof Strings>(STR), await load<typeof Screens>(SCR)];
  const [on, failure] = [Object.fromEntries(HANDLERS.map((h) => [h, noop])), 'Settings: could not be read. Choose Restore Defaults.'];
  const { tree } = run(sc.StatusBar, { ...BUSY, ...on, failure } as never);
  const status = texts(tree, (e) => e.props.role === 'status').join('\n');
  for (const t of ['Ingest notes', 'Indexing 5 of 9 records', s.STRINGS.status.updateReady('0.1.1'), s.STRINGS.status.syncedWarning])
    assert.ok(status.includes(t), `${t} is a status message`);
  const alerts = (t: unknown): string[] => texts(t, (e) => e.props.role === 'alert');
  assert.ok(
    alerts(tree).some((t) => t.includes(failure)),
    'the failure is an alert',
  );
  assert.deepEqual(alerts(run(sc.StatusBar, { ...BUSY, ...on } as never).tree), []);
});

test('REQ-UI-211 the app root is lang="en" and its words come from one frozen string table holding the command labels', async () => {
  const [s, cmd] = [await load<typeof Strings>(STR), await load<typeof Cmd>(CMD)];
  assert.equal(s.UI_LANG, 'en');
  assert.ok(Object.isFrozen(s.STRINGS) && Object.isFrozen(s.STRINGS.actions) && Object.isFrozen(s.STRINGS.regions), 'deep-frozen');
  assert.equal(s.STRINGS.commands, cmd.COMMAND_LABELS);
  const app = await appHtml({});
  assert.match(app, /^<div(?=[^>]*class="vs-app")(?=[^>]*lang="en")[^>]*>/);
  assert.equal(app.split('lang="en"').length - 1, 1, 'one lang="en", on the root');
});
