// Reserved values for synthetic fixtures (fixtures/synthetic/README.md rule 4).
// No value here, or made from these helpers, comes from a real session.

import { createHash } from 'node:crypto';

import type { Rng } from './rng.ts';

/** The synthetic marker (RFC-0005 "Corpus guard", G3). */
export const MARKER = 'viewsesh-synthetic-fixture';
/** Root of every path a fixture names; a Claude Code `cwd` under it is the G3 marker. */
export const FIXTURE_ROOT = '/synthetic/viewsesh-fixture';
export const USER = 'fixture-user';
export const EMAIL = 'fixture-user@example.com';
/**
 * Key that carries the marker in records whose format has no field for it
 * (every harness but Claude Code). Its value is always MARKER.
 */
export const MARKER_KEY = 'viewsesh_fixture';
/** The fixed epoch every fixture timestamp counts from: 2000-01-01T00:00:00.000Z. */
export const EPOCH_MS = Date.UTC(2000, 0, 1);
/** The RFC 4122 DNS namespace, the parent of the fixture namespace. */
const DNS_NAMESPACE = '6ba7b810-9dad-11d1-80b4-00c04fd430c8';

/** A name-based UUID, version 5 (SHA-1), as RFC 4122 section 4.3 defines it. */
export function uuidV5(name: string, namespace: string): string {
  const ns = Buffer.from(namespace.replace(/-/g, ''), 'hex');
  if (ns.length !== 16) throw new Error(`uuidV5: namespace ${namespace} is not a UUID`);
  // RFC 4122 section 4.3 defines version 5 with SHA-1, and fixture UUIDs
  // only name synthetic records; no secret or integrity check rests on it.
  // CodeQL js/weak-cryptographic-algorithm here is triaged as a false
  // positive (mission 305f-15-ci, RFI 305f-5).
  // codeql[js/weak-cryptographic-algorithm]
  const h = createHash('sha1').update(ns).update(name, 'utf8').digest().subarray(0, 16);
  h[6] = (h[6] & 0x0f) | 0x50;
  h[8] = (h[8] & 0x3f) | 0x80;
  const x = h.toString('hex');
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`;
}

/** The fixed namespace of every fixture UUID. */
export const NAMESPACE = uuidV5(MARKER, DNS_NAMESPACE);

/** A fixture UUID: version 5 of `<seed>/<label>` in the fixture namespace. */
export function fixtureUuid(seed: string, label: string): string {
  return uuidV5(`${seed}/${label}`, NAMESPACE);
}

/** ISO 8601 in UTC with milliseconds and `Z`, `ms` after the fixed epoch. */
export function isoAt(ms: number): string {
  return new Date(EPOCH_MS + ms).toISOString();
}

/** Milliseconds since the Unix epoch, `ms` after the fixed epoch. */
export function epochMs(ms: number): number {
  return EPOCH_MS + ms;
}

/** A path under the fixture root; parts are joined with `/`. */
export function fixturePath(...parts: string[]): string {
  return [FIXTURE_ROOT, ...parts].join('/');
}

/** The lorem-style vocabulary of every prompt and model output. */
export const LOREM: readonly string[] = [
  'lorem',
  'ipsum',
  'dolor',
  'sit',
  'amet',
  'consectetur',
  'adipiscing',
  'elit',
  'sed',
  'do',
  'eiusmod',
  'tempor',
  'incididunt',
  'ut',
  'labore',
  'et',
  'dolore',
  'magna',
  'aliqua',
  'enim',
  'ad',
  'minim',
  'veniam',
  'quis',
  'nostrud',
  'exercitation',
  'ullamco',
  'laboris',
  'nisi',
  'aliquip',
  'ex',
  'ea',
  'commodo',
  'consequat',
  'duis',
  'aute',
  'irure',
  'in',
  'reprehenderit',
  'voluptate',
  'velit',
  'esse',
  'cillum',
  'fugiat',
  'nulla',
  'pariatur',
  'excepteur',
  'sint',
  'occaecat',
  'cupidatat',
  'non',
  'proident',
  'sunt',
  'culpa',
  'qui',
  'officia',
  'deserunt',
  'mollit',
  'anim',
  'id',
  'est',
  'laborum',
  'porta',
  'nunc',
];

/** n vocabulary words joined by single spaces. */
export function words(rng: Rng, n: number): string {
  const out: string[] = [];
  for (let i = 0; i < n; i++) out.push(rng.pick(LOREM));
  return out.join(' ');
}

/** A sentence of min to max words, capitalized, ending in a period. */
export function sentence(rng: Rng, min = 4, max = 12): string {
  const s = words(rng, rng.range(min, max));
  return `${s[0].toUpperCase()}${s.slice(1)}.`;
}
