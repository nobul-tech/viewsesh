// A JavaScript test file, with a CommonJS require through createRequire.
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);

describe('JavaScript test file', () => {
  it('SPIKE-VT-003 runs a .mjs test with createRequire', () => {
    const os = require('node:os');
    expect(typeof os.cpus().length).toBe('number');
    expect(import.meta.url.startsWith('file:')).toBe(true);
  });
});
