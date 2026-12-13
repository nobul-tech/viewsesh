// The renderer root: window landmarks, the first-run gate, overlay views over the kept session content, F6 region focus, and the shell mount (RFC-0011 REQ-UI-200 to 206, 210, 211, 216; RFC-0001 REQ-UI-110; REQ-SEC-011, REQ-STO-006).
import { createElement as el, type ReactElement, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { PreloadBridgeApi } from '../shared/ipc-contracts.ts';
import { type BundledDocId, BundledDocumentView } from './bundled-docs.ts';
import {
  buildToolbarCommands,
  formatRecordReference,
  KeyboardShortcutsView,
  nextRegionFocus,
  type PlatformKey,
  REGION_F6_ORDER,
  type RecordRefSource,
  type RegionId,
} from './commands.ts';
import * as sc from './screens.ts';
import { SessionView, type SessionViewProps } from './session-view.ts';
import { STRINGS, UI_LANG } from './strings.ts';

export type ActiveOverlay = 'none' | 'notices' | 'settings' | 'about' | 'shortcuts' | 'go-to-record' | 'doc:methodology' | 'doc:preserving-agent-sessions';
export type AppProps = Readonly<{ platform: PlatformKey; firstRun: boolean; sessions: readonly sc.LibrarySessionSummary[]; settings?: sc.RendererSettings }> &
  Readonly<{ overlay?: ActiveOverlay; status?: Partial<sc.StatusBarProps>; session?: SessionViewProps; about?: Omit<sc.AboutProps, 'onBack'> }> &
  Readonly<{ detail?: Readonly<{ title: string; entries: readonly sc.DetailEntry[] }>; onCommand?: (id: string) => void }> &
  Readonly<{ onOpenSession?: (id: string) => void; onChooseLocation?: () => void; onGoToRecord?: (record: SessionViewProps['records'][number]) => void }> &
  Readonly<{ activeRecord?: RecordRefSource; writeClipboard?: (text: string) => void; commandRef?: { current?: (id: string) => void } }> &
  Readonly<{ keyRef?: { current?: (e: KeyboardEvent) => void } }>;

const noop = (): void => undefined;
/** The async clipboard API when the page has one (REQ-UI-238). */
const clipboardWrite = (text: string): void =>
  void (globalThis as { navigator?: { clipboard?: { writeText(t: string): Promise<void> } } }).navigator?.clipboard?.writeText(text);
const PANE_COMMANDS: Readonly<Record<string, readonly ['panes.library' | 'panes.detail' | 'panes.statusBar', RegionId]>> = {
  'view.library-pane': ['panes.library', 'library'],
  'view.detail-panel': ['panes.detail', 'detail'],
  'view.status-bar': ['panes.statusBar', 'status'],
};
const docOf = (o: ActiveOverlay): BundledDocId | null => (o.startsWith('doc:') ? (o.slice(4) as BundledDocId) : null);
const COMMAND_OVERLAYS: Readonly<Record<string, ActiveOverlay>> = {
  ...{ 'help.notices': 'notices', 'app.settings': 'settings', 'help.about': 'about', 'help.shortcuts': 'shortcuts' },
  ...{ 'help.methodology': 'doc:methodology', 'help.preserving': 'doc:preserving-agent-sessions', 'edit.go-to-record': 'go-to-record' },
};

/** The view a command opens inside the window (REQ-UI-202, 206). @pre None. @post The overlay for a view command; null for every other id, which goes to `onCommand`. @undefinedBehaviour None. */
export function overlayForCommand(id: string): ActiveOverlay | null {
  return Object.hasOwn(COMMAND_OVERLAYS, id) ? (COMMAND_OVERLAYS[id] ?? null) : null;
}

/** Whether a keydown closes the open overlay view (REQ-UI-206, 216). @pre None. @post True only for an Escape no handler prevented and no `dialog` holds. @undefinedBehaviour None. */
export function isOverlayEscape(e: Readonly<{ key: string; defaultPrevented: boolean; target: EventTarget | null }>): boolean {
  const target = e.target as Readonly<{ closest?: (selector: string) => unknown }> | null;
  return e.key === 'Escape' && !e.defaultPrevented && !target?.closest?.('dialog');
}

/** The app root (REQ-UI-200 to 206, 210, 211, 216). @pre None. @post First run shows only the notices; otherwise toolbar, library, session, details and status landmarks, overlays inside `main` over hidden kept content. @undefinedBehaviour None. */
export function App(props: AppProps): ReactElement {
  const command = (id: string): void => {
    const view = overlayForCommand(id);
    const pane = Object.hasOwn(PANE_COMMANDS, id) ? PANE_COMMANDS[id] : undefined;
    if (view) open(view, 'none');
    else if (pane) {
      // REQ-UI-205, 233: a View command toggles its pane; in the narrow layout a pane it shows replaces the session view.
      const [key, region] = pane;
      const on = !settings[key];
      setSettings((cur) => sc.resolveSettingsWithFallback({ ...cur, [key]: on }).settings);
      if (region !== 'status') setNarrowPane((cur) => (on ? region : cur === region ? null : cur));
    } else if (id === 'edit.copy-record-ref') {
      if (props.activeRecord) (props.writeClipboard ?? clipboardWrite)(formatRecordReference(props.activeRecord));
    } else props.onCommand?.(id);
  };
  const onBridgeCommand = useRef(command);
  onBridgeCommand.current = command;
  if (props.commandRef) props.commandRef.current = command;
  const [continued, setContinued] = useState(false);
  const [overlay, setOverlay] = useState<ActiveOverlay>(props.overlay ?? 'none');
  // REQ-UI-206: Back or Escape returns to the view the open view was opened from (one level), else to no view.
  const [from, setFrom] = useState<ActiveOverlay>('none');
  const open = (view: ActiveOverlay, opener: ActiveOverlay): void => {
    setFrom(opener);
    setOverlay(view);
  };
  const [initial] = useState(() => sc.resolveSettingsWithFallback(props.settings ?? {}));
  const [settings, setSettings] = useState(initial.settings);
  const [narrowPane, setNarrowPane] = useState<RegionId | null>(null);
  const [confirming, setConfirming] = useState<sc.SettingsSection | null>(null);
  const [selectedIds, setSelectedIds] = useState<readonly string[]>([]);
  const [query, setQuery] = useState('');
  const [closedDetail, setClosedDetail] = useState<AppProps['detail']>();
  const detailShown = settings['panes.detail'] && props.detail !== undefined && props.detail !== closedDetail;
  const [mismatches, setMismatches] = useState(0);
  const pending = useRef({ seen: new Set<string>(), queued: 0 });
  const openSession = useRef(props.onOpenSession);
  openSession.current = props.onOpenSession;
  const [opener] = useState(() => sc.createSelectionOpener((id) => openSession.current?.(id)));
  const root = useRef<HTMLDivElement>(null);
  const onKey = useRef<(e: KeyboardEvent) => void>(noop);
  useEffect(() => setOverlay(props.overlay ?? 'none'), [props.overlay]);
  // RFC-0001 REQ-UI-040, 078, 079: SessionView reports hash mismatches during render; they reach state here, after the commit.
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
  useEffect(() => {
    const bridge = (globalThis as { viewsesh?: Pick<PreloadBridgeApi, 'onCommand'> }).viewsesh;
    return bridge?.onCommand((id) => onBridgeCommand.current(id));
  }, []);
  // REQ-UI-204: on close the detail panel returns focus to the element that had it when the panel opened.
  useEffect(() => {
    if (!detailShown) return;
    const opener = document.activeElement;
    return () => {
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, [detailShown]);
  // REQ-UI-206: Back or Escape returns focus to the element that had it before a view opened; focus moves inside an open view are not recorded.
  const viewOpen = overlay !== 'none';
  const focusBefore = useRef<{ open: boolean; target: EventTarget | null }>({ open: false, target: null });
  focusBefore.current.open = viewOpen;
  useEffect(() => {
    const on = (e: FocusEvent): void => {
      if (!focusBefore.current.open) focusBefore.current.target = e.target;
    };
    document.addEventListener('focusin', on);
    return () => document.removeEventListener('focusin', on);
  }, []);
  useEffect(() => {
    const back = focusBefore.current.target;
    if (!viewOpen) return;
    return () => {
      if (back instanceof HTMLElement && back.isConnected) back.focus();
    };
  }, [viewOpen]);

  const close = (): void => open(from, 'none');
  const doc = docOf(overlay);
  const firstRun = (onContinue: () => void): ReactElement =>
    el(sc.FirstRunView, { onContinue, onOpenDoc: (id) => open(`doc:${id}`, overlay), onChooseLocation: () => props.onChooseLocation?.() });
  const inFirstRun = props.firstRun && !continued;
  const show: Readonly<Partial<Record<RegionId, boolean>>> = {
    ...{ toolbar: true, library: settings['panes.library'], session: true },
    ...{ detail: detailShown, status: settings['panes.statusBar'] },
  };
  // REQ-UI-206, 216: set before the first-run return, so Escape closes a document opened during first run; F6 waits for the regions.
  onKey.current = (e) => {
    if (overlay !== 'none' && isOverlayEscape(e)) close();
    if (e.key !== 'F6' || inFirstRun) return;
    e.preventDefault();
    const at = (document.activeElement?.closest('[data-region]')?.getAttribute('data-region') ?? null) as RegionId | null;
    const next = nextRegionFocus(
      REGION_F6_ORDER.filter((r) => show[r] === true),
      at,
      e.shiftKey,
    );
    root.current?.querySelector<HTMLElement>(`[data-region="${next}"]`)?.focus();
  };
  if (props.keyRef) props.keyRef.current = onKey.current;
  if (inFirstRun) {
    const first = firstRun(() => setContinued(true));
    return el('div', { className: 'vs-app', lang: UI_LANG }, doc ? el(BundledDocumentView, { docId: doc, onBack: close }) : first);
  }
  const onHashMismatch = (m: Readonly<{ rowHash: string }>): void => {
    if (pending.current.seen.has(m.rowHash)) return;
    pending.current.seen.add(m.rowHash);
    pending.current.queued++;
  };
  const settingsView = el(sc.SettingsView, {
    ...{ settings, reset: initial.reset, confirming, onRestoreSection: setConfirming, onCancelRestore: () => setConfirming(null), onBack: close },
    ...{ libraryName: props.status?.libraryName ?? '', onChangeLibrary: () => props.onChooseLocation?.() },
    onChange: (key, value) => setSettings((cur) => sc.resolveSettingsWithFallback({ ...cur, [key]: value }).settings),
    onConfirmRestore: () => {
      if (confirming) setSettings((cur) => sc.restoreSectionDefaults(cur, confirming));
      setConfirming(null);
    },
  });
  const views: Partial<Record<ActiveOverlay, ReactElement | null>> = {
    notices: el('div', null, el('button', { type: 'button', onClick: close }, STRINGS.actions.back), firstRun(close)),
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
  const ctx = {
    libraryOpen: props.sessions.length > 0,
    sessionOpen: props.session !== undefined,
    recordActive: props.activeRecord !== undefined,
    searchResultOpen: false,
  };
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
  // REQ-UI-233: in the narrow layout an open session (or a view over it) shows alone, unless a View command showed a pane in its place.
  const alone = view === null && narrowPane !== null && show[narrowPane] === true ? narrowPane : null;
  const narrowHidden = (r: RegionId | null) => (props.session && alone !== r ? 'vs-pane-narrow-hidden' : undefined);
  const rg = STRINGS.regions;
  return el(
    'div',
    { className: 'vs-app', lang: UI_LANG, ref: root },
    el(
      'div',
      { role: 'toolbar', ...region('toolbar', rg.toolbar) },
      ...toolbar.map((c) => el('button', { type: 'button', key: c.id, disabled: !c.enabled, onClick: () => command(c.id) }, c.label)),
    ),
    show.library
      ? el(
          'nav',
          { ...region('library', rg.library), className: narrowHidden('library') },
          el(sc.LibraryPane, { sessions: props.sessions, selectedIds, onSelectionChange: select }),
        )
      : null,
    el(
      'main',
      { ...region('session', rg.session), className: narrowHidden(null) },
      view,
      el('div', { hidden: view !== null, className: 'vs-session-content' }, content),
    ),
    show.detail && props.detail
      ? el(
          'aside',
          { ...region('detail', rg.detail), className: narrowHidden('detail') },
          el(sc.DetailPanel, { ...props.detail, onClose: () => setClosedDetail(props.detail) }),
        )
      : null,
    show.status ? el('footer', region('status', rg.status), el(sc.StatusBar, status)) : null,
    overlay === 'go-to-record'
      ? el(sc.GoToRecordDialog, {
          records: props.session?.records ?? [],
          query,
          onQueryChange: setQuery,
          onClose: close,
          onGo: (r) => {
            props.onGoToRecord?.(r as SessionViewProps['records'][number]);
            close();
          },
        })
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
