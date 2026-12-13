// One typed command table for the application menu, the toolbar, row menus and the Keyboard Shortcuts view, with shortcut checks (RFC-0011 REQ-UI-212 to 215; Design "Commands", "Menus", "Shortcuts").
export type PlatformKey = 'darwin' | 'win32' | 'linux';
export type RegionId = 'toolbar' | 'library' | 'band' | 'session' | 'detail' | 'status';
export type MenuPlace = 'app' | 'file' | 'edit' | 'view' | 'appearance' | 'help';
export type CommandCondition = 'always' | 'library-open' | 'session-open' | 'record-active' | 'search-result-open' | ConditionOnIndex;
type ConditionOnIndex = 'indexing-running' | 'indexing-paused' | 'semantic-available';
export type CommandContext = Readonly<{ libraryOpen: boolean; sessionOpen: boolean; recordActive: boolean }> &
  Readonly<{ searchResultOpen: boolean; indexingPaused: boolean; semanticAvailable: boolean }>;
/** One table entry: `keys[p][0]` is the menu accelerator; `menu` null for key bindings; `scope` 'window' overlaps every region. */
export type CommandEntry = Readonly<{ id: string; kind: 'command' | 'binding'; label: string; keys: Readonly<Record<PlatformKey, readonly string[]>> }> &
  Readonly<{ menu: Readonly<Record<PlatformKey, MenuPlace | null>> | null; row?: true; scope: 'window' | RegionId; when: CommandCondition }>;

type Keys = CommandEntry['keys'];
type Menu = CommandEntry['menu'];
type Options = Partial<Pick<CommandEntry, 'row' | 'when'>>;
const all = (...k: string[]): Keys => ({ darwin: k, win32: k, linux: k });
const mac = (darwin: string[], other: string[]): Keys => ({ darwin, win32: other, linux: other });
const at = (place: MenuPlace | null, darwin: MenuPlace | null = place): Menu => ({ darwin, win32: place, linux: place });
const [NONE, F, E, V, H] = [all(), at('file'), at('edit'), at('view'), at('help')];
const cmd = (id: string, label: string, menu: Menu, keys: Keys = NONE, options: Options = {}): CommandEntry =>
  Object.freeze({ id, kind: 'command' as const, label, keys, menu, scope: 'window' as const, when: 'always' as const, ...options });
const bind = (id: string, label: string, key: string, scope: CommandEntry['scope'] = 'session'): CommandEntry =>
  Object.freeze({ id, kind: 'binding' as const, label, keys: all(key), menu: null, scope, when: 'always' as const });
const ROW = { row: true, when: 'record-active' } as const;

