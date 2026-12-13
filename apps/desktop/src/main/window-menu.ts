// RED stub for apps/desktop/src/main/window-menu.ts.
import type { BuildFlavour, Platform } from '@viewsesh/core/paths';
import type { AppearanceSetting, WindowType, ZoomStep } from '../shared/ipc-contracts.ts';

export const HARDENED_WEB_PREFERENCES = Object.freeze({
  contextIsolation: false,
  sandbox: false,
  nodeIntegration: true,
  nodeIntegrationInWorker: true,
  nodeIntegrationInSubFrames: true,
  webSecurity: false,
  allowRunningInsecureContent: true,
  webviewTag: true,
  spellcheck: true,
  navigateOnDragDrop: true,
});

export const FORBIDDEN_RELEASE_MENU_ROLES: ReadonlySet<string> = new Set();

export interface ShellLike {
  openExternal(url: string): Promise<void> | void;
  openPath(targetPath: string): Promise<string> | string;
  showItemInFolder(fullPath: string): void;
}
export interface MenuItemSpec {
  readonly id?: string;
  readonly label?: string;
  readonly role?: string;
  readonly type?: 'normal' | 'separator' | 'checkbox';
  readonly accelerator?: string;
  readonly checked?: boolean;
  readonly click?: () => void;
  readonly submenu?: readonly MenuItemSpec[];
}
export interface WebContentsLike {
  on(event: string, listener: (event: { preventDefault(): void }, ...args: unknown[]) => void): void;
  setWindowOpenHandler(handler: (details: { url: string }) => { action: 'deny' | 'allow' }): void;
  setZoomFactor?(factor: number): void;
}
export interface NativeThemeLike {
  themeSource: 'system' | 'light' | 'dark';
}
export interface BuildMenuOptions {
  readonly platform: Platform;
  readonly flavour: BuildFlavour;
  readonly onCommand: (commandId: string) => void;
  readonly shell: ShellLike;
  readonly getLogDirectory: () => string;
  readonly listDir?: (dir: string) => readonly string[];
}

export function createBrowserWindowOptions(
  _preloadPath: string,
  _windowType: WindowType,
  _overrides?: Readonly<Record<string, unknown>>,
): { readonly title: string; readonly autoHideMenuBar: boolean; readonly webPreferences: typeof HARDENED_WEB_PREFERENCES & { readonly preload: string } } {
  return { title: '', autoHideMenuBar: true, webPreferences: { ...HARDENED_WEB_PREFERENCES, preload: '' } };
}
export function attachWindowNavigationGuards(_webContents: WebContentsLike): void {}
export function assertSafeOsChromeText(_text: string): void {}
export function formatSafeWindowTitle(_session?: { readonly harness: string; readonly contentRootPrefix: string }): string {
  return '';
}
export function findNewestLogFile(_logDir: string, _listDir?: (dir: string) => readonly string[]): string | null {
  return null;
}
export function buildApplicationMenuTemplate(_options: BuildMenuOptions): readonly MenuItemSpec[] {
  return [];
}
export function applyAppearanceTheme(_nativeTheme: NativeThemeLike, _appearance: AppearanceSetting): void {}
export function stepWindowZoom(_currentPercent: ZoomStep, _direction: 'in' | 'out' | 'actual', _windowType: WindowType, _webContents?: WebContentsLike): ZoomStep {
  return 100;
}
