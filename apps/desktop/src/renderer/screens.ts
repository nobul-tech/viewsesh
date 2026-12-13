// First-run, empty library, library pane, detail panel, status bar, settings, About and Go to Record views (RFC-0011 REQ-UI-201 to 210, 225 to 227, 239; RFC-0001 REQ-UI-039, 067, 110; RFC-0010 REQ-UPD-006).
import {
  type ChangeEvent,
  createElement as el,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type RefObject,
  type SyntheticEvent,
  useEffect,
  useId,
  useRef,
} from 'react';
import * as C from '../shared/ipc-contracts.ts';
import type { BundledDocId } from './bundled-docs.ts';
import { findMatchingRecords } from './commands.ts';
import { DEFAULT_BAND_FIELDS } from './provenance-band.ts';
import { decodeRecordBytes } from './render-value.ts';
import { ACCESSIBILITY_STATEMENT, FIRST_RUN_NOTICES, formatBuildAgeNotice, PRODUCT_CONTACT_EMAIL, PRODUCT_REPOSITORY, STRINGS } from './strings.ts';

export type LibrarySessionSummary = Readonly<{ id: string; harness: string; contentRootPrefix: string }> &
  Readonly<{ latestParsedInstant: string | null; recordCount: number }>;
export type Timers = Readonly<{ setTimeout: (fn: () => void, ms: number) => unknown; clearTimeout: (h: unknown) => void }>;
export type RendererSettings = Readonly<{ confirmedLocations: readonly string[]; appearance: C.AppearanceSetting; zoom: C.ZoomStep }> &
  Readonly<{ 'panes.library': boolean; 'panes.detail': boolean; 'panes.statusBar': boolean; displayZone: string; 'band.on': boolean }> &
  Readonly<{ 'band.fields': readonly string[]; 'band.edge': C.BandEdge; 'band.density': C.BandDensity; updates: C.UpdateMode; 'search.semantic': boolean }> &
  Readonly<{ 'search.nearSpellings': boolean; 'search.indexingPaused': boolean; 'search.indexWorkers': number | null }>;
export type SettingKey = keyof RendererSettings;
export type SettingsSection = 'library' | 'appearance' | 'layout' | 'time' | 'band' | 'updates' | 'search';
export type DetailEntry = Readonly<{ label: string; value: string }>;
export type StatusBarProps = Readonly<{ libraryName: string; libraryVariable?: string; jobs: readonly Readonly<{ id: string; label: string }>[] }> &
  Readonly<{ onCancelJob: (id: string) => void; reparseCount: number; onReparse: () => void; update?: Readonly<{ version: string }>; onRestart: () => void }> &
  Readonly<{ indexing?: Readonly<{ examined: number; total: number; paused: boolean }>; onPauseIndexing: () => void; onResumeIndexing: () => void }> &
  Readonly<{ locationWarning?: 'synced' | 'unknown'; failure?: string }>;
export type AboutProps = Readonly<{ version: string; buildHash: string; updateMode: string; updateModeSource: string; lastCheck: string | null }> &
  Readonly<{ buildDateIso: string; nowIso: string; onBack: () => void }>;
export type SettingsViewProps = Readonly<{ settings: RendererSettings; reset: readonly string[]; confirming: SettingsSection | null }> &
  Readonly<{ onChange: (key: SettingKey, value: unknown) => void; onRestoreSection: (section: SettingsSection) => void }> &
  Readonly<{ onConfirmRestore: () => void; onCancelRestore: () => void; onBack?: () => void; libraryName?: string; onChangeLibrary?: () => void }>;
type RecordKey = Readonly<{ locator: string; recordHash: string }>;
type LibraryPaneProps = Readonly<{ sessions: readonly LibrarySessionSummary[]; selectedIds: readonly string[] }> &
  Readonly<{ onSelectionChange: (ids: readonly string[]) => void }>;

