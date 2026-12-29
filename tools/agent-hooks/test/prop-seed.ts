// Deterministic replay-seed parser and PRNG helper for [property] test suites
// (RFC-0008 REQ-BLD-236, RFC-0005 REQ-HRN-071, D1062-006).

import assert from 'node:assert/strict';

const UNSIGNED_INT_SEED_RE = /^(?:0[xX][0-9a-fA-F]+|[0-9]+)$/;
const MAX_UINT32 = 0xffff_ffff;

/**
 * Resolves a deterministic 32-bit unsigned replay seed from an explicit parameter
 * or `VIEWSESH_PROP_SEED`. Fails closed with a `RangeError` naming the invalid
 * seed value when a non-undefined value is malformed or out of uint32 range
 * (`REQ-BLD-236`, `REQ-HRN-071`).
 */
export function resolvePropSeed(defaultSeed: number, raw?: string, env: Readonly<Record<string, string | undefined>> = process.env): number {
  if (!Number.isInteger(defaultSeed) || defaultSeed < 0 || defaultSeed > MAX_UINT32) {
    throw new RangeError(`Invalid defaultSeed=${String(defaultSeed)}: expected integer in 0..${MAX_UINT32}.`);
  }
  const candidate = raw !== undefined ? raw : env.VIEWSESH_PROP_SEED;
  if (candidate === undefined) {
    return defaultSeed >>> 0;
  }
  if (!UNSIGNED_INT_SEED_RE.test(candidate)) {
    throw new RangeError(
      `Invalid VIEWSESH_PROP_SEED=${JSON.stringify(candidate)} (REQ-HRN-071): expected unsigned 32-bit decimal or 0x-hex integer. ` +
        'Owner: test caller. Fix: unset VIEWSESH_PROP_SEED or pass an integer in 0..4294967295. Retest: npm test.',
    );
  }
  const parsed = candidate.startsWith('0x') || candidate.startsWith('0X') ? Number.parseInt(candidate.slice(2), 16) : Number(candidate);
  if (!Number.isSafeInteger(parsed) || parsed < 0 || parsed > MAX_UINT32) {
    throw new RangeError(
      `Invalid VIEWSESH_PROP_SEED=${JSON.stringify(candidate)} (REQ-HRN-071): seed exceeds unsigned 32-bit range 0..${MAX_UINT32}. ` +
        'Owner: test caller. Fix: pass an integer in 0..4294967295. Retest: npm test.',
    );
  }
  return parsed >>> 0;
}

/** Deterministic linear congruential generator returning floats in [0, 1). */
export function createPrng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1_664_525, state) + 1_013_904_223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

/** Formats a failure-message suffix printing the replay seed (`REQ-BLD-236`). */
export function seedHint(seed: number): string {
  return `[seed=${seed} (reproduce with VIEWSESH_PROP_SEED=${seed})]`;
}

/**
 * Verifies the `REQ-BLD-236` (`TST-8`) and `REQ-HRN-071` replay-seed contract:
 * deterministic default, valid overrides via both parameter and `VIEWSESH_PROP_SEED`,
 * and fail-closed `RangeError` diagnostics naming rejected invalid seeds.
 */
export function assertPropSeedContract(defaultSeed: number): void {
  assert.equal(resolvePropSeed(defaultSeed, undefined, {}), defaultSeed >>> 0, 'unset seed must use deterministic default');
  assert.equal(resolvePropSeed(defaultSeed, '12345', {}), 12_345, 'parameter decimal seed override must work');
  assert.equal(resolvePropSeed(defaultSeed, '0x2a', {}), 42, 'parameter hex seed override must work');
  assert.equal(resolvePropSeed(defaultSeed, '0', {}), 0, 'seed 0 must be accepted');
  assert.equal(resolvePropSeed(defaultSeed, '4294967295', {}), MAX_UINT32, 'max uint32 seed must be accepted');
  assert.equal(resolvePropSeed(defaultSeed, undefined, { VIEWSESH_PROP_SEED: '777' }), 777, 'VIEWSESH_PROP_SEED env override must work');

  for (const bad of ['not-a-seed', '-1', '3.14', '', '  ', '4294967296', '0x100000000', 'NaN']) {
    assert.throws(
      () => resolvePropSeed(defaultSeed, bad, {}),
      (err: unknown) => err instanceof RangeError && err.message.includes('VIEWSESH_PROP_SEED') && err.message.includes(JSON.stringify(bad)),
      `invalid parameter seed ${JSON.stringify(bad)} must fail closed with RangeError naming the rejected seed`,
    );
    assert.throws(
      () => resolvePropSeed(defaultSeed, undefined, { VIEWSESH_PROP_SEED: bad }),
      (err: unknown) => err instanceof RangeError && err.message.includes('VIEWSESH_PROP_SEED') && err.message.includes(JSON.stringify(bad)),
      `invalid env VIEWSESH_PROP_SEED=${JSON.stringify(bad)} must fail closed with RangeError naming the rejected seed`,
    );
  }
}
