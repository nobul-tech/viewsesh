// Reads `.github/tool-pins.json` and finds the pinned tools it names
// (RFC-0008, "Toolchain pins", REQ-BLD-091).

import fs from 'node:fs';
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

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Parses a pins file; throws an Error naming the file when it is unreadable, not JSON, or lacks node, tools or actions objects. */
export function readPins(file: string): Pins {
  let text: string;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (e) {
    throw new Error(`cannot read the pins file ${file}: ${(e as Error).message}`);
  }
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (e) {
    throw new Error(`the pins file ${file} is not JSON: ${(e as Error).message}`);
  }
  if (!isObject(data)) throw new Error(`the pins file ${file} holds no JSON object`);
  for (const key of ['actions', 'node', 'tools']) {
    if (!isObject(data[key])) throw new Error(`the pins file ${file} has no "${key}" object`);
  }
  return data as unknown as Pins;
}

/** `${process.platform}-${process.arch}`. */
export function hostPlatform(): string {
  return `${process.platform}-${process.arch}`;
}

/** env.VIEWSESH_TOOLS_DIR when set and non-empty, else `<REPO_ROOT>/.tools`. */
export function toolsDir(env: NodeJS.ProcessEnv = process.env): string {
  const dir = env.VIEWSESH_TOOLS_DIR;
  return dir !== undefined && dir.length > 0 ? dir : path.join(REPO_ROOT, '.tools');
}

/** `<dir>/<name>-<pin.version>/<last segment of pin.platforms[platform].path>`; undefined when the platform is not pinned. */
export function installedPath(dir: string, name: string, pin: ToolPin, platform: string): string | undefined {
  const entry = Object.hasOwn(pin.platforms, platform) ? pin.platforms[platform] : undefined;
  if (entry === undefined) return undefined;
  return path.join(dir, `${name}-${pin.version}`, path.posix.basename(entry.path));
}

function isFile(file: string): boolean {
  try {
    return fs.statSync(file).isFile();
  } catch {
    return false;
  }
}

/** First file named `name` (and on win32 `name.exe`) in env.PATH's directories (env.Path on win32 when PATH is unset); undefined when none. */
export function findOnPath(name: string, env: NodeJS.ProcessEnv = process.env): string | undefined {
  const windows = process.platform === 'win32';
  const value = env.PATH ?? (windows ? env.Path : undefined) ?? '';
  const names = windows ? [name, `${name}.exe`] : [name];
  // An empty entry would mean the current directory; only listed directories are searched.
  for (const dir of value.split(path.delimiter).filter((d) => d.length > 0)) {
    for (const n of names) {
      const candidate = path.join(dir, n);
      if (isFile(candidate)) return candidate;
    }
  }
  return undefined;
}

/** The pinned copy in toolsDir(env) when that file exists, else findOnPath(name, env), else undefined. Reads pins from `pinsFile` (default PINS_FILE). */
export function findTool(name: string, env: NodeJS.ProcessEnv = process.env, pinsFile: string = PINS_FILE): string | undefined {
  const pins = readPins(pinsFile);
  const pin = Object.hasOwn(pins.tools, name) ? pins.tools[name] : undefined;
  if (pin !== undefined) {
    const pinned = installedPath(toolsDir(env), name, pin, hostPlatform());
    if (pinned !== undefined && isFile(pinned)) return pinned;
  }
  return findOnPath(name, env);
}