const button = (label: string, onClick: () => void, key?: string): ReactElement => el('button', { type: 'button', key, onClick: () => onClick() }, label);
const ENCODER = new TextEncoder();
/** Transcript-derived text with visible control, bidi and invalid-byte markers (REQ-UI-026, 027). @pre Any string. @post Marked text. @undefinedBehaviour None. */
const marked = (s: string): string => decodeRecordBytes(ENCODER.encode(s)).text;
/** Opens the dialog behind the returned ref with `showModal()` while `open`, and returns focus to its opener when it closes (REQ-UI-216). @pre None. @post A ref for a `dialog` rendered without the `open` attribute. @undefinedBehaviour None. */
function useModal(open: boolean): RefObject<HTMLDialogElement | null> {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!open || !d || d.open || typeof d.showModal !== 'function') return;
    const opener = document.activeElement;
    d.showModal();
    return () => {
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, [open]);
  return ref;
}
/** Escape (the dialog's `cancel` event) closes only the dialog. */
const onCancelOf =
  (close: () => void) =>
  (e: SyntheticEvent): void => {
    e.preventDefault();
    close();
  };

const instant = (s: LibrarySessionSummary): number => {
  const t = s.latestParsedInstant === null ? Number.NaN : Date.parse(s.latestParsedInstant);
  return Number.isNaN(t) ? Number.NEGATIVE_INFINITY : t;
};
/** Library order (REQ-UI-200). @pre None. @post A new array, newest latest instant first, sessions without one last, ties by content root prefix. @undefinedBehaviour None. */
export function sortLibrarySessions(s: readonly LibrarySessionSummary[]): readonly LibrarySessionSummary[] {
  const byPrefix = (a: LibrarySessionSummary, b: LibrarySessionSummary): number =>
    a.contentRootPrefix < b.contentRootPrefix ? -1 : a.contentRootPrefix > b.contentRootPrefix ? 1 : 0;
  return [...s].sort((a, b) => instant(b) - instant(a) || byPrefix(a, b));
}

const SYSTEM_TIMERS: Timers = { setTimeout: (fn, ms) => setTimeout(fn, ms), clearTimeout: (h) => clearTimeout(h as ReturnType<typeof setTimeout>) };
/** Opens a session once it alone stays selected for `delayMs` (REQ-UI-203). @pre `delayMs` >= 0. @post The returned function restarts the wait on each change; several or no selected sessions open none. @undefinedBehaviour None. */
export function createSelectionOpener(onOpen: (id: string) => void, delayMs = 300, timers: Timers = SYSTEM_TIMERS): (selectedIds: readonly string[]) => void {
  let wait: { id: string; handle: unknown } | null = null;
  return (selectedIds) => {
    const id = selectedIds.length === 1 ? selectedIds[0] : undefined;
    if (wait && wait.id === id) return;
    if (wait) timers.clearTimeout(wait.handle);
    wait = null;
    if (id === undefined) return;
    const handle = timers.setTimeout(() => {
      wait = null;
      onOpen(id);
    }, delayMs);
    wait = { id, handle };
  };
}

const isBool = (v: unknown): boolean => typeof v === 'boolean';
const oneOf =
  (values: readonly unknown[]) =>
  (v: unknown): boolean =>
    values.includes(v);
