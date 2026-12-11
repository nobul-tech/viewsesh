// Test helpers that build tar.gz and zip archives in memory with Node
// built-ins, so the archive and fetch-tool tests (RFC-0008 REQ-BLD-091) run
// on real archive bytes on every OS without system tools.

import assert from 'node:assert/strict';
import zlib from 'node:zlib';

const encoder = new TextEncoder();

/**
 * Asserts `actual` is a Uint8Array (a Buffer counts) holding exactly the
 * bytes of `expected`.
 */
export function assertBytes(actual: unknown, expected: Uint8Array, what: string): void {
  assert.ok(actual instanceof Uint8Array, `${what}: expected bytes, got ${String(actual)}`);
  const a = Buffer.from(actual.buffer, actual.byteOffset, actual.byteLength);
  const e = Buffer.from(expected.buffer, expected.byteOffset, expected.byteLength);
  const head = (b: Buffer) => `${b.length} bytes starting ${b.subarray(0, 8).toString('hex')}`;
  assert.ok(a.equals(e), `${what}: expected ${head(e)}, got ${head(a)}`);
}

function bytes(data: Uint8Array | string | undefined): Uint8Array {
  if (data === undefined) return new Uint8Array(0);
  return typeof data === 'string' ? encoder.encode(data) : data;
}

