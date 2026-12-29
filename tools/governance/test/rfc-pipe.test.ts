import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';

test('REQ-RDR-005 environment: the RFC reader exits quietly when the downstream reader closes stdout early', async (t) => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-reader-pipe-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true, maxRetries: 5 }));
  fs.mkdirSync(path.join(cwd, 'rfcs'));
  const header = [
    '# RFC-0042: Long output',
    '',
    '- Status: Proposed',
    '- Created: 2026-12-19',
    '- Authors: mission example',
    '- Supersedes:',
    '- Superseded by:',
    '',
    'Versions:',
    '',
    '- v1.0 (2026-12-19, mission example) first draft.',
    '',
    '## Summary',
    '',
    '',
  ].join('\n');
  // Keep more data pending than the pipe can buffer (3 MiB) while staying within the 4 MiB reader file cap (REQ-GOV-064).
  const body = 'A long RFC.\n'.repeat(256 * 1024);
  const file = path.join(cwd, 'rfcs', '0042-long.md');
  fs.writeFileSync(file, header + body);

  const cli = path.resolve(import.meta.dirname, '../src/rfc-reader.ts');
  const reader = spawn(process.execPath, [cli, '42'], { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
  let stderr = '';
  reader.stderr.setEncoding('utf8').on('data', (text: string) => {
    stderr += text;
  });
  let received = 0;
  reader.stdout.once('data', (chunk: Buffer) => {
    received = chunk.length;
    reader.stdout.destroy();
  });
  const [code, signal] = await once(reader, 'close');
  assert.ok(received > 0 && received < body.length, 'the consumer closed after reading part of the RFC');
  assert.equal(signal, null);
  assert.equal(code, 0, stderr);
  assert.equal(stderr, '');

  // Only a broken pipe should end quietly. A read-only output descriptor is a write failure.
  const readOnly = fs.openSync(file, 'r');
  try {
    const result = spawnSync(process.execPath, [cli, '42'], { cwd, stdio: ['ignore', readOnly, 'pipe'], encoding: 'utf8' });
    assert.ifError(result.error);
    assert.equal(result.signal, null);
    assert.ok(result.status !== null && result.status > 0);
    assert.match(result.stderr, /cannot write RFC output/i);
    assert.match(result.stderr, /check the destination/i);
    assert.equal(fs.readFileSync(file, 'utf8'), header + body);
  } finally {
    fs.closeSync(readOnly);
  }
});

function writeStdoutErrorPreload(dir: string, code: string): string {
  const preload = path.join(dir, `emit-${code.toLowerCase()}.mjs`);
  fs.writeFileSync(
    preload,
    [
      'let emitted = false;',
      'process.stdout.write = () => {',
      '  if (!emitted) {',
      '    emitted = true;',
      `    const err = Object.assign(new Error(${JSON.stringify(`write ${code}`)}), { code: ${JSON.stringify(code)}, syscall: 'write' });`,
      '    process.nextTick(() => {',
      "      process.stdout.emit('error', err);",
      '    });',
      '  }',
      '  return false;',
      '};',
      '',
    ].join('\n'),
  );
  return preload;
}

test('REQ-RDR-005 environment: the RFC reader exits quietly when early stdout close raises ENOTCONN', (t) => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-reader-enotconn-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true, maxRetries: 5 }));
  fs.mkdirSync(path.join(cwd, 'rfcs'));
  const rfc = [
    '# RFC-0042: Pipe close error handling',
    '',
    '- Status: Proposed',
    '- Created: 2026-12-21',
    '- Authors: mission example',
    '- Supersedes:',
    '- Superseded by:',
    '',
    'Versions:',
    '',
    '- v1.0 (2026-12-21, mission example) first draft.',
    '',
    '## Summary',
    '',
    'Short RFC body.',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(cwd, 'rfcs', '0042-pipe-close.md'), rfc);

  const cli = path.resolve(import.meta.dirname, '../src/rfc-reader.ts');
  const runWithStdoutError = (code: string) => {
    const preload = writeStdoutErrorPreload(cwd, code);
    return spawnSync(process.execPath, ['--import', pathToFileURL(preload).href, cli, '42'], {
      cwd,
      stdio: ['ignore', 'pipe', 'pipe'],
      encoding: 'utf8',
    });
  };

  // Negative control: genuine non-pipe write failures still exit nonzero with recovery guidance.
  const eio = runWithStdoutError('EIO');
  assert.ifError(eio.error);
  assert.equal(eio.signal, null);
  assert.ok(eio.status !== null && eio.status > 0, `expected nonzero exit for EIO, got ${String(eio.status)}`);
  assert.match(eio.stderr, /cannot write RFC output/i);
  assert.match(eio.stderr, /check the destination/i);

  // macOS can raise ENOTCONN when a downstream pipe reader closes early; exit zero silently.
  const enotconn = runWithStdoutError('ENOTCONN');
  assert.ifError(enotconn.error);
  assert.equal(enotconn.signal, null);
  assert.equal(enotconn.status, 0, enotconn.stderr);
  assert.equal(enotconn.stderr, '');
});