const isZone = (v: unknown): boolean => {
  if (typeof v !== 'string' || v === '') return false;
  try {
    return new Intl.DateTimeFormat('en', { timeZone: v }).resolvedOptions().timeZone !== '';
  } catch {
    return false;
  }
};
const VALID: Readonly<Record<SettingKey, (v: unknown) => boolean>> = {
  confirmedLocations: (v) => Array.isArray(v) && v.every((x) => typeof x === 'string' && /^[0-9a-f]{64}$/.test(x)),
  appearance: oneOf(C.APPEARANCE_VALUES),
  zoom: oneOf(C.ZOOM_STEPS),
  'panes.library': isBool,
  'panes.detail': isBool,
  'panes.statusBar': isBool,
  displayZone: isZone,
  'band.on': isBool,
  'band.fields': (v) => Array.isArray(v) && new Set(v).size === v.length && v.every((f) => typeof f === 'string' && C.ALLOWED_BAND_FIELD_IDS.has(f)),
  'band.edge': oneOf(C.BAND_EDGES),
  'band.density': oneOf(C.BAND_DENSITIES),
  updates: oneOf(C.UPDATE_MODES),
  'search.semantic': isBool,
  'search.nearSpellings': isBool,
  'search.indexingPaused': isBool,
  'search.indexWorkers': (v) => v === null || (Number.isSafeInteger(v) && (v as number) >= 1 && (v as number) <= 4),
};
/** RFC-0011 Design "Settings" defaults (REQ-UI-225). */
export const DEFAULT_RENDERER_SETTINGS: RendererSettings = Object.freeze({
  ...({ confirmedLocations: [], appearance: 'system', zoom: 100, 'panes.library': true, 'panes.detail': true, 'panes.statusBar': true } as const),
  ...({
    displayZone: 'UTC',
    'band.on': true,
    'band.fields': DEFAULT_BAND_FIELDS,
    'band.edge': 'top',
    'band.density': 'regular',
    updates: 'automatic',
  } as const),
  ...({ 'search.semantic': true, 'search.nearSpellings': false, 'search.indexingPaused': false, 'search.indexWorkers': null } as const),
});
/** Each setting in exactly one Settings section (REQ-UI-225). */
export const SETTINGS_SECTIONS: Readonly<Record<SettingsSection, readonly SettingKey[]>> = Object.freeze({
  library: ['confirmedLocations'],
  appearance: ['appearance', 'zoom'],
  layout: ['panes.library', 'panes.detail', 'panes.statusBar'],
  time: ['displayZone'],
  band: ['band.on', 'band.fields', 'band.edge', 'band.density'],
  updates: ['updates'],
  search: ['search.semantic', 'search.nearSpellings', 'search.indexingPaused', 'search.indexWorkers'],
});

/** Resolves stored settings, each invalid value replaced by its default (REQ-UI-226). @pre Raw stored values. @post Settings and the reset keys; `raw` untouched; `library` left to the main process. @undefinedBehaviour None. */
export function resolveSettingsWithFallback(raw: Readonly<Record<string, unknown>>): Readonly<{ settings: RendererSettings; reset: readonly string[] }> {
  const out: Record<string, unknown> = { ...DEFAULT_RENDERER_SETTINGS };
  const reset: string[] = [];
  for (const key of Object.keys(VALID) as SettingKey[])
    if (Object.hasOwn(raw, key)) {
      if (VALID[key](raw[key])) out[key] = raw[key];
      else reset.push(key);
    }
  return { settings: out as RendererSettings, reset };
}

/** Restore Defaults for one section (REQ-UI-227). @pre None. @post `current` with only that section's keys at their defaults; library resets `confirmedLocations` to []. @undefinedBehaviour None. */
export function restoreSectionDefaults(current: RendererSettings, section: SettingsSection): RendererSettings {
  return { ...current, ...Object.fromEntries(SETTINGS_SECTIONS[section].map((k) => [k, DEFAULT_RENDERER_SETTINGS[k]])) };
}

/** The first-run notices before any other view; reads only its three callbacks (REQ-UI-110, 202; RFC-0001 REQ-UI-010, 067). @pre None. @post A region with an `h1`, each notice and three native buttons. @undefinedBehaviour None. */
export function FirstRunView({
  onContinue,
  onOpenDoc,
  onChooseLocation,
}: Readonly<{ onContinue: () => void; onOpenDoc: (id: BundledDocId) => void; onChooseLocation: () => void }>): ReactElement {
  const titleId = useId();
  const a = STRINGS.actions;
  return el(
    'section',
    { role: 'region', 'aria-labelledby': titleId, className: 'vs-first-run' },
    el('h1', { id: titleId }, STRINGS.firstRun.heading),
    ...FIRST_RUN_NOTICES.map((n) => el('p', { key: n.id, 'data-notice': n.id }, n.text)),
    button(a.openPreserving, () => onOpenDoc('preserving-agent-sessions')),
    button(a.chooseLocation, onChooseLocation),
    button(a.continue, onContinue),
  );
}

/** The empty library (REQ-UI-201). @pre None. @post A heading, Add Folder… and the drop hint. @undefinedBehaviour None. */
export function EmptyLibraryView({ onAddFolder }: Readonly<{ onAddFolder: () => void }>): ReactElement {
  const titleId = useId();
  return el(
    'section',
    { role: 'region', 'aria-labelledby': titleId, className: 'vs-empty' },
    el('h2', { id: titleId }, STRINGS.empty.heading),
    button(STRINGS.actions.addFolder, onAddFolder),
    el('p', null, STRINGS.empty.dropHint),
  );
}

