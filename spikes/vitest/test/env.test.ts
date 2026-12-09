// Records the runtime of the worker that runs this file, and checks it is
// the runtime the driver expects (SPIKE_EXPECT: electron or node).
import { mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { isMainThread, threadId } from 'node:worker_threads';
import { describe, expect, it } from 'vitest';

describe('worker runtime', () => {
  it('SPIKE-VT-001 runs in the expected runtime', () => {
    const record = {
      kind: 'worker',
      pool: process.env.SPIKE_POOL ?? null,
      execPath: process.execPath,
      pid: process.pid,
      ppid: process.ppid,
      isMainThread,
      threadId,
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
      vitestPoolId: process.env.VITEST_POOL_ID ?? null,
    };
    const out = process.env.SPIKE_OUT;
    if (out) {
      mkdirSync(out, { recursive: true });
      writeFileSync(path.join(out, `worker-${process.pid}-${threadId}.json`), JSON.stringify(record));
    }
    const want = process.env.SPIKE_EXPECT;
    if (want === 'electron') {
      expect(record.versions.electron).toBe('45.6.2');
      expect(record.versions.node).toBe('24.23.0');
      expect(record.runAsNode).toBe('1');
      expect(record.processType).toBeNull();
      expect(realpathSync(process.execPath)).toBe(realpathSync(process.env.SPIKE_EXE ?? ''));
    } else if (want === 'node') {
      expect(record.versions.electron).toBeNull();
      expect(realpathSync(process.execPath)).toBe(realpathSync(process.env.SPIKE_EXE ?? ''));
    } else {
      throw new Error(`SPIKE_EXPECT is ${String(want)}, not electron or node`);
    }
  });
});
