// Unit tests for shared deterministic replay-seed helper (RFC-0008 REQ-BLD-236, RFC-0005 REQ-HRN-071, D1062-006).

import assert from 'node:assert/strict';
import test from 'node:test';
import { assertInvalidPropSeedsFailClosed, createSeededProp, INVALID_PROP_SEEDS, mulberry32, parsePropSeed, runWithSeededReplay } from './prop-seed.ts';

function findDisallowedCodePointInline(text: string): string | undefined {
  for (let i = 0; i < text.length; ) {
    const cp = text.codePointAt(i);
    if (cp === undefined) break;
    const disallowed =
      (cp >= 0x0000 && cp <= 0x001f) ||
      (cp >= 0x007f && cp <= 0x009f) ||
      cp === 0x061c ||
      (cp >= 0x200b && cp <= 0x200f) ||
      (cp >= 0x2028 && cp <= 0x202e) ||
      (cp >= 0x2060 && cp <= 0x2069) ||
      cp === 0xfeff;
    if (disallowed) return `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`;
    i += cp > 0xffff ? 2 : 1;
  }
  return undefined;
}

test('REQ-BLD-236: parsePropSeed accepts valid uint32 seeds, rejects invalid defaultSeed and INVALID_PROP_SEEDS, and sanitizes hostile VIEWSESH_PROP_SEED errors without REQ-HRN-108 code points', () => {
  // 1. Valid uint32 seeds and undefined default fallback
  assert.equal(parsePropSeed(undefined, 0x0040_0051), 0x0040_0051);
  assert.equal(parsePropSeed('0', 42), 0);
  assert.equal(parsePropSeed('4294967295', 42), 4294967295);
  assert.equal(parsePropSeed('12345', 42), 12345);

  // 2. Invalid defaultSeed values fail closed naming defaultSeed and uint32 bounds
  for (const badDefault of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, 4294967296]) {
    assert.throws(
      () => parsePropSeed(undefined, badDefault),
      (err: unknown) => {
        assert.ok(err instanceof Error, `invalid defaultSeed ${String(badDefault)} must throw Error`);
        assert.match(err.message, /defaultSeed/);
        assert.match(err.message, /0\.\.4294967295|32-bit/i);
        assert.equal(findDisallowedCodePointInline(err.message), undefined);
        return true;
      },
    );
  }

  // 3. Test-owned boundary seed list and INVALID_PROP_SEEDS fail closed with VIEWSESH_PROP_SEED remediation
  const expectedInvalidSeeds = ['', '   ', '-1', '01', '12.5', 'abc', 'NaN', '4294967296', '99999999999999999999'] as const;
  for (const expectedSeed of expectedInvalidSeeds) {
    assert.ok(
      (INVALID_PROP_SEEDS as readonly string[]).includes(expectedSeed),
      `INVALID_PROP_SEEDS must include required boundary seed ${JSON.stringify(expectedSeed)}`,
    );
  }
  assertInvalidPropSeedsFailClosed(12345);
  for (const badSeed of expectedInvalidSeeds) {
    assert.throws(
      () => parsePropSeed(badSeed, 12345),
      (err: unknown) => {
        assert.ok(err instanceof Error);
        assert.match(err.message, /VIEWSESH_PROP_SEED/);
        assert.match(err.message, /0\.\.4294967295|uint32|unset/i);
        assert.equal(findDisallowedCodePointInline(err.message), undefined);
        return true;
      },
    );
  }

  // 4. Hostile VIEWSESH_PROP_SEED inputs containing REQ-HRN-108 disallowed code points fail closed without echoing raw disallowed bytes
  const hostileSeeds = ['bad\u202eseed', '12\u200b34', '12\x0034', '12\x1b[31m34', '12\r\n34', '\u009bseed\ufeff'];
  for (const hostile of hostileSeeds) {
    assert.throws(
      () => parsePropSeed(hostile, 12345),
      (err: unknown) => {
        assert.ok(err instanceof Error, `hostile VIEWSESH_PROP_SEED ${JSON.stringify(hostile)} must throw Error`);
        assert.match(err.message, /VIEWSESH_PROP_SEED/, `error must name VIEWSESH_PROP_SEED; got ${JSON.stringify(err.message)}`);
        assert.match(err.message, /0\.\.4294967295|uint32|unset/i, `error must state remediation; got ${JSON.stringify(err.message)}`);
        assert.equal(
          findDisallowedCodePointInline(err.message),
          undefined,
          `parsePropSeed error leaked REQ-HRN-108 disallowed code point for ${JSON.stringify(hostile)}: ${JSON.stringify(err.message)}`,
        );
        assert.equal(err.message.includes(hostile), false, `parsePropSeed error echoed raw hostile seed ${JSON.stringify(hostile)}`);
        return true;
      },
    );
  }
});