const moveFocus = (e: KeyboardEvent<HTMLElement>, to: Element | null): void => {
  e.preventDefault();
  if (to instanceof HTMLElement) to.focus();
};
/** The library list box, newest first, with the selection count (REQ-UI-200, 203). @pre None. @post One option per session; a status while several are selected. @undefinedBehaviour None. */
export function LibraryPane({ sessions, selectedIds, onSelectionChange }: LibraryPaneProps): ReactElement {
  const selected = new Set(selectedIds);
  const sorted = sortLibrarySessions(sessions);
  const focusAt = Math.max(
    0,
    sorted.findIndex((s) => selected.has(s.id)),
  );
  const pick = (id: string, add: boolean): void =>
    onSelectionChange(!add ? [id] : selected.has(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id]);
  const onKeyDown = (id: string) => (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowDown') moveFocus(e, e.currentTarget.nextElementSibling);
    else if (e.key === 'ArrowUp') moveFocus(e, e.currentTarget.previousElementSibling);
    else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      pick(id, e.metaKey || e.ctrlKey);
    }
  };
  const options = sorted.map((s, i) =>
    el(
      'li',
      {
        key: s.id,
        role: 'option',
        'aria-selected': selected.has(s.id),
        tabIndex: i === focusAt ? 0 : -1,
        onClick: (e: { metaKey: boolean; ctrlKey: boolean }) => pick(s.id, e.metaKey || e.ctrlKey),
        onKeyDown: onKeyDown(s.id),
      },
      `${s.harness} ${s.contentRootPrefix}`,
    ),
  );
  return el(
    'div',
    { className: 'vs-library' },
    el('ul', { role: 'listbox', 'aria-multiselectable': true, 'aria-label': STRINGS.regions.library }, ...options),
    selectedIds.length > 1 ? el('p', { role: 'status' }, STRINGS.library.selected(selectedIds.length)) : null,
  );
}

/** Details of the active item beside the session view (REQ-UI-204, 211). @pre None. @post A heading, label and `lang=""` value pairs and Close. @undefinedBehaviour None. */
export function DetailPanel({ title, entries, onClose }: Readonly<{ title: string; entries: readonly DetailEntry[]; onClose: () => void }>): ReactElement {
  const titleId = useId();
  const rows = entries.flatMap((e, i) => [el('dt', { key: `t${i}` }, e.label), el('dd', { key: `d${i}`, lang: '' }, marked(e.value))]);
  return el(
    'section',
    { 'aria-labelledby': titleId, className: 'vs-detail' },
    el('h2', { id: titleId }, title),
    el('dl', null, ...rows),
    button(STRINGS.actions.close, onClose),
  );
}

const statusItem = (key: string, text: string, ...after: ReactNode[]): ReactElement =>
  el('span', { key, className: 'vs-status-item' }, el('span', { role: 'status' }, text), ...after);
/** The status bar: library, jobs, re-parse, update, indexing and location; messages are status messages, a failure an alert (REQ-UI-208, 210; RFC-0013 REQ-SEC-516). @pre None. @post One item per present message. @undefinedBehaviour None. */
export function StatusBar(p: StatusBarProps): ReactElement {
  const [st, a, idx] = [STRINGS.status, STRINGS.actions, p.indexing];
  const library = p.libraryVariable ? `${p.libraryName} (${st.libraryFrom(p.libraryVariable)})` : p.libraryName;
  const indexing = !idx
    ? null
    : idx.paused
      ? statusItem('idx', st.indexingPaused, button(a.resumeIndexing, p.onResumeIndexing))
      : statusItem('idx', st.indexingProgress(idx.examined, idx.total), button(a.pauseIndexing, p.onPauseIndexing));
  return el(
    'div',
    { className: 'vs-status-bar' },
    p.libraryName ? statusItem('lib', library) : null,
    ...p.jobs.map((j) =>
      statusItem(
        `job:${j.id}`,
        j.label,
        button(a.cancel, () => p.onCancelJob(j.id)),
      ),
    ),
    p.reparseCount > 0 ? statusItem('reparse', st.reparseCount(p.reparseCount), button(a.reparse, p.onReparse)) : null,
    p.update ? statusItem('update', st.updateReady(p.update.version), button(a.restart, p.onRestart)) : null,
    indexing,
    p.locationWarning ? statusItem('loc', p.locationWarning === 'synced' ? st.syncedWarning : st.unknownWarning) : null,
    p.failure ? el('p', { role: 'alert' }, p.failure) : null,
  );
}

