// Unit tests for RFC-0008 REQ-BLD-023 (only .vite/ output is packed, so no .ts file ships), REQ-BLD-192 (macOS metadata left out of the packaged app), REQ-BLD-193 (the packager's Vite entries and configurations exist) and REQ-BLD-075 (packager names from @viewsesh/core/paths).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { APP_ID, PRODUCT_NAME } from '@viewsesh/core/paths';

interface PackagerConfigShape {
  name?: unknown;
  executableName?: unknown;
  appBundleId?: unknown;
  ignore?: unknown;
}

interface ForgeConfigShape {
  packagerConfig?: PackagerConfigShape;
  plugins?: unknown[];
}

interface VitePluginConfigShape {
  build?: unknown;
  renderer?: unknown;
}

const DESKTOP_DIR = path.resolve(import.meta.dirname, '..');
const CONFIG_URL = new URL('../forge.config.ts', import.meta.url).href;

const loadForgeConfig = async (): Promise<ForgeConfigShape> => {
  const mod = (await import(CONFIG_URL).catch((e: unknown): never => assert.fail(`Not implemented: apps/desktop/forge.config.ts (${String(e)})`))) as {
    default?: ForgeConfigShape;
  };
  assert.ok(mod.default, 'apps/desktop/forge.config.ts has no default export');
  return mod.default;
};

