// Toggleable provenance band synchronized with every painted frame commit and built-in field provider registry (F-UI-003, REQ-UI-088, REQ-PRV-027, UI-4, UI-6).
import { EXPORT_ATTESTATION_STATEMENT } from '@viewsesh/core/render';
import { createElement as el, type ReactElement } from 'react';
import { ALLOWED_BAND_FIELD_IDS, type BandDensity, type BandEdge } from '../shared/ipc-contracts.ts';
import * as rv from './render-value.ts';

/** Default REQ-UI-003 band field IDs (`source-path` off by default per REQ-UI-049). */
export const DEFAULT_BAND_FIELDS: readonly string[] = Object.freeze(
  'harness native-session-id transcript-id source-file locator-range content-root app-version build-hash render-time'.split(' '),
);
export type BandConfig = Readonly<{ on: boolean; fields: readonly string[]; edge: BandEdge; density: BandDensity }>;
/** Default band configuration: enabled at top edge with regular density (REQ-UI-003). */
export const DEFAULT_BAND_CONFIG: BandConfig = Object.freeze({ on: true, fields: DEFAULT_BAND_FIELDS, edge: 'top', density: 'regular' });
export type VisibleRowSlice = Readonly<{ locator: string; sourceFileName: string; sourceFileHash: string; sourcePath: string; transcriptId: string }> &
  Readonly<{ fullyVisible: boolean; visibleByteStart?: number; visibleByteEnd?: number; hashMismatch?: boolean }>;
export type BandFrameState = Readonly<{ commitId: number; bandCommitId: number; harness: string; nativeSessionId: string; sessionContentRoot: string }> &
  Readonly<{ appVersion: string; buildHash: string; renderTimeUtc: string; visibleRows: readonly VisibleRowSlice[] }> &
  Readonly<{ updating?: boolean; hashMismatch?: Readonly<{ storedHash: string; recomputedHash: string }> }>;
export type BandFieldProvider = Readonly<{ id: string; label: string; requiredInDefaultSet: boolean; defaultVisible: boolean }> &
  Readonly<{ render: (state: BandFrameState) => rv.RenderValue }>;
export type ScrollSyncState = Readonly<{ commitId: number; scrollOffsetPx: number; containerScrollTop: 0; containerScrollLeft: 0 }>;
export type ScrollSyncKey = 'ArrowUp' | 'ArrowDown' | 'PageUp' | 'PageDown' | 'Home' | 'End';
export type ScrollSyncController = Readonly<{ getState: () => ScrollSyncState; handleWheel: (dy: number) => ScrollSyncState }> &
  Readonly<{ handleTrackpad: (dy: number) => ScrollSyncState; handleKey: (key: ScrollSyncKey) => ScrollSyncState }> &
  Readonly<{ handleFocusOffset: (top: number) => ScrollSyncState; handleScrollbarDrag: (off: number) => ScrollSyncState }>;

/** Formats the visible locator range, showing `"updating"` when out of sync or partial byte ranges when no record fits whole (REQ-UI-003, 044, 106). @pre `state` describes the painted frame and band commit ID. @post Returns `"updating"`, first..last locators, or 1..2 partial byte ranges. @undefinedBehaviour Empty `visibleRows` returns `'none'`. */
export function formatBandLocatorRange(state: BandFrameState): string {
  if (state.updating === true || state.bandCommitId !== state.commitId) return 'updating';
  const full = state.visibleRows.filter((r) => r.fullyVisible);
  if (full.length > 0) return full.length === 1 ? (full[0]?.locator ?? 'none') : `${full[0]?.locator ?? ''} .. ${full[full.length - 1]?.locator ?? ''}`;
  const partials = state.visibleRows.slice(0, 2);
  return partials.length === 0 ? 'none' : partials.map((r) => `${r.locator} bytes ${r.visibleByteStart ?? 0}..${r.visibleByteEnd ?? 0} (partial)`).join('; ');
}