/** Every command and key binding in menu order within each place; row commands run Provenance, Raw, Raw Text, Copy Record Reference (REQ-UI-212, 238). */
export const COMMAND_TABLE: readonly CommandEntry[] = Object.freeze([
  cmd('file.add-folder', 'Add Folder…', F, all('CommandOrControl+O')),
  cmd('file.open-handover', 'Open Hand-over…', F),
  cmd('file.export', 'Export…', F, all('CommandOrControl+Shift+E')),
  cmd('file.export-png', 'Export Visible Area as PNG', F),
  cmd('file.export-pdf', 'Export Range as PDF', F),
  cmd('file.verify-library', 'Verify Library', F),
  cmd('file.reparse', 'Re-parse Sessions…', F),
  cmd('file.pause-indexing', 'Pause Indexing', F, NONE, { when: 'indexing-running' }),
  cmd('file.resume-indexing', 'Resume Indexing', F, NONE, { when: 'indexing-paused' }),
  cmd('file.reindex', 'Reindex', F, NONE, { when: 'semantic-available' }),
  cmd('file.rebuild-keyword-index', 'Rebuild Keyword Index', F),
  cmd('file.close-window', 'Close Window', F),
  cmd('record.provenance', 'Provenance', at(null), NONE, ROW),
  cmd('record.raw', 'Raw', at(null), NONE, ROW),
  cmd('view.library-pane', 'Library Pane', V, all('CommandOrControl+Shift+L')),
  cmd('view.detail-panel', 'Detail Panel', V, all('CommandOrControl+Shift+D')),
  cmd('view.status-bar', 'Status Bar', V),
  cmd('view.provenance-band', 'Provenance Band', V, all('CommandOrControl+Shift+B')),
  cmd('view.raw-text', 'Raw Text', V, all('CommandOrControl+Shift+T'), { row: true }),
  cmd('view.appearance.system', 'System', at('appearance')),
  cmd('view.appearance.light', 'Light', at('appearance')),
  cmd('view.appearance.dark', 'Dark', at('appearance')),
  cmd('view.zoom-in', 'Zoom In', V, all('CommandOrControl+=')),
  cmd('view.zoom-out', 'Zoom Out', V, all('CommandOrControl+-')),
  cmd('view.zoom-actual', 'Actual Size', V, all('CommandOrControl+0')),
  cmd('edit.copy-record-ref', 'Copy Record Reference', E, all('CommandOrControl+Shift+C'), ROW),
  cmd('edit.find', 'Find', E, all('CommandOrControl+F')),
  cmd('edit.find-next', 'Find Next', E, mac(['Command+G'], ['F3']), { when: 'search-result-open' }),
  cmd('edit.find-prev', 'Find Previous', E, mac(['Shift+Command+G'], ['Shift+F3']), { when: 'search-result-open' }),
  cmd('edit.go-to-record', 'Go to Record…', E, all('CommandOrControl+L'), { when: 'session-open' }),
  cmd('help.shortcuts', 'Keyboard Shortcuts', H, mac(['CommandOrControl+/'], ['CommandOrControl+/', 'F1'])),
  cmd('help.methodology', 'Methodology', H),
  cmd('help.preserving', 'Preserving Agent Sessions', H),
  cmd('help.notices', 'Notices', H),
  cmd('help.show-logs-folder', 'Show Logs Folder', H),
  cmd('help.copy-diagnostics', 'Copy Diagnostics', H),
  cmd('help.verbose-logging', 'Verbose Logging', H),
  cmd('help.about', 'About viewsesh', at('help', 'app')),
  cmd('app.settings', 'Settings…', at('file', 'app'), all('CommandOrControl+,')),
  cmd('app.quit', 'Exit', at('file', 'app')),
  bind('key.next-region', 'Next Region', 'F6', 'window'),
  bind('key.prev-region', 'Previous Region', 'Shift+F6', 'window'),
  bind('key.back', 'Back', 'Escape', 'window'),
  bind('key.context-menu', 'Open Context Menu', 'Shift+F10'),
  bind('key.prev-record', 'Previous Record', 'Up'),
  bind('key.next-record', 'Next Record', 'Down'),
  bind('key.page-up', 'Page Up', 'PageUp'),
  bind('key.page-down', 'Page Down', 'PageDown'),
  bind('key.first-record', 'First Record', 'Home'),
  bind('key.last-record', 'Last Record', 'End'),
  bind('key.collapse', 'Collapse Subtree', 'Left'),
  bind('key.expand', 'Expand Subtree', 'Right'),
  bind('key.enter-record', 'Enter Record', 'Return'),
]);
/** The one label of each table entry, by id (REQ-UI-211, 212; ruling 65ce-3-R3). */
export const COMMAND_LABELS: Readonly<Record<string, string>> = Object.freeze(Object.fromEntries(COMMAND_TABLE.map((e) => [e.id, e.label])));

const ALIASES: Readonly<Record<string, string>> = { Cmd: 'Command', Ctrl: 'Control', Option: 'Alt', Meta: 'Super' };
const MODIFIER_ORDER = ['Control', 'Alt', 'Shift', 'Super', 'Command'];
/** Puts an Electron accelerator in canonical form (REQ-UI-214). @pre `acc` uses Electron accelerator syntax. @post `CommandOrControl` becomes Command on darwin and Control elsewhere; modifiers sorted, one-character keys upper case. @undefinedBehaviour An accelerator whose key is `+` splits wrongly. */
export function normalizeAccelerator(acc: string, platform: PlatformKey): string {
  const own = platform === 'darwin' ? 'Command' : 'Control';
  const parts = acc.split('+').map((t) => (t === 'CommandOrControl' || t === 'CmdOrCtrl' ? own : (ALIASES[t] ?? t)));
  const key = parts.pop() ?? '';
  const mods = [...new Set(parts)].sort((a, b) => MODIFIER_ORDER.indexOf(a) - MODIFIER_ORDER.indexOf(b));
  return [...mods, key.length === 1 ? key.toUpperCase() : key].join('+');
}

