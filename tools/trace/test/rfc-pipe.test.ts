import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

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
  // Keep more data pending than the pipe can buffer while its consumer reads the first chunk.
  const body = 'A long RFC.\n'.repeat(512 * 1024);
  fs.writeFileSync(path.join(cwd, 'rfcs', '0042-long.md'), header + body);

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
});
