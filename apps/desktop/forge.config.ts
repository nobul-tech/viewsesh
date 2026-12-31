// Electron Forge packager configuration (RFC-0008 Design, "Builds"): REQ-BLD-023, 075, 089, 192 and 193.
import { FuseV1Options, FuseVersion } from '@electron/fuses';
import { FusesPlugin } from '@electron-forge/plugin-fuses';
import type { VitePluginConfig } from '@electron-forge/plugin-vite';
import { APP_ID, PRODUCT_NAME } from '@viewsesh/core/paths';

// The Vite plugin's output directory, the only part of the app the package holds (REQ-BLD-023).
const VITE_DIR = '/.vite';

// macOS Finder metadata and AppleDouble files (REQ-BLD-192, D65ce-036).
const isMacMetadata = (name: string): boolean => name === '.DS_Store' || name.startsWith('._');

// The packager passes each path relative to the app root with a leading separator; the root itself is ''.
// The package keeps the root and .vite/, and leaves out everything else and every macOS metadata file at any depth.
const ignore = (file: string): boolean => {
  const posix = file.replaceAll('\\', '/');
  if (posix === '') return false;
  if (posix !== VITE_DIR && !posix.startsWith(`${VITE_DIR}/`)) return true;
  return posix.split('/').some(isMacMetadata);
};

// Every path is relative to apps/desktop and names a file there (REQ-BLD-193).
const vite: VitePluginConfig = {
  build: [
    { entry: 'src/main/index.ts', config: 'vite.main.config.mts', target: 'main' },
    { entry: 'src/preload/index.ts', config: 'vite.preload.config.mts', target: 'preload' },
  ],
  renderer: [{ name: 'main_window', config: 'vite.renderer.config.mts' }],
};

// Every fuse of Electron 45's version 1 schema, as Design, "Builds" sets it (REQ-BLD-089, RFC-0001 REQ-SEC-014).
// strictlyRequireAllFuses fails packaging when a newer Electron adds a fuse this list does not set.
const fuses = new FusesPlugin({
  version: FuseVersion.V1,
  strictlyRequireAllFuses: true,
  [FuseV1Options.RunAsNode]: false,
  [FuseV1Options.EnableCookieEncryption]: false,
  [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
  [FuseV1Options.EnableNodeCliInspectArguments]: false,
  [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
  [FuseV1Options.OnlyLoadAppFromAsar]: true,
  [FuseV1Options.LoadBrowserProcessSpecificV8Snapshot]: false,
  [FuseV1Options.GrantFileProtocolExtraPrivileges]: false,
  [FuseV1Options.WasmTrapHandlers]: true,
});

export default {
  packagerConfig: {
    // The ASAR archive the OnlyLoadAppFromAsar and EnableEmbeddedAsarIntegrityValidation fuses require.
    asar: true,
    name: PRODUCT_NAME,
    executableName: PRODUCT_NAME,
    appBundleId: APP_ID,
    ignore,
  },
  // Zip archives only, unsigned (D7141-012); installers wait on the RFC-0008 unresolved question of which installers ship in v0.1.
  makers: [{ name: '@electron-forge/maker-zip', platforms: ['darwin', 'win32', 'linux'], config: {} }],
  plugins: [{ name: '@electron-forge/plugin-vite', config: vite }, fuses],
};
