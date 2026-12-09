// Reads `.github/tool-pins.json` and finds the pinned tools it names
// (RFC-0008, "Toolchain pins", REQ-BLD-091). Stub for the red tests: each
// function returns a neutral value until the code commit.

import path from 'node:path';

export interface ToolPlatform {
  url: string;
  sha256: string;
  path: string;
}
export interface ToolPin {
  version: string;
  record: string;
  platforms: Record<string, ToolPlatform>;
}
export interface NodeArchive {
  file: string;
  sha256: string;
}
export interface NodeRelease {
  archives: Record<string, NodeArchive>;
  record: string;
  sqlite: string;
}
export interface Pins {
  actions: Record<string, { record: string; version: string }>;
  node: { floor: string; releases: Record<string, NodeRelease> };
  tools: Record<string, ToolPin>;
}

/** The repository root: three levels above tools/ci/src. */
export const REPO_ROOT: string = path.resolve(import.meta.dirname, '..', '..', '..');

/** `.github/tool-pins.json` under REPO_ROOT. */
export const PINS_FILE: string = path.join(REPO_ROOT, '.github', 'tool-pins.json');

/** Parses a pins file; throws an Error naming the file when it is unreadable, not JSON, or lacks node, tools or actions objects. */
export function readPins(_file: string): Pins {
  return { actions: {}, node: { floor: '', releases: {} }, tools: {} };
}

/** `${process.platform}-${process.arch}`. */
export function hostPlatform(): string {
  return '';
}

/** env.VIEWSESH_TOOLS_DIR when set and non-empty, else `<REPO_ROOT>/.tools`. */
export function toolsDir(_env: NodeJS.ProcessEnv = process.env): string {
  return '';
}

/** `<dir>/<name>-<pin.version>/<last segment of pin.platforms[platform].path>`; undefined when the platform is not pinned. */
export function installedPath(_dir: string, _name: string, _pin: ToolPin, _platform: string): string | undefined {
  return undefined;
}

/** First file named `name` (and on win32 `name.exe`) in env.PATH's directories (env.Path on win32 when PATH is unset); undefined when none. */
export function findOnPath(_name: string, _env: NodeJS.ProcessEnv = process.env): string | undefined {
  return undefined;
}

/** The pinned copy in toolsDir(env) when that file exists, else findOnPath(name, env), else undefined. Reads pins from `pinsFile` (default PINS_FILE). */
export function findTool(_name: string, _env: NodeJS.ProcessEnv = process.env, _pinsFile: string = PINS_FILE): string | undefined {
  return undefined;
}
