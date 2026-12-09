import { describe, expect, it } from 'vitest';

describe('a failing test', () => {
  it('SPIKE-VT-900 fails on purpose, so the run must exit non-zero', () => {
    expect(1 + 1).toBe(3);
  });
});
