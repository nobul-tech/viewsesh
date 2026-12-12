// The only random source the fixture generators use (fixtures/synthetic/README.md
// rule 4): a SHA-256 counter stream over a seed string. It reads no clock,
// locale, environment or system random source, so the same seed gives the
// same bytes on every OS and Node version (RFC-0008 REQ-BLD-006).

import { createHash } from 'node:crypto';

export class Rng {
  readonly seed: string;
  #counter = 0;
  #pool: Buffer = Buffer.alloc(0);

  constructor(seed: string) {
    this.seed = seed;
  }

  /** The next n bytes: SHA-256 of `<seed length>:<seed>:<counter>`, block after block. */
  bytes(n: number): Buffer {
    if (!Number.isInteger(n) || n < 0) throw new RangeError(`bytes: ${n} is not a byte count`);
    const blocks: Buffer[] = [this.#pool];
    let have = this.#pool.length;
    while (have < n) {
      const block = createHash('sha256').update(`${this.seed.length}:${this.seed}:${this.#counter}`).digest();
      this.#counter += 1;
      blocks.push(block);
      have += block.length;
    }
    const all = Buffer.concat(blocks);
    this.#pool = Buffer.from(all.subarray(n));
    return Buffer.from(all.subarray(0, n));
  }

  /** An integer in [0, max), without modulo bias. */
  int(max: number): number {
    if (!Number.isInteger(max) || max <= 0 || max > 2 ** 32) throw new RangeError(`int: max ${max} is not in 1..2^32`);
    const limit = 2 ** 32 - (2 ** 32 % max);
    for (;;) {
      const v = this.bytes(4).readUInt32BE(0);
      if (v < limit) return v % max;
    }
  }

  /** An integer in [min, max], both included. */
  range(min: number, max: number): number {
    return min + this.int(max - min + 1);
  }

  pick<T>(items: readonly T[]): T {
    if (items.length === 0) throw new RangeError('pick: no items');
    return items[this.int(items.length)];
  }

  /** n lower-case hex characters. */
  hex(n: number): string {
    return this.bytes(Math.ceil(n / 2))
      .toString('hex')
      .slice(0, n);
  }

  /** An independent stream for a named part of a fixture: `<seed>/<label>`. */
  fork(label: string): Rng {
    return new Rng(`${this.seed}/${label}`);
  }
}
