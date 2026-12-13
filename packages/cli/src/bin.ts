#!/usr/bin/env node
// Executable entry point for the `viewsesh` CLI (RFC-0001 REQ-CLI-006, REQ-SEC-032; RFC-0013 REQ-SEC-530).

if (process.platform !== 'win32') process.umask(0o077);

let reportBlockedNetwork: (name: string) => void = () => undefined;

for (const name of ['fetch', 'WebSocket', 'EventSource'] as const) {
  Object.defineProperty(globalThis, name, {
    configurable: true,
    writable: false,
    value: () => {
      reportBlockedNetwork(name);
      throw new Error(`REQ-SEC-032: network API "${name}" is disabled in viewsesh CLI`);
    },
  });
}

Promise.all([import('./output.ts'), import('./index.ts')])
  .then(([{ writeStderr }, { runCli }]) => {
    reportBlockedNetwork = (name: string) => writeStderr(`Blocked network API call: ${name} (REQ-SEC-032)\n`);
    return runCli(process.argv.slice(2));
  })
  .then(
    (code) => {
      process.exitCode = code;
    },
    () => {
      process.exitCode = 1;
    },
  );
