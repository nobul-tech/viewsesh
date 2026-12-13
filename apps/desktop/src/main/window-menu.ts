// Hardened BrowserWindow defaults, navigation guards, OS-chrome sanitization, RFC-0011 menus,
// appearance themeSource, and isolated window zoom (REQ-SEC-001, 005, 350, 351, 353; REQ-UI-228, 232).
import fs from 'node:fs';
import path from 'node:path';
import { parseLogFileName } from '@viewsesh/core/logging';
import { type BuildFlavour, type Platform, PRODUCT_NAME } from '@viewsesh/core/paths';
import { isMarkedCodePoint } from '@viewsesh/core/render';
import { APPEARANCE_VALUES, type AppearanceSetting, type WindowType, ZOOM_STEPS, type ZoomStep } from '../shared/ipc-contracts.ts';

export const HARDENED_WEB_PREFERENCES = Object.freeze({
  contextIsolation: true,
  sandbox: true,
  nodeIntegration: false,
  nodeIntegrationInWorker: false,
  nodeIntegrationInSubFrames: false,
  webSecurity: true,
  allowRunningInsecureContent: false,
  webviewTag: false,
  spellcheck: false,
  navigateOnDragDrop: false,
});
export const FORBIDDEN_RELEASE_MENU_ROLES: ReadonlySet<string> = new Set(['reload', 'forceReload', 'toggleDevTools', 'services', 'about']);
const [HARNESS_RE, PREFIX_RE] = [/^[A-Za-z0-9][A-Za-z0-9 _-]{0,31}$/, /^[0-9a-f]{12}$/];

export type ShellLike = {
  openExternal(url: string): Promise<void> | void;
  openPath(targetPath: string): Promise<string> | string;
  showItemInFolder(fullPath: string): void;
};
export type MenuItemSpec = Readonly<{
  id?: string;
  label?: string;
  role?: string;
  type?: 'normal' | 'separator' | 'checkbox';
  accelerator?: string;
  checked?: boolean;
  click?: () => void;
  submenu?: readonly MenuItemSpec[];
}>;
export type WebContentsLike = {
  on(event: string, listener: (event: { preventDefault(): void }, ...args: unknown[]) => void): void;
  setWindowOpenHandler(handler: (details: { url: string }) => { action: 'deny' | 'allow' }): void;
  setZoomFactor?(factor: number): void;
};
export type NativeThemeLike = { themeSource: AppearanceSetting };
export type BuildMenuOptions = Readonly<{
  platform: Platform;
  flavour: BuildFlavour;
  onCommand: (commandId: string) => void;
  shell: ShellLike;
  getLogDirectory: () => string;
  listDir?: (dir: string) => readonly string[];
}>;

/** Builds BrowserWindow options with non-overridable hardened `webPreferences` (REQ-SEC-001, REQ-UI-213). @pre `preloadPath` string. @post Locks isolation/sandbox/no-Node/no-spellcheck and `autoHideMenuBar: false`. @undefinedBehaviour None. */
export function createBrowserWindowOptions(preloadPath: string, _windowType: WindowType, overrides?: Readonly<Record<string, unknown>>) {
  const safeBase = overrides ? Object.fromEntries(Object.entries(overrides).filter(([k]) => k !== 'webPreferences' && k !== 'autoHideMenuBar')) : {};
  return { ...safeBase, title: PRODUCT_NAME, autoHideMenuBar: false, webPreferences: { ...HARDENED_WEB_PREFERENCES, preload: preloadPath } };
}

/** Attaches navigation, redirect, webview, and new-window denial guards to `webContents` (REQ-SEC-005). @pre `webContents` object. @post Blocks navigation, redirects, webviews, and window opens. @undefinedBehaviour None. */
export function attachWindowNavigationGuards(webContents: WebContentsLike): void {
  const prevent = (event: { preventDefault(): void }): void => event.preventDefault();
  for (const ev of ['will-navigate', 'will-redirect', 'will-attach-webview']) webContents.on(ev, prevent);
  webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
}

/** Asserts OS-chrome text holds zero `REQ-UI-026` control/bidi/invisible characters or path separators (REQ-SEC-351). @pre `text` string. @post Returns when safe; throws otherwise. @undefinedBehaviour Throws `Error` on forbidden chars. */
export function assertSafeOsChromeText(text: string): void {
  if (typeof text !== 'string' || /[\\/]/.test(text)) throw new Error('REQ-SEC-351: OS chrome text must not contain path separators.');
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0;
    if (cp === 0x09 || cp === 0x0a || isMarkedCodePoint(cp))
      throw new Error(`REQ-SEC-351: forbidden OS chrome code point U+${cp.toString(16).toUpperCase().padStart(4, '0')}.`);
  }
}