const fmtSpan = (rows: readonly VisibleRowSlice[], pick: (r: VisibleRowSlice) => string, unit: string): string => {
  const [vals, n] = [rows.map(pick), new Set(rows.map(pick)).size];
  return n === 0 ? 'none' : n === 1 ? (vals[0] ?? 'none') : `${vals[0]} .. ${vals[vals.length - 1]} (${n} ${unit})`;
};
const mkProv = (id: string, label: string, req: boolean, def: boolean, render: (s: BandFrameState) => rv.RenderValue): [string, BandFieldProvider] => [
  id,
  Object.freeze({ id, label, requiredInDefaultSet: req, defaultVisible: def, render }),
];

/** Sealed built-in band field provider map matching `ALLOWED_BAND_FIELD_IDS` (REQ-UI-037, 108). */
export const BUILTIN_BAND_PROVIDERS: ReadonlyMap<string, BandFieldProvider> = new Map(
  [
    mkProv('harness', 'Harness', true, true, (s) => rv.computedValue('harness', s.harness)),
    mkProv('native-session-id', 'Session ID', true, true, (s) => rv.fieldValue('native-session-id', s.nativeSessionId, 'writer-asserted')),
    mkProv('transcript-id', 'Transcript', true, true, (s) =>
      rv.computedValue(
        'transcript-id',
        fmtSpan(s.visibleRows, (r) => r.transcriptId, 'transcripts'),
      ),
    ),
    mkProv('source-file', 'Source file', true, true, (s) =>
      rv.computedValue(
        'source-file',
        fmtSpan(s.visibleRows, (r) => `${r.sourceFileName} (${r.sourceFileHash.slice(0, 32)})`, 'files'),
      ),
    ),
    mkProv('source-path', 'Source path', false, false, (s) =>
      rv.fieldValue(
        'source-path',
        fmtSpan(s.visibleRows, (r) => r.sourcePath, 'paths'),
        'observed',
      ),
    ),
    mkProv('locator-range', 'Locators', true, true, (s) => rv.computedValue('locator-range', formatBandLocatorRange(s))),
    mkProv('content-root', 'Content root', true, true, (s) => rv.computedValue('content-root', s.sessionContentRoot)),
    mkProv('app-version', 'Version', true, true, (s) => rv.computedValue('app-version', s.appVersion)),
    mkProv('build-hash', 'Build hash', true, true, (s) => rv.computedValue('build-hash', s.buildHash)),
    mkProv('render-time', 'Rendered', true, true, (s) => rv.computedValue('render-time', `${s.renderTimeUtc} (${rv.LOCAL_CLOCK_LABEL})`)),
    mkProv('scope-statement', 'Scope', false, false, () => rv.computedValue('scope-statement', EXPORT_ATTESTATION_STATEMENT)),
  ].filter(([id]) => ALLOWED_BAND_FIELD_IDS.has(id)),
);

/** Rejects runtime band provider registration because v0.1 accepts built-in providers only (REQ-UI-108). @pre Any runtime call. @post Always throws an actionable `Error` citing `REQ-UI-108`. @undefinedBehaviour Always throws. */
export function registerRuntimeBandProvider(provider: BandFieldProvider): never {
  throw new Error(
    `REQ-UI-108: runtime band provider "${provider.id}" rejected; v0.1 accepts built-in providers only. Action: register built-in providers in provenance-band.ts at build time.`,
  );
}

