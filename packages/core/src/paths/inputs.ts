// Isolated OS path-input reader for @viewsesh/core and @viewsesh/cli (RFC-0013 REQ-PTH-008, REQ-PTH-027, REQ-PTH-028).

import os from 'node:os';
import type { Platform } from './index.ts';

export interface PathEnvironmentInputs {
  readonly platform: Platform;
  readonly homedir: string;
  readonly env: Readonly<Record<string, string | undefined>>;
}

/**
 * Reads live process platform, home directory, and environment variables in the single RFC-0013 allow-listed `paths/inputs.ts` module (REQ-PTH-008, REQ-PTH-027, REQ-PTH-028).
 *
 * @pre Running on Node on macOS, Windows, or Linux.
 * @post Returns `{ platform, homedir, env }` from `process.platform`, `os.homedir()`, and `process.env` without calling Electron `app.getPath`.
 * @undefinedBehaviour Non-`win32` and non-`darwin` platforms map to `'linux'`.
 */
export function readPathInputs(): PathEnvironmentInputs {
  const platform: Platform = process.platform === 'win32' ? 'win32' : process.platform === 'darwin' ? 'darwin' : 'linux';
  return { platform, homedir: os.homedir(), env: { ...process.env } };
}