/** Formats main window title strictly from product name or validated harness + 12-hex content root prefix (REQ-SEC-351, REQ-UI-207). @pre Optional session descriptor. @post Safe OS chrome title. @undefinedBehaviour Throws on invalid harness or prefix. */
export function formatSafeWindowTitle(session?: { readonly harness: string; readonly contentRootPrefix: string }): string {
  if (!session) return PRODUCT_NAME;
  assertSafeOsChromeText(session.harness);
  if (!HARNESS_RE.test(session.harness) || !PREFIX_RE.test(session.contentRootPrefix)) throw new Error('REQ-SEC-351: invalid session title components.');
  return `${session.harness} ${session.contentRootPrefix} - ${PRODUCT_NAME}`;
}

/** Finds the newest RFC-0013 log file inside `logDir` (REQ-SEC-353, REQ-LOG-031). @pre Resolved `logs/` dir. @post Full path to newest matching log file or `null`. @undefinedBehaviour None. */
export function findNewestLogFile(logDir: string, listDir?: (dir: string) => readonly string[]): string | null {
  try {
    const names = listDir ? listDir(logDir) : fs.readdirSync(logDir);
    const newest = names
      .map((name) => ({ name, info: parseLogFileName(name) }))
      .filter((e): e is { name: string; info: NonNullable<ReturnType<typeof parseLogFileName>> } => e.info !== null)
      .sort((a, b) =>
        a.info.date !== b.info.date ? (a.info.date < b.info.date ? -1 : 1) : (a.info.sequence ?? 1) - (b.info.sequence ?? 1) || a.name.localeCompare(b.name),
      )
      .at(-1);
    return newest ? path.join(logDir, newest.name) : null;
  } catch {
    return null;
  }
}

const parseCmds = (spec: string, onCommand: (id: string) => void): MenuItemSpec[] =>
  spec.split(';').map((entry) => {
    const [id = '', label = '', acc] = entry.split('|');
    return { id, label, ...(acc ? { accelerator: acc } : {}), click: () => onCommand(id) };
  });

const FILE_SPEC =
  'file.add-folder|Add Folder…|CommandOrControl+O;file.open-handover|Open Hand-over…;file.export|Export…|CommandOrControl+Shift+E;file.export-png|Export Visible Area as PNG;file.export-pdf|Export Range as PDF;file.verify-library|Verify Library;file.reparse|Re-parse Sessions…;file.pause-indexing|Pause Indexing;file.resume-indexing|Resume Indexing;file.reindex|Reindex;file.rebuild-keyword-index|Rebuild Keyword Index';
const VIEW_SPEC =
  'view.library-pane|Library Pane|CommandOrControl+Shift+L;view.detail-panel|Detail Panel|CommandOrControl+Shift+D;view.status-bar|Status Bar;view.provenance-band|Provenance Band|CommandOrControl+Shift+B;view.raw-text|Raw Text|CommandOrControl+Shift+T';
const ZOOM_SPEC = 'view.zoom-in|Zoom In|CommandOrControl+=;view.zoom-out|Zoom Out|CommandOrControl+-;view.zoom-actual|Actual Size|CommandOrControl+0';
const HELP_SPEC =
  'help.shortcuts|Keyboard Shortcuts|CommandOrControl+/;help.methodology|Methodology;help.preserving|Preserving Agent Sessions;help.notices|Notices';