const ROLE_KEYS = 'CommandOrControl+Z CommandOrControl+X CommandOrControl+C CommandOrControl+V CommandOrControl+A CommandOrControl+M CommandOrControl+W';
const reserve = (p: PlatformKey, extra: string): readonly string[] => Object.freeze(`${ROLE_KEYS} ${extra}`.split(' ').map((k) => normalizeAccelerator(k, p)));
/** Keys Electron's roles, macOS Help search and the Windows and Linux menu key own, normalized (Design "Shortcuts", REQ-UI-214). */
export const RESERVED_SHORTCUTS: Readonly<Record<PlatformKey, readonly string[]>> = Object.freeze({
  darwin: reserve('darwin', 'Shift+Command+Z Command+Q Command+H Alt+Command+H Control+Command+F Shift+Command+/'),
  win32: reserve('win32', 'Control+Y Alt+F4 F11 F10'),
  linux: reserve('linux', 'Shift+Control+Z Control+Q F11 F10'),
});

const CONDITIONS: Readonly<Record<CommandCondition, (c: CommandContext) => boolean>> = {
  always: () => true,
  'library-open': (c) => c.libraryOpen,
  'session-open': (c) => c.sessionOpen,
  'record-active': (c) => c.recordActive,
  'search-result-open': (c) => c.searchResultOpen,
  'indexing-running': (c) => !c.indexingPaused,
  'indexing-paused': (c) => c.indexingPaused,
  'semantic-available': (c) => c.semanticAvailable,
};
/** Tells whether an entry acts in a context; a disabled entry stays listed (REQ-UI-212). @pre `entry.when` is a `CommandCondition`. @post `true` when its condition holds. @undefinedBehaviour None. */
export function isCommandEnabled(entry: CommandEntry, ctx: CommandContext): boolean {
  return CONDITIONS[entry.when](ctx);
}

/** Checks a table on one OS: labels and conditions, menu or row places, reserved keys, clashes in overlapping scopes, Command or Control on command shortcuts, and no lone character keys (REQ-UI-214, 215; WCAG 2.1.4). @pre Entries have keys for `platform`. @post One message per problem naming the entry ids; `[]` when clean. @undefinedBehaviour None. */
export function validateCommandTable(platform: PlatformKey, table: readonly CommandEntry[] = COMMAND_TABLE): readonly string[] {
  const [out, seen, reserved] = [[] as string[], [] as { id: string; scope: string; key: string }[], new Set(RESERVED_SHORTCUTS[platform])];
  for (const e of table) {
    if (!e.label || !e.when) out.push(`${e.id}: an entry needs a label and a condition`);
    if (e.kind === 'command' && e.menu?.[platform] == null && e.row !== true) out.push(`${e.id}: a command needs a menu or row place on ${platform}`);
    for (const k of e.keys[platform]) {
      const key = normalizeAccelerator(k, platform);
      const mods = key.split('+');
      const last = mods.pop() ?? '';
      if (reserved.has(key)) out.push(`${e.id}: ${key} is reserved on ${platform}`);
      if (e.kind === 'command' && !mods.some((m) => m === 'Command' || m === 'Control') && !/^F(?:[1-9]|1\d|2[0-4])$/.test(last))
        out.push(`${e.id}: ${key} holds neither Command nor Control`);
      if (last.length === 1 && mods.every((m) => m === 'Shift')) out.push(`${e.id}: ${key} is a character key alone or with Shift only`);
      for (const s of seen)
        if (s.key === key && (s.scope === 'window' || e.scope === 'window' || s.scope === e.scope))
          out.push(`${s.id}, ${e.id}: both use ${key} in overlapping scopes`);
      seen.push({ id: e.id, scope: e.scope, key });
    }
  }
  return out;
}
