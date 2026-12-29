// Shared zero-dependency deterministic replay-seed helper for [property] tests
// (RFC-0008 REQ-BLD-236, RFC-0005 REQ-HRN-071, D1062-006).

import assert from 'node:assert/strict';

export const INVALID_PROP_SEEDS = ['', '   ', '-1', '01', '12.5', 'abc', 'NaN', '4294967296', '99999999999999999999'] as const;

const SAFE_ASCII_SEED_TOKEN_RE = /^[A-Za-z0-9 .+\-_]{0,32}$/;

function formatInvalidSeedForError(rawSeed: string): string {
  return SAFE_ASCII_SEED_TOKEN_RE.test(rawSeed) ? `"${rawSeed}"` : '<redacted>';
}

export function parsePropSeed(rawSeed: string | undefined, defaultSeed: number): number {
  if (!Number.isSafeInteger(defaultSeed) || defaultSeed < 0 || defaultSeed > 0xffff_ffff) {
    throw new Error(`Invalid defaultSeed "${String(defaultSeed)}": expected a non-negative 32-bit integer (0..4294967295).`);
  }
  if (rawSeed === undefined) return defaultSeed;
  if (!/^(?:0|[1-9]\d*)$/.test(rawSeed)) {
    throw new Error(
      `Invalid VIEWSESH_PROP_SEED ${formatInvalidSeedForError(rawSeed)}: expected a non-negative 32-bit integer (0..4294967295). Set VIEWSESH_PROP_SEED=<uint32> or unset it to use default ${defaultSeed}.`,
    );
  }
  const parsed = Number(rawSeed);
  if (!Number.isSafeInteger(parsed) || parsed > 0xffff_ffff) {
    throw new Error(
      `Invalid VIEWSESH_PROP_SEED ${formatInvalidSeedForError(rawSeed)}: exceeds 32-bit unsigned integer range (0..4294967295). Set VIEWSESH_PROP_SEED=<uint32> or unset it to use default ${defaultSeed}.`,
    );
  }
  return parsed;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function createSeededProp(
  defaultSeed: number,
  ...seedArg: [] | [string | undefined]
): {
  seed: number;
  seedTag: string;
  rng: () => number;
  nextInt: (min: number, maxInclusive: number) => number;
  pick: <T>(items: readonly T[]) => T;
  shuffle: <T>(items: readonly T[]) => T[];
} {
  const rawSeed = seedArg.length === 0 ? process.env.VIEWSESH_PROP_SEED : seedArg[0];
  const seed = parsePropSeed(rawSeed, defaultSeed);
  const rng = mulberry32(seed);
  const nextInt = (min: number, maxInclusive: number): number => min + Math.floor(rng() * (maxInclusive - min + 1));
  const pick = <T>(items: readonly T[]): T => items[Math.floor(rng() * items.length)];
  const shuffle = <T>(items: readonly T[]): T[] => {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  return { seed, seedTag: `[VIEWSESH_PROP_SEED=${seed}]`, rng, nextInt, pick, shuffle };
}

function isPromiseLike(value: unknown): value is PromiseLike<unknown> {
  return value !== null && (typeof value === 'object' || typeof value === 'function') && typeof (value as { then?: unknown }).then === 'function';
}

/** Runs `fn` and ensures any sync throw or rejected Promise includes `[VIEWSESH_PROP_SEED=<seed>]` for replay (REQ-BLD-236). */
export function runWithSeededReplay<T>(seed: number, fn: () => T): T {
  const tag = `[VIEWSESH_PROP_SEED=${seed}]`;
  const prefixError = (err: unknown): unknown => {
    if (err instanceof Error && !err.message.includes(tag)) {
      err.message = `${tag} ${err.message}`;
    }
    return err;
  };
  try {
    const result = fn();
    if (isPromiseLike(result)) {
      return Promise.resolve(result).catch((err: unknown) => {
        throw prefixError(err);
      }) as T;
    }
    return result;
  } catch (err) {
    throw prefixError(err);
  }
}

/** Verifies fail-closed invalid-seed rejection per REQ-BLD-236 and REQ-HRN-071. */
export function assertInvalidPropSeedsFailClosed(defaultSeed: number): void {
  for (const badSeed of INVALID_PROP_SEEDS) {
    assert.throws(
      () => parsePropSeed(badSeed, defaultSeed),
      (err: unknown) => {
        assert.ok(err instanceof Error, `invalid seed "${badSeed}" must throw Error`);
        assert.ok(err.message.includes(badSeed), `error must name invalid seed "${badSeed}"; got "${err.message}"`);
        assert.match(err.message, /VIEWSESH_PROP_SEED/, `error must state VIEWSESH_PROP_SEED remediation; got "${err.message}"`);
        return true;
      },
      `parsePropSeed must reject invalid seed "${badSeed}"`,
    );
  }
  assert.equal(parsePropSeed(undefined, defaultSeed), defaultSeed);
  assert.equal(parsePropSeed('0', defaultSeed), 0);
  assert.equal(parsePropSeed('4294967295', defaultSeed), 4294967295);
}
