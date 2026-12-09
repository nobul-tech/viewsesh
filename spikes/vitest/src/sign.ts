// A TypeScript module the tests import (type annotations stripped by Vite).
export type Sign = 'negative' | 'non-negative';

export function sign(n: number): Sign {
  if (n < 0) return 'negative';
  return 'non-negative';
}
