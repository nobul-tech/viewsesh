#!/usr/bin/env node
// Executable entry point for the `viewsesh` CLI (RFC-0001 REQ-CLI-006, REQ-SEC-032; RFC-0013 REQ-SEC-530).

import { runCli } from './index.ts';

if (process.platform !== 'win32') process.umask(0o077);

for (const name of ['fetch', 'WebSocket', 'EventSource'] as const) {
  Object.defineProperty(globalThis, name, {
    configurable: true,
    writable: false,
    value: () => {
      throw new Error(`REQ-SEC-032: network API "${name}" is disabled in viewsesh CLI`);
    },
  });
}

runCli(process.argv.slice(2)).then(
  (code) => {
    process.exitCode = code;
  },
  () => {
    process.exitCode = 1;
  },
);