const loadIgnore = async (): Promise<(file: string) => boolean> => {
  const { packagerConfig } = await loadForgeConfig();
  const ignore = packagerConfig?.ignore;
  assert.equal(typeof ignore, 'function', 'packagerConfig.ignore is a function (file: string) => boolean');
  return ignore as (file: string) => boolean;
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

const loadVitePluginConfig = async (): Promise<VitePluginConfigShape> => {
  const { plugins } = await loadForgeConfig();
  const vite = (plugins ?? []).find((p) => isRecord(p) && p.name === '@electron-forge/plugin-vite');
  assert.ok(isRecord(vite) && isRecord(vite.config), "plugins holds { name: '@electron-forge/plugin-vite', config }");
  return vite.config as VitePluginConfigShape;
};

// Every path the Vite plugin configuration names: each build entry (a string, an array or a record of strings),
// each build config and each renderer config.
const namedPaths = (vite: VitePluginConfigShape): string[] => {
  assert.ok(Array.isArray(vite.build) && vite.build.length > 0, 'the Vite plugin configuration has a non-empty build list');
  assert.ok(Array.isArray(vite.renderer), 'the Vite plugin configuration has a renderer list');
  const paths: string[] = [];
  for (const item of vite.build as unknown[]) {
    assert.ok(isRecord(item), 'each build item is an object');
    const { entry } = item;
    const entries = typeof entry === 'string' ? [entry] : Array.isArray(entry) ? entry : isRecord(entry) ? Object.values(entry) : [];
    assert.ok(entries.length > 0, `build item with config ${String(item.config)} names an entry`);
    paths.push(...entries.map(String), String(item.config));
  }
  for (const item of vite.renderer as unknown[]) {
    assert.ok(isRecord(item), 'each renderer item is an object');
    paths.push(String(item.config));
  }
  return paths;
};

// A named path is missing unless it resolves inside apps/desktop and exists there.
const missingPaths = (paths: string[]): string[] =>
  paths.filter((p) => {
    const resolved = path.resolve(DESKTOP_DIR, p);
    return !resolved.startsWith(DESKTOP_DIR + path.sep) || !fs.existsSync(resolved);
  });

test('REQ-BLD-192: the ignore rule leaves out .DS_Store and ._* at the top, inside .vite/ and several levels down', async () => {
  const ignore = await loadIgnore();
  const leftOut = [
    '/.DS_Store',
    '/._main.mjs',
    '/._.DS_Store',
    '/.vite/.DS_Store',
    '/.vite/._build',
    '/.vite/build/.DS_Store',
    '/.vite/build/._main.mjs',
    '/.vite/renderer/assets/fonts/deep/.DS_Store',
    '/.vite/renderer/assets/fonts/deep/._index-abc123.js',
  ];
  for (const file of leftOut) assert.equal(ignore(file), true, `left out: ${file}`);
});

test('REQ-BLD-192: the ignore rule leaves out .DS_Store and ._* paths written with backslash separators', async () => {
  const ignore = await loadIgnore();
  const leftOut = [
    '\\.DS_Store',
    '\\._main.mjs',
    '\\.vite\\.DS_Store',
    '\\.vite\\build\\._main.mjs',
    '\\.vite\\renderer\\assets\\fonts\\deep\\.DS_Store',
    '\\.vite\\renderer\\assets\\fonts\\deep\\._index-abc123.js',
  ];
  for (const file of leftOut) assert.equal(ignore(file), true, `left out: ${file}`);
});

test("REQ-BLD-192: the ignore rule keeps the app root and Vite's .vite/ output", async () => {
  const ignore = await loadIgnore();
  const kept = [
    '',
    '/.vite',
    '/.vite/build',
    '/.vite/build/main.mjs',
    '/.vite/renderer',
    '/.vite/renderer/index.html',
    '/.vite/renderer/assets/index-abc123.js',
  ];
  for (const file of kept) assert.equal(ignore(file), false, `kept: ${JSON.stringify(file)}`);
});

test('REQ-BLD-192: the ignore rule keeps .vite/ files whose name only contains .DS_Store or ._ past its start', async () => {
  const ignore = await loadIgnore();
  const kept = ['/.vite/build/chunk._a1.js', '/.vite/renderer/assets/notes.DS_Store', '/.vite/renderer/assets/.DS_Store.js', '/.vite/renderer/x._y/index.js'];
  for (const file of kept) assert.equal(ignore(file), false, `kept: ${file}`);
});

test('REQ-BLD-023: the ignore rule leaves out everything outside .vite/, the TypeScript sources included', async () => {
  const ignore = await loadIgnore();
  const leftOut = [
    '/src',
    '/src/main/index.ts',
    '/src/renderer/main.ts',
    '/test/forge-config.test.ts',
    '/forge.config.ts',
    '/vite.main.config.mts',
    '/node_modules',
    '/node_modules/electron/index.js',
    '/out',
    '/.vitex',
    '/.vite-cache/x.js',
  ];
  for (const file of leftOut) assert.equal(ignore(file), true, `left out: ${file}`);
});

test('REQ-BLD-193: every Vite build entry and every build and renderer configuration the packager names exists in apps/desktop', async () => {
  const vite = await loadVitePluginConfig();
  assert.deepEqual(
    missingPaths(['src/main/index.ts', 'src/no-such-entry.ts', 'vite.main.config.mts', 'vite.no-such.config.mts', '../desktop-outside.ts']),
    ['src/no-such-entry.ts', 'vite.no-such.config.mts', '../desktop-outside.ts'],
    'the path check names each path that is missing from apps/desktop',
  );
  const missing = missingPaths(namedPaths(vite));
  assert.deepEqual(missing, [], `the packager configuration names paths missing from apps/desktop: ${missing.join(', ')}`);
});

test('REQ-BLD-075: the packager name and executable name are PRODUCT_NAME and its app bundle ID is APP_ID from @viewsesh/core/paths', async () => {
  const { packagerConfig } = await loadForgeConfig();
  assert.ok(packagerConfig, 'the configuration has a packagerConfig');
  assert.deepEqual([PRODUCT_NAME, APP_ID], ['viewsesh', 'tech.nobul.viewsesh'], 'Design, "Naming conventions" product name and app ID');
  assert.equal(packagerConfig.name, PRODUCT_NAME);
  assert.equal(packagerConfig.executableName, PRODUCT_NAME);
  assert.equal(packagerConfig.appBundleId, APP_ID);
});
