import { describe, expect, it } from 'vitest';
import { type Sign, sign } from '../src/sign.ts';

describe('TypeScript import', () => {
  it('SPIKE-VT-002 imports a .ts module', () => {
    const zero: Sign = sign(0);
    expect(zero).toBe('non-negative');
    expect(sign(-1)).toBe('negative');
  });
});