/** Concatenates byte arrays. */
export function concat(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/** `length` deterministic bytes covering every byte value, from `seed`. */
export function sampleBytes(length: number, seed: number): Uint8Array {
  const out = new Uint8Array(length);
  for (let i = 0; i < length; i++) out[i] = (i * 31 + seed * 17 + (i >> 8)) & 0xff;
  return out;
}

// --- tar.gz ---------------------------------------------------------------

/**
 * One tar entry. `type` is the ustar type flag: '0' a file (default), '5' a
 * directory, 'x' a pax extended header. `prefix` fills the 155-byte ustar
 * prefix field; the entry's path is then `prefix + '/' + name`.
 */
export interface TarEntry {
  name: string;
  data?: Uint8Array | string;
  type?: '0' | '5' | 'x';
  prefix?: string;
  mode?: number;
}

function putString(block: Uint8Array, offset: number, length: number, value: string): void {
  const b = encoder.encode(value);
  if (b.length > length) throw new Error(`tar field too long: ${value}`);
  block.set(b, offset);
}

function putOctal(block: Uint8Array, offset: number, length: number, value: number): void {
  putString(block, offset, length, `${value.toString(8).padStart(length - 1, '0')}\0`);
}

function tarHeader(entry: TarEntry, size: number): Uint8Array {
  const h = new Uint8Array(512);
  const type = entry.type ?? '0';
  putString(h, 0, 100, entry.name);
  putOctal(h, 100, 8, entry.mode ?? (type === '5' ? 0o755 : 0o644));
  putOctal(h, 108, 8, 0);
  putOctal(h, 116, 8, 0);
  putOctal(h, 124, 12, size);
  putOctal(h, 136, 12, 1_700_000_000);
  h.fill(0x20, 148, 156);
  putString(h, 156, 1, type);
  putString(h, 257, 6, 'ustar\0');
  putString(h, 263, 2, '00');
  putString(h, 265, 32, 'viewsesh');
  putString(h, 297, 32, 'viewsesh');
  if (entry.prefix !== undefined) putString(h, 345, 155, entry.prefix);
  let sum = 0;
  for (const b of h) sum += b;
  putString(h, 148, 8, `${sum.toString(8).padStart(6, '0')}\0 `);
  return h;
}

/** One pax record, `<length> <key>=<value>\n`, its length counting itself. */
export function paxRecord(key: string, value: string): string {
  const body = ` ${key}=${value}\n`;
  let length = body.length + 1;
  while (`${length}${body}`.length !== length) length = `${length}${body}`.length;
  return `${length}${body}`;
}

/**
 * The bytes of an uncompressed ustar archive: each entry's header and data
 * padded to 512 bytes, two zero blocks, then zeros up to a 10,240-byte
 * record as tar writes them.
 */
export function tar(entries: TarEntry[]): Uint8Array {
  const parts: Uint8Array[] = [];
  for (const entry of entries) {
    const data = bytes(entry.data);
    parts.push(tarHeader(entry, data.length), data, new Uint8Array((512 - (data.length % 512)) % 512));
  }
  parts.push(new Uint8Array(1024));
  const body = concat(parts);
  return concat([body, new Uint8Array((10240 - (body.length % 10240)) % 10240)]);
}

/** A gzip-compressed ustar archive of `entries`. */
export function tarGz(entries: TarEntry[]): Uint8Array {
  return new Uint8Array(zlib.gzipSync(tar(entries)));
}

// --- zip ------------------------------------------------------------------

/**
 * One zip entry. `method` 0 stores, 8 deflates; any other number is written
 * as that method with the data stored as given. `descriptor` sets general
 * purpose flag bit 3: the local header holds zero CRC and sizes, and a data
 * descriptor follows the data, as GoReleaser writes them. `localExtra` is an
 * extra field written in the local header only, as Info-ZIP does.
 */
export interface ZipEntry {
  name: string;
  data?: Uint8Array | string;
  method?: number;
  descriptor?: boolean;
  localExtra?: Uint8Array;
}

/** An extended-timestamp extra field (0x5455) of 9 bytes. */
export function timestampExtra(): Uint8Array {
  const b = new Uint8Array(9);
  const v = new DataView(b.buffer);
  v.setUint16(0, 0x5455, true);
  v.setUint16(2, 5, true);
  v.setUint8(4, 1);
  v.setUint32(5, 1_700_000_000, true);
  return b;
}

/** The bytes of a zip archive of `entries`, with an optional archive comment. */
export function zip(entries: ZipEntry[], comment = ''): Uint8Array {
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;
  for (const entry of entries) {
    const name = encoder.encode(entry.name);
    const raw = bytes(entry.data);
    const method = entry.method ?? 0;
    const stored = method === 8 ? new Uint8Array(zlib.deflateRawSync(raw)) : raw;
    const crc = zlib.crc32(raw) >>> 0;
    const flags = 0x0800 | (entry.descriptor === true ? 0x0008 : 0);
    const extra = entry.localExtra ?? new Uint8Array(0);

    const local = new Uint8Array(30 + name.length + extra.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, flags, true);
    lv.setUint16(8, method, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0x5821, true);
    if (entry.descriptor !== true) {
      lv.setUint32(14, crc, true);
      lv.setUint32(18, stored.length, true);
      lv.setUint32(22, raw.length, true);
    }
    lv.setUint16(26, name.length, true);
    lv.setUint16(28, extra.length, true);
    local.set(name, 30);
    local.set(extra, 30 + name.length);

    const parts = [local, stored];
    if (entry.descriptor === true) {
      const d = new Uint8Array(16);
      const dv = new DataView(d.buffer);
      dv.setUint32(0, 0x08074b50, true);
      dv.setUint32(4, crc, true);
      dv.setUint32(8, stored.length, true);
      dv.setUint32(12, raw.length, true);
      parts.push(d);
    }

    const central = new Uint8Array(46 + name.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 0x031e, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, flags, true);
    cv.setUint16(10, method, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5821, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, stored.length, true);
    cv.setUint32(24, raw.length, true);
    cv.setUint16(28, name.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    const unixMode = entry.name.endsWith('/') ? 0o40755 : 0o100755;
    cv.setUint32(38, (unixMode << 16) >>> 0, true);
    cv.setUint32(42, offset, true);
    central.set(name, 46);
    centrals.push(central);

    const block = concat(parts);
    locals.push(block);
    offset += block.length;
  }
  const cd = concat(centrals);
  const commentBytes = encoder.encode(comment);
  const end = new Uint8Array(22 + commentBytes.length);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, cd.length, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, commentBytes.length, true);
  end.set(commentBytes, 22);
  return concat([...locals, cd, end]);
}
