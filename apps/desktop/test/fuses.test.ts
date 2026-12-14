// Unit tests for RFC-0008 REQ-BLD-089: the release packager configuration sets every fuse of the pinned Electron's fuse schema, strictly.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { type FuseConfig, FuseV1Options, FuseVersion, flipFuses } from '@electron/fuses';
import { FusesPlugin } from '@electron-forge/plugin-fuses';

interface ForgeConfigShape {
  plugins?: unknown[];
}

const CONFIG_URL = new URL('../forge.config.ts', import.meta.url).href;

const loadForgeConfig = async (): Promise<ForgeConfigShape> => {
  const mod = (await import(CONFIG_URL).catch((e: unknown): never => assert.fail(`Not implemented: apps/desktop/forge.config.ts (${String(e)})`))) as {
    default?: ForgeConfigShape;
  };
  assert.ok(mod.default, 'apps/desktop/forge.config.ts has no default export');
  return mod.default;
};

const loadFusesConfig = async (): Promise<FuseConfig> => {
  const config = await loadForgeConfig();
  const fuses = (config.plugins ?? []).filter((p): p is FusesPlugin => p instanceof FusesPlugin);
  assert.equal(fuses.length, 1, 'the packager configuration holds one FusesPlugin instance');
  return fuses[0].fusesConfig;
};

// RFC-0008 Design, "Builds": the value of every fuse of Electron 45's version 1 schema (true = on).
const DESIGN_FUSES: Readonly<Record<string, boolean>> = {
  RunAsNode: false,
  EnableCookieEncryption: false,
  EnableNodeOptionsEnvironmentVariable: false,
  EnableNodeCliInspectArguments: false,
  EnableEmbeddedAsarIntegrityValidation: true,
  OnlyLoadAppFromAsar: true,
  LoadBrowserProcessSpecificV8Snapshot: false,
  GrantFileProtocolExtraPrivileges: false,
  WasmTrapHandlers: true,
};

const schemaFuseNames = (): string[] => Object.keys(FuseV1Options).filter((key) => Number.isNaN(Number(key)));

// The fuse wire layout @electron/fuses 2.1.3 reads (dist/index.js, dist/constants.js): the sentinel string,
// then one byte of wire version, one byte of wire length, then one byte per fuse ('0' off, '1' on).
const SENTINEL = Buffer.from('dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX', 'latin1');
const WIRE_VERSION_1 = 1;

const writeGeneratedBinary = (dir: string, wire: string): string => {
  const file = path.join(dir, 'electron');
  const padding = Buffer.alloc(64, 0xaa);
  fs.writeFileSync(file, Buffer.concat([padding, SENTINEL, Buffer.from([WIRE_VERSION_1, wire.length]), Buffer.from(wire, 'latin1'), padding]));
  return file;
};

const readWire = (file: string, length: number): string => {
  const bytes = fs.readFileSync(file);
  const at = bytes.indexOf(SENTINEL);
  assert.notEqual(at, -1, 'generated binary lost its sentinel');
  const start = at + SENTINEL.length + 2;
  return bytes.subarray(start, start + length).toString('latin1');
};

const withTempDir = async (body: (dir: string) => Promise<void>): Promise<void> => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-fuses-'));
  try {
    await body(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
};

test('REQ-BLD-089: the release fuse configuration uses fuse version 1 with strictlyRequireAllFuses true', async () => {
  const fuses = await loadFusesConfig();
  assert.equal(fuses.version, FuseVersion.V1);
  assert.equal(fuses.strictlyRequireAllFuses, true);
});

test('REQ-BLD-089: every fuse of the pinned @electron/fuses FuseV1Options schema is set to its Design "Builds" value', async () => {
  const fuses = await loadFusesConfig();
  assert.deepEqual(schemaFuseNames().sort(), Object.keys(DESIGN_FUSES).sort(), 'the pinned fuse schema names exactly the fuses Design, "Builds" sets');
  const byIndex = fuses as unknown as Record<number, unknown>;
  for (const name of schemaFuseNames()) {
    const index = FuseV1Options[name as keyof typeof FuseV1Options];
    assert.equal(byIndex[index], DESIGN_FUSES[name], `fuse ${name} (wire index ${index})`);
  }
});

test('REQ-BLD-089: flipping the configured fuses on a generated nine-fuse binary writes the Design "Builds" values', async () => {
  const fuses = await loadFusesConfig();
  await withTempDir(async (dir) => {
    const binary = writeGeneratedBinary(dir, '111100110');
    assert.equal(await flipFuses(binary, fuses), 1);
    assert.equal(readWire(binary, 9), '000011001');
  });
});

test('REQ-BLD-089: flipping the configured fuses on a generated binary whose fuse wire holds one more fuse than the schema fails', async () => {
  const fuses = await loadFusesConfig();
  await withTempDir(async (dir) => {
    const binary = writeGeneratedBinary(dir, '1111001101');
    await assert.rejects(flipFuses(binary, fuses), /strictlyRequireAllFuses: .*has 10 fuses/);
  });
});
