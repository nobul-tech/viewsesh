// Thin CLI entrypoint for the RFC-0042 issue-preflight hook
// (`REQ-HOK-600` to `REQ-HOK-609`).
//
// Run with Node 26: node tools/agent-hooks/src/issue-preflight.ts --via claude|cursor|agy

import fs from 'node:fs';

import { MAX_STDIN_BYTES, runIssuePreflightAdapter, staticFailOpenWire } from './issue-preflight/index.ts';

type CliVia = 'claude' | 'cursor' | 'agy';

const READ_CHUNK_BYTES = 65_536;

function parseViaArg(argv: readonly string[]): CliVia | null {
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--via') {
      const next = argv[i + 1];
      if (next === 'claude' || next === 'cursor' || next === 'agy') return next;
      return null;
    }
    if (arg.startsWith('--via=')) {
      const val = arg.slice('--via='.length);
      if (val === 'claude' || val === 'cursor' || val === 'agy') return val;
      return null;
    }
  }
  return 'claude';
}

function readStdinBoundedSync(limitBytes: number): Buffer {
  const chunks: Buffer[] = [];
  let total = 0;
  let retries = 0;
  const sleepView = new Int32Array(new SharedArrayBuffer(4));

  while (total < limitBytes) {
    const toRead = Math.min(READ_CHUNK_BYTES, limitBytes - total);
    const buf = Buffer.allocUnsafe(toRead);
    let n = 0;
    try {
      n = fs.readSync(0, buf, 0, toRead, null);
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code === 'EOF') break;
      if (code === 'EAGAIN' && retries < 200) {
        retries += 1;
        Atomics.wait(sleepView, 0, 0, 5);
        continue;
      }
      throw err;
    }
    if (n === 0) break;
    retries = 0;
    chunks.push(n === toRead ? buf : buf.subarray(0, n));
    total += n;
  }

  return Buffer.concat(chunks, total);
}

export function main(
  argv: string[],
  env: Readonly<Record<string, string | undefined>>,
  readStdinBuf: () => Buffer,
  write: (s: string) => void,
  writeErr: (s: string) => void,
): number {
  const via = parseViaArg(argv);
  if (via === null) {
    const wire = staticFailOpenWire('claude', 'invalid --via argument');
    write(wire.stdout);
    writeErr(wire.stderr);
    return wire.exitCode;
  }

  try {
    const buf = readStdinBuf();
    const res = runIssuePreflightAdapter(via, buf, env);
    write(res.stdout);
    writeErr(res.stderr);
    return res.exitCode;
  } catch {
    const wire = staticFailOpenWire(via, 'unexpected hook runtime error');
    write(wire.stdout);
    writeErr(wire.stderr);
    return wire.exitCode;
  }
}

if (import.meta.main) {
  process.exitCode = main(
    process.argv.slice(2),
    process.env,
    () => readStdinBoundedSync(MAX_STDIN_BYTES + 1),
    (s) => process.stdout.write(s),
    (s) => process.stderr.write(s),
  );
}