test('REQ-BLD-236: createSeededProp and mulberry32 replay deterministically and runWithSeededReplay prefixes both synchronous throws and async rejections without double-tagging', async (t) => {
  const prevEnvSeed = process.env.VIEWSESH_PROP_SEED;
  t.after(() => {
    if (prevEnvSeed === undefined) delete process.env.VIEWSESH_PROP_SEED;
    else process.env.VIEWSESH_PROP_SEED = prevEnvSeed;
  });

  // 1. Replay determinism for identical seeds and divergence across distinct seeds
  const a = createSeededProp(99, '12345');
  const b = createSeededProp(99, '12345');
  const c = createSeededProp(99, '54321');
  const fallback = createSeededProp(99, undefined);

  assert.equal(a.seed, 12345);
  assert.equal(a.seedTag, '[VIEWSESH_PROP_SEED=12345]');
  assert.equal(b.seed, 12345);
  assert.equal(c.seed, 54321);
  assert.equal(fallback.seed, 99);
  assert.equal(fallback.seedTag, '[VIEWSESH_PROP_SEED=99]');

  const directRng = mulberry32(12345);
  const seqDirect = Array.from({ length: 20 }, () => directRng());
  const seqA = Array.from({ length: 20 }, () => a.rng());
  const seqB = Array.from({ length: 20 }, () => b.rng());
  const seqC = Array.from({ length: 20 }, () => c.rng());
  for (const v of seqA) {
    assert.ok(v >= 0 && v < 1, `rng output must stay in [0, 1); got ${v}`);
  }
  assert.ok(new Set(seqA).size > 1, 'PRNG sequence must vary rather than return a constant');
  assert.deepEqual(seqA, seqDirect, 'createSeededProp.rng must match mulberry32(seed)');
  assert.deepEqual(seqA, seqB, 'identical seeds must produce identical rng sequences');
  assert.notDeepEqual(seqA, seqC, 'distinct seeds must produce distinct rng sequences');

  // 1b. Default 1-arg createSeededProp(defaultSeed) reads process.env.VIEWSESH_PROP_SEED (unset, valid override, invalid/hostile fail-closed)
  delete process.env.VIEWSESH_PROP_SEED;
  const envUnset = createSeededProp(99);
  assert.equal(envUnset.seed, 99);
  assert.equal(envUnset.seedTag, '[VIEWSESH_PROP_SEED=99]');

  process.env.VIEWSESH_PROP_SEED = '12345';
  const envOverride = createSeededProp(99);
  assert.equal(envOverride.seed, 12345);
  assert.equal(envOverride.seedTag, '[VIEWSESH_PROP_SEED=12345]');
  assert.deepEqual(
    Array.from({ length: 20 }, () => envOverride.rng()),
    seqDirect,
    'default 1-arg createSeededProp with VIEWSESH_PROP_SEED override must match mulberry32(override)',
  );

  const explicitUndefinedUnderEnv = createSeededProp(99, undefined);
  assert.equal(explicitUndefinedUnderEnv.seed, 99, 'explicit undefined 2nd arg must preserve defaultSeed even when VIEWSESH_PROP_SEED is set');
  assert.equal(explicitUndefinedUnderEnv.seedTag, '[VIEWSESH_PROP_SEED=99]');
  assert.notDeepEqual(
    Array.from({ length: 20 }, () => explicitUndefinedUnderEnv.rng()),
    seqDirect,
    'explicit undefined 2nd arg must not collapse into VIEWSESH_PROP_SEED sequence',
  );

  for (const badEnvSeed of ['not-a-seed', '4294967296', 'bad\u202e\u200b\x1b-seed']) {
    process.env.VIEWSESH_PROP_SEED = badEnvSeed;
    assert.throws(
      () => createSeededProp(99),
      (err: unknown) => {
        assert.ok(err instanceof Error, `invalid env VIEWSESH_PROP_SEED ${JSON.stringify(badEnvSeed)} must throw Error`);
        assert.match(err.message, /VIEWSESH_PROP_SEED/);
        assert.match(err.message, /0\.\.4294967295|uint32|unset/i);
        assert.equal(
          findDisallowedCodePointInline(err.message),
          undefined,
          `createSeededProp env error leaked REQ-HRN-108 disallowed code point for ${JSON.stringify(badEnvSeed)}: ${JSON.stringify(err.message)}`,
        );
        if (findDisallowedCodePointInline(badEnvSeed) !== undefined) {
          assert.equal(err.message.includes(badEnvSeed), false, `createSeededProp env error echoed raw hostile seed ${JSON.stringify(badEnvSeed)}`);
        }
        return true;
      },
    );
  }
  delete process.env.VIEWSESH_PROP_SEED;

  const intsA = Array.from({ length: 30 }, () => a.nextInt(10, 20));
  const intsB = Array.from({ length: 30 }, () => b.nextInt(10, 20));
  const intsC = Array.from({ length: 30 }, () => c.nextInt(10, 20));
  for (const n of intsA) {
    assert.ok(Number.isInteger(n) && n >= 10 && n <= 20, `nextInt must stay in [10, 20]; got ${n}`);
  }
  assert.deepEqual(intsA, intsB);
  assert.notDeepEqual(intsA, intsC);

  const palette = ['alpha', 'beta', 'gamma', 'delta'] as const;
  const picksA = Array.from({ length: 20 }, () => a.pick(palette));
  const picksB = Array.from({ length: 20 }, () => b.pick(palette));
  assert.deepEqual(picksA, picksB);

  const original = [1, 2, 3, 4, 5, 6, 7, 8];
  const shufA = a.shuffle(original);
  const shufB = b.shuffle(original);
  const shufC = c.shuffle(original);
  assert.deepEqual(original, [1, 2, 3, 4, 5, 6, 7, 8], 'shuffle must not mutate its input array');
  assert.deepEqual(
    [...shufA].sort((x, y) => x - y),
    original,
    'shuffle must preserve all elements',
  );
  assert.deepEqual(shufA, shufB);
  assert.notDeepEqual(shufA, shufC);

  // 2. runWithSeededReplay handles synchronous returns, throws, and already-tagged throws
  assert.equal(
    runWithSeededReplay(12345, () => 'sync-ok'),
    'sync-ok',
  );
  assert.throws(
    () =>
      runWithSeededReplay(12345, () => {
        throw new Error('sync failure');
      }),
    (err: unknown) => {
      assert.ok(err instanceof Error);
      assert.ok(err.message.includes('[VIEWSESH_PROP_SEED=12345]'), `sync error must include seed tag; got ${JSON.stringify(err.message)}`);
      assert.ok(err.message.includes('sync failure'));
      return true;
    },
  );
  assert.throws(
    () =>
      runWithSeededReplay(12345, () => {
        throw new Error('[VIEWSESH_PROP_SEED=12345] already tagged sync');
      }),
    (err: unknown) => {
      assert.ok(err instanceof Error);
      assert.equal(err.message.split('[VIEWSESH_PROP_SEED=12345]').length - 1, 1, 'already-tagged sync error must not be double-prefixed');
      return true;
    },
  );

  // 3. runWithSeededReplay handles async resolved values, rejected Promises, and already-tagged rejections
  assert.equal(
    await runWithSeededReplay(12345, async () => {
      await Promise.resolve();
      return 'async-ok';
    }),
    'async-ok',
  );
  await assert.rejects(
    () =>
      runWithSeededReplay(12345, async () => {
        await Promise.resolve();
        throw new Error('async failure');
      }),
    (err: unknown) => {
      assert.ok(err instanceof Error);
      assert.ok(
        err.message.includes('[VIEWSESH_PROP_SEED=12345]'),
        `async rejection must include [VIEWSESH_PROP_SEED=12345]; got ${JSON.stringify(err.message)}`,
      );
      assert.ok(err.message.includes('async failure'));
      return true;
    },
  );
  await assert.rejects(
    () =>
      runWithSeededReplay(12345, async () => {
        await Promise.resolve();
        throw new Error('[VIEWSESH_PROP_SEED=12345] already tagged async');
      }),
    (err: unknown) => {
      assert.ok(err instanceof Error);
      assert.equal(err.message.split('[VIEWSESH_PROP_SEED=12345]').length - 1, 1, 'already-tagged async rejection must not be double-prefixed');
      return true;
    },
  );
});