/** Builds the RFC-0011 application menu omitting forbidden release roles and limiting `shell` solely to Help > Show Logs Folder (REQ-SEC-350, 353, REQ-UI-213). @pre Valid options. @post Complete OS menu template. @undefinedBehaviour None. */
export function buildApplicationMenuTemplate(options: BuildMenuOptions): readonly MenuItemSpec[] {
  const { platform, onCommand, shell, getLogDirectory, listDir } = options;
  const [isMac, sep]: [boolean, MenuItemSpec] = [platform === 'darwin', { type: 'separator' }];
  const cmd = (id: string, label: string, acc?: string): MenuItemSpec => ({ id, label, ...(acc ? { accelerator: acc } : {}), click: () => onCommand(id) });
  const roles = (names: string): MenuItemSpec[] => names.split(' ').map((role) => ({ role }));
  const top = (label: string, submenu: readonly MenuItemSpec[], role?: string): MenuItemSpec => ({
    label: isMac ? label.replaceAll('&', '') : label,
    ...(role ? { role } : {}),
    submenu,
  });
  const editSpec = `edit.copy-record-ref|Copy Record Reference|CommandOrControl+Shift+C;edit.find|Find|CommandOrControl+F;edit.find-next|Find Next|${isMac ? 'Command+G' : 'F3'};edit.find-prev|Find Previous|${isMac ? 'Shift+Command+G' : 'Shift+F3'};edit.go-to-record|Go to Record…|CommandOrControl+L`;
  const appearanceSub = parseCmds('view.appearance.system|System;view.appearance.light|Light;view.appearance.dark|Dark', onCommand);
  const showLogs: MenuItemSpec = {
    id: 'help.show-logs-folder',
    label: 'Show Logs Folder',
    click: () => {
      const newest = findNewestLogFile(getLogDirectory(), listDir);
      if (newest) shell.showItemInFolder(newest);
    },
  };
  const verbose: MenuItemSpec = {
    id: 'help.verbose-logging',
    label: 'Verbose Logging',
    type: 'checkbox',
    checked: false,
    click: () => onCommand('help.verbose-logging'),
  };
  const macApp: MenuItemSpec[] = isMac
    ? [
        {
          label: PRODUCT_NAME,
          submenu: [
            cmd('help.about', `About ${PRODUCT_NAME}`),
            cmd('app.settings', 'Settings…', 'Command+,'),
            sep,
            ...roles('hide hideOthers unhide'),
            sep,
            { role: 'quit' },
          ],
        },
      ]
    : [];
  const fileTail: MenuItemSpec[] = isMac ? [] : [cmd('app.settings', 'Settings…', 'CommandOrControl+,'), { id: 'app.quit', label: 'Exit', role: 'quit' }];
  return [
    ...macApp,
    top('&File', [...parseCmds(FILE_SPEC, onCommand), { id: 'file.close-window', label: 'Close Window', role: 'close' }, ...fileTail]),
    top('&Edit', [...roles('undo redo'), sep, ...roles('cut copy paste selectAll'), sep, ...parseCmds(editSpec, onCommand)]),
    top('&View', [
      ...parseCmds(VIEW_SPEC, onCommand),
      { id: 'view.appearance', label: 'Appearance', submenu: appearanceSub },
      ...parseCmds(ZOOM_SPEC, onCommand),
      { role: 'togglefullscreen' },
    ]),
    top('&Window', roles('minimize zoom'), 'windowMenu'),
    top(
      '&Help',
      [
        ...parseCmds(HELP_SPEC, onCommand),
        showLogs,
        cmd('help.copy-diagnostics', 'Copy Diagnostics'),
        verbose,
        ...(isMac ? [] : [cmd('help.about', `About ${PRODUCT_NAME}`)]),
      ],
      isMac ? 'help' : undefined,
    ),
  ];
}

/** Updates Electron `nativeTheme.themeSource` for Appearance (REQ-UI-228). @pre Valid appearance. @post Sets `themeSource`. @undefinedBehaviour Throws on invalid value. */
export function applyAppearanceTheme(nativeTheme: NativeThemeLike, appearance: AppearanceSetting): void {
  if (!APPEARANCE_VALUES.includes(appearance)) throw new Error(`REQ-UI-228: unsupported appearance ${String(appearance)}.`);
  nativeTheme.themeSource = appearance;
}

/** Steps main-window zoom across 50%..400% while leaving export windows isolated at 100% (REQ-UI-232). @pre Valid `ZoomStep`. @post Updates zoom factor on `'main'` only. @undefinedBehaviour Export windows return `100`. */
export function stepWindowZoom(currentPercent: ZoomStep, direction: 'in' | 'out' | 'actual', windowType: WindowType, webContents?: WebContentsLike): ZoomStep {
  if (windowType === 'export') return 100;
  const curIdx = Math.max(0, ZOOM_STEPS.indexOf(currentPercent));
  const nextIdx = direction === 'actual' ? ZOOM_STEPS.indexOf(100) : direction === 'in' ? Math.min(ZOOM_STEPS.length - 1, curIdx + 1) : Math.max(0, curIdx - 1);
  const next = ZOOM_STEPS[nextIdx] ?? 100;
  webContents?.setZoomFactor?.(next / 100);
  return next;
}
