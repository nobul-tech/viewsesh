// Throwaway spike 4647-6-vitest (mission 7141-65; never merged).
// Records the runtime of Vitest's main process (this file is evaluated
// there), then sets the safe settings of the Vitest record: no API, no UI,
// no browser mode.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vitest/config';

const out = process.env.SPIKE_OUT;
if (out) {
  mkdirSync(out, { recursive: true });
  const record = {
    kind: 'main',
    execPath: process.execPath,
    pid: process.pid,
    ppid: process.ppid,
    processType: (process as unknown as { type?: string }).type ?? null,
    runAsNode: process.env.ELECTRON_RUN_AS_NODE ?? null,
    versions: {
      electron: process.versions.electron ?? null,
      node: process.versions.node,
      chrome: process.versions.chrome ?? null,
      sqlite: process.versions.sqlite ?? null,
    },
    execArgv: process.execArgv,
    platform: `${process.platform}-${process.arch}`,
  };
  writeFileSync(path.join(out, `main-${process.pid}.json`), JSON.stringify(record));
}

export default defineConfig({
  test: {
    include: ['**/*.test.{ts,mjs}'],
    api: false,
    watch: false,
  },
});
