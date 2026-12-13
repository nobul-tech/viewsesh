// Renderer command helpers: F6 region order, row and toolbar menus from the command table, record reference, Go to Record matching and the Keyboard Shortcuts view (RFC-0011 REQ-UI-212, 215, 216, 238, 239).
import { createElement as el, type ReactElement, useId } from 'react';
import {
  COMMAND_TABLE,
  type CommandContext,
  type CommandEntry,
  isCommandEnabled,
  normalizeAccelerator,
  type PlatformKey,
  type RegionId,
} from '../shared/commands.ts';
import { STRINGS } from './strings.ts';

export * from '../shared/commands.ts';

export type MenuEntryView = Readonly<{ id: string; label: string; enabled: boolean }>;
export type RecordRefSource = Readonly<{ harness: string; transcriptIdentity: string; locator: string; recordHash: string; sessionContentRoot: string }>;

/** Regions in RFC-0011 F6 order (REQ-UI-216). */
export const REGION_F6_ORDER: readonly RegionId[] = Object.freeze(['toolbar', 'library', 'band', 'session', 'detail', 'status']);

/** Picks the region F6 (or Shift+F6) moves focus to (REQ-UI-216). @pre None. @post The next shown region in F6 order, wrapping; the first (last when `reverse`) when `current` is hidden or null. @undefinedBehaviour `null` when no region is shown. */
export function nextRegionFocus(visible: readonly RegionId[], current: RegionId | null, reverse = false): RegionId | null {
  const shown = REGION_F6_ORDER.filter((r) => visible.includes(r));
  if (shown.length === 0) return null;
  const at = current === null ? -1 : shown.indexOf(current);
  if (at < 0) return (reverse ? shown.at(-1) : shown[0]) ?? null;
  return shown[(at + (reverse ? shown.length - 1 : 1)) % shown.length] ?? null;
}

const view = (e: CommandEntry, ctx: CommandContext): MenuEntryView => ({ id: e.id, label: e.label, enabled: isCommandEnabled(e, ctx) });
/** The record row's context menu in table order; unavailable entries stay listed, disabled (REQ-UI-212, 238). @pre None. @post One view per `row` entry. @undefinedBehaviour None. */
export function buildRowContextMenu(ctx: CommandContext): readonly MenuEntryView[] {
  return COMMAND_TABLE.filter((e) => e.row === true).map((e) => view(e, ctx));
}

const TOOLBAR_IDS = ['file.add-folder', 'file.export', 'view.provenance-band', 'view.raw-text', 'edit.find'];
/** The toolbar's commands, each also in a menu (REQ-UI-215). @pre The ids exist in `COMMAND_TABLE`. @post Five views in toolbar order. @undefinedBehaviour None. */
export function buildToolbarCommands(ctx: CommandContext): readonly MenuEntryView[] {
  return TOOLBAR_IDS.flatMap((id) => COMMAND_TABLE.filter((e) => e.id === id).map((e) => view(e, ctx)));
}

/** Copy Record Reference text: five plain `Label: value` lines (REQ-UI-238). @pre None. @post Values copied as given, never as markup. @undefinedBehaviour None. */
export function formatRecordReference(rec: RecordRefSource): string {
  const r = STRINGS.record;
  const lines = [
    [r.harness, rec.harness],
    [r.transcript, rec.transcriptIdentity],
    [r.locator, rec.locator],
    [r.recordHash, rec.recordHash],
    [r.sessionContentRoot, rec.sessionContentRoot],
  ];
  return lines.map(([label, value]) => `${label}: ${value}`).join('\n');
}

/** Go to Record matching: an exact locator, else a record hash prefix (REQ-UI-239). @pre None. @post Matches in record order with `single`, `multiple` or `none`. @undefinedBehaviour None. */
export function findMatchingRecords<T extends Readonly<{ locator: string; recordHash: string }>>(
  records: readonly T[],
  query: string,
): Readonly<{ status: 'single' | 'multiple' | 'none'; matches: readonly T[] }> {
  const q = query.trim();
  const byLocator = records.filter((r) => r.locator === q);
  const hex = q.toLowerCase();
  const matches = byLocator.length > 0 || !/^[0-9a-f]+$/.test(hex) ? byLocator : records.filter((r) => r.recordHash.startsWith(hex));
  return { status: matches.length === 0 ? 'none' : matches.length === 1 ? 'single' : 'multiple', matches };
}

/** Shortcut keys in words: Command on macOS, Ctrl elsewhere, ' or ' between keys (REQ-UI-212). @pre Electron accelerators. @post Normalized words. @undefinedBehaviour None. */
export function formatKeys(keys: readonly string[], platform: PlatformKey): string {
  const word = (m: string): string => (platform !== 'darwin' && m === 'Control' ? 'Ctrl' : m);
  return keys.map((k) => normalizeAccelerator(k, platform).split('+').map(word).join('+')).join(' or ');
}

/** The Keyboard Shortcuts view: one row per table entry with keys on the OS (REQ-UI-212, 206). @pre None. @post A labelled region with a heading, Back and the table. @undefinedBehaviour None. */
export function KeyboardShortcutsView(props: Readonly<{ platform: PlatformKey; onBack: () => void }>): ReactElement {
  const titleId = useId();
  const rows = COMMAND_TABLE.filter((e) => e.keys[props.platform].length > 0).map((e) =>
    el('tr', { key: e.id }, el('th', { scope: 'row' }, e.label), el('td', null, formatKeys(e.keys[props.platform], props.platform))),
  );
  return el(
    'section',
    { role: 'region', 'aria-labelledby': titleId },
    el('h2', { id: titleId }, STRINGS.commands['help.shortcuts']),
    el('button', { type: 'button', onClick: props.onBack }, STRINGS.actions.back),
    el('table', { 'aria-labelledby': titleId }, el('tbody', null, rows)),
  );
}