const SETTING_LABELS = STRINGS.settings as unknown as Readonly<Record<string, unknown>>;
const label = (k: string): string => {
  const v = SETTING_LABELS[k];
  return typeof v === 'string' ? v : k;
};
const ZONES: readonly string[] = ['UTC', ...Intl.supportedValuesOf('timeZone').filter((z) => z !== 'UTC')];
const OPTIONS: Partial<Record<SettingKey, readonly (string | number)[]>> = {
  ...{ appearance: C.APPEARANCE_VALUES, zoom: C.ZOOM_STEPS, displayZone: ZONES },
  ...{ 'band.edge': C.BAND_EDGES, 'band.density': C.BAND_DENSITIES, updates: C.UPDATE_MODES },
};
/** The control showing one setting's current value. @pre A known key. @post A native checkbox, select or input. @undefinedBehaviour None. */
function settingControl(key: SettingKey, value: unknown, onChange: SettingsViewProps['onChange']): ReactElement {
  const options = OPTIONS[key];
  if (typeof value === 'boolean') return el('input', { type: 'checkbox', checked: value, onChange: (e) => onChange(key, e.currentTarget.checked) });
  if (options) {
    const list = options.includes(value as string) ? options : [value as string, ...options];
    const parse = (v: string): unknown => (key === 'zoom' ? Number(v) : v);
    return el(
      'select',
      { value: String(value), onChange: (e: ChangeEvent<HTMLSelectElement>) => onChange(key, parse(e.currentTarget.value)) },
      ...list.map((o) => el('option', { key: o, value: String(o) }, String(o))),
    );
  }
  if (key === 'search.indexWorkers') {
    const toValue = (v: string): number | null => (v === '' ? null : Number(v));
    return el('input', {
      type: 'number',
      min: 1,
      max: 4,
      value: (value as number | null) ?? '',
      onChange: (e) => onChange(key, toValue(e.currentTarget.value)),
    });
  }
  return el('input', { type: 'text', readOnly: true, value: Array.isArray(value) ? value.join(', ') : String(value) });
}

/** Settings in seven labelled sections, each with Restore Defaults behind a confirmation; the library folder is read-only text with Change Location… (the folder dialog stays in the main process) and the confirmed locations a count with Clear Confirmations (REQ-UI-225 to 227). @pre Resolved settings. @post Fieldsets with labelled controls, reset reports and the modal confirmation dialog when `confirming` names a section. @undefinedBehaviour None. */
export function SettingsView(p: SettingsViewProps): ReactElement {
  const [titleId, confirmId] = [useId(), useId()];
  const [st, a] = [STRINGS.settings, STRINGS.actions];
  const modal = useModal(p.confirming !== null);
  const library = [
    el('p', { key: 'folder' }, `${st.libraryFolder} `, p.libraryName ?? ''),
    button(a.changeLocation, () => p.onChangeLibrary?.(), 'change'),
    el('p', { key: 'count' }, st.confirmedCount(p.settings.confirmedLocations.length)),
    button(a.clearConfirmations, () => p.onRestoreSection('library'), 'clear'),
  ];
  const sections = (Object.keys(SETTINGS_SECTIONS) as SettingsSection[]).map((section) =>
    el(
      'fieldset',
      { key: section },
      el('legend', null, label(section)),
      ...(section === 'library'
        ? library
        : SETTINGS_SECTIONS[section].map((k) =>
            el(
              'label',
              { key: k },
              label(k),
              k === 'search.semantic' ? el('span', { className: 'vs-alpha' }, ` ${st.alpha}`) : null,
              ' ',
              settingControl(k, p.settings[k], p.onChange),
            ),
          )),
      button(a.restoreDefaults, () => p.onRestoreSection(section)),
    ),
  );
  const dialog = p.confirming
    ? el(
        'dialog',
        { ref: modal, 'aria-modal': true, 'aria-labelledby': confirmId, onCancel: onCancelOf(p.onCancelRestore) },
        el('p', { id: confirmId }, p.confirming === 'library' ? st.confirmClear : st.confirmRestore(label(p.confirming))),
        button(STRINGS.actions.confirm, p.onConfirmRestore),
        button(STRINGS.actions.cancel, p.onCancelRestore),
      )
    : null;
  return el(
    'section',
    { role: 'region', 'aria-labelledby': titleId, className: 'vs-settings' },
    el('h2', { id: titleId }, STRINGS.settings.title),
    p.onBack ? button(STRINGS.actions.back, p.onBack) : null,
    ...p.reset.map((k) => el('p', { key: `reset:${k}`, role: 'status' }, STRINGS.settings.reset(label(k)))),
    ...sections,
    dialog,
  );
}

