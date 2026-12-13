// The renderer root: window landmarks, the first-run gate, overlay views over the kept session content, F6 region focus, and the shell mount (RFC-0011 REQ-UI-200 to 206, 210, 211, 216; RFC-0001 REQ-UI-110; REQ-SEC-011, REQ-STO-006).
import { createElement as el, type ReactElement, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { type BundledDocId, BundledDocumentView } from './bundled-docs.ts';
import { buildToolbarCommands, KeyboardShortcutsView, nextRegionFocus, type PlatformKey, REGION_F6_ORDER, type RegionId } from './commands.ts';
import * as sc from './screens.ts';
import { SessionView, type SessionViewProps } from './session-view.ts';
import { STRINGS, UI_LANG } from './strings.ts';

export type ActiveOverlay = 'none' | 'settings' | 'about' | 'shortcuts' | 'go-to-record' | 'doc:methodology' | 'doc:preserving-agent-sessions';
export type AppProps = Readonly<{ platform: PlatformKey; firstRun: boolean; sessions: readonly sc.LibrarySessionSummary[]; settings?: sc.RendererSettings }> &
  Readonly<{ overlay?: ActiveOverlay; status?: Partial<sc.StatusBarProps>; session?: SessionViewProps; about?: Omit<sc.AboutProps, 'onBack'> }> &
  Readonly<{ detail?: Readonly<{ title: string; entries: readonly sc.DetailEntry[] }>; onCommand?: (id: string) => void }> &
  Readonly<{ onOpenSession?: (id: string) => void; onChooseLocation?: () => void }>;

const noop = (): void => undefined;
const docOf = (o: ActiveOverlay): BundledDocId | null => (o.startsWith('doc:') ? (o.slice(4) as BundledDocId) : null);

/** The app root (REQ-UI-200 to 206, 210, 211, 216). @pre None. @post First run shows only the notices; otherwise toolbar, library, session, details and status landmarks, overlays inside `main` over hidden kept content. @undefinedBehaviour None. */
export function App(props: AppProps): ReactElement {
  const command = (id: string): void => props.onCommand?.(id);
  const [continued, setContinued] = useState(false);
  const [overlay, setOverlay] = useState<ActiveOverlay>(props.overlay ?? 'none');
  const [initial] = useState(() => sc.resolveSettingsWithFallback(props.settings ?? {}));
  const [settings, setSettings] = useState(initial.settings);
  const [confirming, setConfirming] = useState<sc.SettingsSection | null>(null);
  const [selectedIds, setSelectedIds] = useState<readonly string[]>([]);
  const [query, setQuery] = useState('');
  const [detailClosed, setDetailClosed] = useState(false);
  const [mismatches, setMismatches] = useState(0);
  const pending = useRef({ seen: new Set<string>(), queued: 0 });
  const openSession = useRef(props.onOpenSession);
  openSession.current = props.onOpenSession;
  const [opener] = useState(() => sc.createSelectionOpener((id) => openSession.current?.(id)));
  const root = useRef<HTMLDivElement>(null);
  const onKey = useRef<(e: KeyboardEvent) => void>(noop);
  useEffect(() => setOverlay(props.overlay ?? 'none'), [props.overlay]);
  // Ruling 2: SessionView reports mismatches during render; they reach state here, after the commit.
  useEffect(() => {
    const n = pending.current.queued;
    if (n === 0) return;
    pending.current.queued = 0;
    setMismatches((m) => m + n);
  });
  useEffect(() => {
    const on = (e: KeyboardEvent): void => onKey.current(e);
    document.addEventListener('keydown', on);
    return () => document.removeEventListener('keydown', on);
  }, []);

  const close = (): void => setOverlay('none');
  const doc = docOf(overlay);
  if (props.firstRun && !continued) {
    const first = el(sc.FirstRunView, {
      onContinue: () => setContinued(true),
      onOpenDoc: (id) => setOverlay(`doc:${id}`),
      onChooseLocation: () => props.onChooseLocation?.(),
    });
    return el('div', { className: 'vs-app', lang: UI_LANG }, doc ? el(BundledDocumentView, { docId: doc, onBack: close }) : first);
  }

  const show: Readonly<Partial<Record<RegionId, boolean>>> = {
    ...{ toolbar: true, library: settings['panes.library'], session: true },
    ...{ detail: settings['panes.detail'] && props.detail !== undefined && !detailClosed, status: settings['panes.statusBar'] },
  };
  onKey.current = (e) => {
    if (e.key === 'Escape' && overlay !== 'none') close();
    if (e.key !== 'F6') return;
    e.preventDefault();
    const at = (document.activeElement?.closest('[data-region]')?.getAttribute('data-region') ?? null) as RegionId | null;
    const next = nextRegionFocus(
      REGION_F6_ORDER.filter((r) => show[r] === true),
      at,
      e.shiftKey,
    );
    root.current?.querySelector<HTMLElement>(`[data-region="${next}"]`)?.focus();
  };
  const onHashMismatch = (m: Readonly<{ rowHash: string }>): void => {
    if (pending.current.seen.has(m.rowHash)) return;
    pending.current.seen.add(m.rowHash);
    pending.current.queued++;
  };
  const settingsView = el(sc.SettingsView, {
    ...{ settings, reset: initial.reset, confirming, onRestoreSection: setConfirming, onCancelRestore: () => setConfirming(null), onBack: close },
    onChange: (key, value) => setSettings((cur) => sc.resolveSettingsWithFallback({ ...cur, [key]: value }).settings),
    onConfirmRestore: () => {
      if (confirming) setSettings((cur) => sc.restoreSectionDefaults(cur, confirming));
      setConfirming(null);
    },
  });
  const views: Partial<Record<ActiveOverlay, ReactElement | null>> = {
    settings: settingsView,
    about: props.about ? el(sc.AboutView, { ...props.about, onBack: close }) : null,
    shortcuts: el(KeyboardShortcutsView, { platform: props.platform, onBack: close }),
  };
  const view = doc ? el(BundledDocumentView, { docId: doc, onBack: close }) : (views[overlay] ?? null);
  const content = props.session
    ? el(SessionView, { ...props.session, onHashMismatch })
    : props.sessions.length === 0
      ? el(sc.EmptyLibraryView, { onAddFolder: () => command('file.add-folder') })
      : null;
  const ctx = { libraryOpen: props.sessions.length > 0, sessionOpen: props.session !== undefined, recordActive: false, searchResultOpen: false };
  const toolbar = buildToolbarCommands({ ...ctx, indexingPaused: settings['search.indexingPaused'], semanticAvailable: false });
  const status: sc.StatusBarProps = {
    ...{ libraryName: '', jobs: [], onCancelJob: noop, reparseCount: 0, onReparse: () => command('file.reparse'), onRestart: noop },
    ...{ onPauseIndexing: () => command('file.pause-indexing'), onResumeIndexing: () => command('file.resume-indexing'), ...props.status },
    failure: props.status?.failure ?? (mismatches > 0 ? STRINGS.status.hashMismatch(mismatches) : undefined),
  };
  const select = (ids: readonly string[]): void => {
    setSelectedIds(ids);
    opener(ids);
  };
  const region = (r: RegionId, label: string) => ({ 'aria-label': label, 'data-region': r, tabIndex: -1 });
  const rg = STRINGS.regions;
  return el(
    'div',
    { className: 'vs-app', lang: UI_LANG, ref: root },
    el(
      'div',
      { role: 'toolbar', ...region('toolbar', rg.toolbar) },
      ...toolbar.map((c) => el('button', { type: 'button', key: c.id, disabled: !c.enabled, onClick: () => command(c.id) }, c.label)),
    ),
    show.library ? el('nav', region('library', rg.library), el(sc.LibraryPane, { sessions: props.sessions, selectedIds, onSelectionChange: select })) : null,
    el('main', region('session', rg.session), view, el('div', { hidden: view !== null, className: 'vs-session-content' }, content)),
    show.detail && props.detail
      ? el('aside', region('detail', rg.detail), el(sc.DetailPanel, { ...props.detail, onClose: () => setDetailClosed(true) }))
      : null,
    show.status ? el('footer', region('status', rg.status), el(sc.StatusBar, status)) : null,
    overlay === 'go-to-record'
      ? el(sc.GoToRecordDialog, { records: props.session?.records ?? [], query, onQueryChange: setQuery, onGo: close, onClose: close })
      : null,
  );
}

/** Mounts the App into `container` without HTML sinks (REQ-SEC-011, REQ-STO-006). @pre `container` is a DOM element. @post Renders the App with an empty library. @undefinedBehaviour None. */
export function mountDesktopShell(container: HTMLElement): void {
  const ua = navigator.userAgent;
  const platform: PlatformKey = /Mac/.test(ua) ? 'darwin' : /Windows/.test(ua) ? 'win32' : 'linux';
  createRoot(container).render(el(App, { platform, firstRun: false, sessions: [] }));
}

if (typeof document !== 'undefined') {
  const root = document.getElementById('root');
  if (root) mountDesktopShell(root);
}
