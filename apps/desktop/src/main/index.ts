// RED stub for apps/desktop/src/main/index.ts.
import type { BuildFlavour, Platform, ResolvedPaths } from '@viewsesh/core/paths';
import type { CrashReporterLike, ElectronProtocolLike, ElectronSessionLike } from './security.ts';
import type { MenuItemSpec, ShellLike } from './window-menu.ts';

export interface MainBootstrapDeps {
  readonly platform: Platform;
  readonly homedir: string;
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly argv: readonly string[];
  readonly flavour: BuildFlavour;
  readonly sourceRoot?: string;
  readonly rendererRootDir: string;
  readonly appVersion: string;
  readonly buildHash: string;
  readonly globalTarget: Record<string, unknown>;
  readonly app: { setPath(name: string, value: string): void; exit(code: number): void };
  readonly menu: { setApplicationMenu(template: readonly MenuItemSpec[]): void };
  readonly protocol: ElectronProtocolLike;
  readonly session: ElectronSessionLike;
  readonly shell: ShellLike;
  readonly crashReporter: CrashReporterLike;
  readonly createMainWindow: () => void;
  readonly onCommand?: (commandId: string) => void;
}

export interface MainBootstrapResult {
  readonly exited: boolean;
  readonly exitCode: number;
  readonly paths?: ResolvedPaths;
  readonly sessionDataDir?: string;
  readonly logDirectory?: string;
}

export async function updateSettingsFile(_settingsFile: string, _patch: Readonly<Record<string, unknown>>, _platform?: Platform): Promise<Record<string, unknown>> {
  return {};
}

export async function bootstrapMainProcess(_deps: MainBootstrapDeps): Promise<MainBootstrapResult> {
  return { exited: false, exitCode: 0 };
}