/** About: version, build, update mode and source, last check, licence and contact as plain text, the build-age notice and the accessibility statement (REQ-UPD-006; RFC-0001 REQ-UI-039; REQ-UI-237). @pre ISO instants. @post A region with Back. @undefinedBehaviour None. */
export function AboutView(p: AboutProps): ReactElement {
  const titleId = useId();
  const ab = STRINGS.about;
  const rows: readonly (readonly [string, string])[] = [
    [ab.version, p.version],
    [ab.buildHash, p.buildHash],
    [ab.updateMode, p.updateMode],
    [ab.updateModeSource, p.updateModeSource],
    [ab.lastCheck, p.lastCheck ?? ab.never],
    [ab.licence, ab.licenceName],
    [ab.contact, PRODUCT_CONTACT_EMAIL],
    [ab.repository, PRODUCT_REPOSITORY],
  ];
  const notice = formatBuildAgeNotice(p.buildDateIso, p.nowIso);
  return el(
    'section',
    { role: 'region', 'aria-labelledby': titleId, className: 'vs-about' },
    el('h2', { id: titleId }, STRINGS.commands['help.about']),
    button(STRINGS.actions.back, p.onBack),
    el('dl', null, ...rows.flatMap(([k, v]) => [el('dt', { key: `t:${k}` }, k), el('dd', { key: `d:${k}` }, v)])),
    notice ? el('p', { role: 'status' }, notice) : null,
    el('p', null, ACCESSIBILITY_STATEMENT),
  );
}

/** Go to Record: an exact locator or a record hash prefix, several matches listed, none said (REQ-UI-239). @pre None. @post A dialog with a labelled input, the match list or message, Go and Close. @undefinedBehaviour None. */
export function GoToRecordDialog(
  p: Readonly<{ records: readonly RecordKey[]; query: string; onQueryChange: (q: string) => void; onGo: (r: RecordKey) => void; onClose: () => void }>,
): ReactElement {
  const [titleId, inputId] = [useId(), useId()];
  const modal = useModal(true);
  const r = STRINGS.record;
  const found = p.query.trim() === '' ? null : findMatchingRecords(p.records, p.query);
  const single = found?.status === 'single' ? found.matches[0] : undefined;
  const go = (): void => {
    if (single) p.onGo(single);
  };
  const many = found?.status === 'multiple' ? found.matches : [];
  return el(
    'dialog',
    { ref: modal, 'aria-modal': true, 'aria-labelledby': titleId, onCancel: onCancelOf(p.onClose) },
    el('h2', { id: titleId }, r.goTo),
    el('label', { htmlFor: inputId }, r.query),
    el('input', {
      id: inputId,
      type: 'text',
      value: p.query,
      onChange: (e) => p.onQueryChange(e.currentTarget.value),
      onKeyDown: (e) => e.key === 'Enter' && go(),
    }),
    found?.status === 'none' ? el('p', { role: 'status' }, r.noneMatch) : null,
    many.length > 0 ? el('p', { role: 'status' }, r.manyMatch(many.length)) : null,
    many.length > 0
      ? el(
          'ul',
          null,
          ...many.map((m) =>
            el(
              'li',
              { key: m.recordHash },
              button(m.locator, () => p.onGo(m)),
            ),
          ),
        )
      : null,
    el('button', { type: 'button', disabled: single === undefined, onClick: go }, STRINGS.actions.go),
    button(STRINGS.actions.close, p.onClose),
  );
}