/** Creates a scripted scroll controller snapping offsets to whole device pixels and holding native scroll at 0 (REQ-UI-034, 050, 107, 120). @pre `totalHeight >= 0`, `viewportHeight > 0`. @post Updates `scrollOffsetPx` snapped to device pixels, increments `commitId`, and keeps native scroll 0. @undefinedBehaviour Non-positive `devicePixelRatio` defaults to 1. */
export function createScrollSyncController(
  options: Readonly<{ totalHeight: number; viewportHeight: number; devicePixelRatio?: number; rowHeight?: number }>,
): ScrollSyncController {
  const maxOff = Math.max(0, options.totalHeight - options.viewportHeight);
  const dpr = options.devicePixelRatio && options.devicePixelRatio > 0 ? options.devicePixelRatio : 1;
  const step = options.rowHeight && options.rowHeight > 0 ? options.rowHeight : 40;
  let state: ScrollSyncState = { commitId: 0, scrollOffsetPx: 0, containerScrollTop: 0, containerScrollLeft: 0 };
  const moveTo = (raw: number): ScrollSyncState => {
    const clamped = Math.max(0, Math.min(maxOff, Number.isFinite(raw) ? raw : state.scrollOffsetPx));
    state = { commitId: state.commitId + 1, scrollOffsetPx: Math.round(clamped * dpr) / dpr, containerScrollTop: 0, containerScrollLeft: 0 };
    return state;
  };
  return {
    getState: () => state,
    handleWheel: (dy) => moveTo(state.scrollOffsetPx + dy),
    handleTrackpad: (dy) => moveTo(state.scrollOffsetPx + dy),
    handleKey: (k) => {
      const off = state.scrollOffsetPx;
      const map: Record<ScrollSyncKey, number> = {
        ArrowDown: off + step,
        ArrowUp: off - step,
        PageDown: off + options.viewportHeight,
        PageUp: off - options.viewportHeight,
        End: maxOff,
        Home: 0,
      };
      return moveTo(map[k]);
    },
    handleFocusOffset: (top) => moveTo(top),
    handleScrollbarDrag: (off) => moveTo(off),
  };
}

/** Toggleable provenance band component rendering built-in text providers synchronized with each commit (F-UI-003, REQ-UI-079, 088, REQ-PRV-027). @pre `props.state` carries the current commit's visible rows and identifiers. @post Returns `null` when off; otherwise renders configured fields, hidden-field marker, hash-mismatch alert, and class-mark legend. @undefinedBehaviour Unknown field IDs are ignored. */
export function ProvenanceBand({ config, state }: Readonly<{ config?: Partial<BandConfig>; state: BandFrameState }>): ReactElement | null {
  const resolved: BandConfig = { ...DEFAULT_BAND_CONFIG, ...config };
  if (!resolved.on) return null;
  const isSync = state.updating !== true && state.bandCommitId === state.commitId;
  const hasMismatch = state.hashMismatch !== undefined || state.visibleRows.some((r) => r.hashMismatch === true);
  const shown = new Set(resolved.fields);
  const missing = DEFAULT_BAND_FIELDS.filter((id) => !shown.has(id));
  const items = resolved.fields.flatMap((id) => {
    const p = BUILTIN_BAND_PROVIDERS.get(id);
    if (!p) return [];
    const lbl = el('span', { className: 'vs-band-label' }, `${p.label}: `);
    return [el('span', { key: id, className: 'vs-band-field', 'data-band-field': id }, lbl, el(rv.RenderValueNode, { value: p.render(state) }))];
  });
  const baseA = { role: 'region', 'aria-label': 'Provenance band', className: 'vs-chrome-band', 'data-band-edge': resolved.edge };
  const syncA = { 'data-band-density': resolved.density, 'data-commit-id': String(state.commitId), 'data-band-sync': isSync ? 'synced' : 'updating' };
  const hAttr = { key: 'hidden', className: 'vs-band-hidden-marker', 'data-hidden-fields': missing.join(',') };
  const hiddenEl = missing.length > 0 ? el('span', hAttr, `Hidden fields: ${missing.join(', ')}`) : null;
  const mmEl = hasMismatch
    ? el('span', { key: 'mismatch', className: 'vs-band-mismatch-flag', role: 'alert' }, rv.formatIntegrityIndicator('mismatch', state.hashMismatch))
    : null;
  return el(
    'aside',
    { ...baseA, ...syncA, 'data-hash-mismatch': String(hasMismatch) },
    ...items,
    hiddenEl,
    mmEl,
    el('span', { key: 'legend', className: 'vs-band-legend' }, rv.CLASS_MARK_LEGEND),
  );
}
