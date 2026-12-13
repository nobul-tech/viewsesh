import { createReadStream } from 'node:fs';
import fs from 'node:fs/promises';
import { constants as zlibConstants, crc32, createDeflateRaw } from 'node:zlib';

type RO<T> = Readonly<T>;
/** Single regular file entry on disk passed to the streaming deterministic ZIP writer. */
export type ZipFileEntryInput = RO<{ name: string; filePath: string }>;
/** Options controlling export-folder confinement, fixed UTC DOS timestamp, and Zip64 thresholds (REQ-SEC-251, REQ-SEC-260). */
export type DeterministicZipOptions = RO<{ exportFolderName: string; utcStamp: string; zip64Threshold?: number; zip64EntryThreshold?: number; mode?: number }>;

const [COMPONENT_RE, ASCII_RE, UNIX_0600] = [/^[A-Za-z0-9][A-Za-z0-9.-]{0,99}$/, /^[\x20-\x7e]+$/, (0o100600 << 16) >>> 0];
const w = (b: Buffer, sz: 2 | 4, ...kv: number[]): void => {
  for (let i = 0; i < kv.length; i += 2) sz === 2 ? b.writeUInt16LE(kv[i + 1] ?? 0, kv[i] ?? 0) : b.writeUInt32LE(kv[i + 1] ?? 0, kv[i] ?? 0);
};
const w64 = (b: Buffer, offs: readonly number[], vals: readonly bigint[]): void => {
  for (let i = 0; i < offs.length; i += 1) b.writeBigUInt64LE(vals[i] ?? 0n, offs[i] ?? 0);
};
const mk64 = (vals: bigint[]): Buffer => {
  if (!vals.length) return Buffer.alloc(0);
  const b = Buffer.alloc(4 + vals.length * 8);
  w(b, 2, 0, 1, 2, vals.length * 8);
  for (let i = 0; i < vals.length; i += 1) b.writeBigUInt64LE(vals[i] ?? 0n, 4 + i * 8);
  return b;
};
const writeAll = async (fh: fs.FileHandle, buf: Uint8Array): Promise<void> => {
  for (let off = 0; off < buf.byteLength; ) off += (await fh.write(buf, off, buf.byteLength - off)).bytesWritten;
};
async function pipeDeflate(filePath: string, fh?: fs.FileHandle): Promise<[number, number, number]> {
  const [src, def] = [createReadStream(filePath), createDeflateRaw({ level: zlibConstants.Z_DEFAULT_COMPRESSION })];
  let [sum, uLen, cLen] = [0, 0, 0];
  if (!fh)
    src.on('data', (c: string | Buffer) => {
      if (Buffer.isBuffer(c)) [uLen, sum] = [uLen + c.byteLength, crc32(c, sum) >>> 0];
    });
  src.on('error', (e) => def.destroy(e));
  src.pipe(def);
  try {
    for await (const ch of def)
      if (fh) await writeAll(fh, ch as Buffer);
      else cLen += (ch as Buffer).byteLength;
  } finally {
    [src.destroy(), def.destroy()];
  }
  return [sum, uLen, cLen];
}
/** Validates that a zip entry name is a regular ASCII relative path strictly confined under `exportFolderName` (REQ-SEC-250, REQ-SEC-251).
 * @pre `entryName` and `exportFolderName` are strings.
 * @post Returns silently iff `entryName` is ASCII, sits under `exportFolderName/`, has no `\`, `:`, leading `/`, `.`, or `..`, and every segment matches `^[A-Za-z0-9][A-Za-z0-9.-]{0,99}$`.
 * @undefinedBehaviour Throws `RangeError` on any invalid or escaping entry path. */
export function validateZipEntryName(entryName: string, exportFolderName: string): void {
  const segs = entryName.split('/');
  const bad = !ASCII_RE.test(entryName) || entryName.startsWith('/') || entryName.endsWith('/') || entryName.includes('\\') || entryName.includes(':');
  if (bad || segs.length < 2 || segs[0] !== exportFolderName) throw new RangeError(`Disallowed zip entry name: ${entryName}`);
  for (const s of segs) if (!s || s === '.' || s === '..' || !COMPONENT_RE.test(s)) throw new RangeError(`Disallowed zip segment "${s}" in ${entryName}`);
}
/** Streams a deterministic, zero-dependency ZIP (and Zip64 when thresholds are reached) directly to `outPath` in bounded memory over `createReadStream`, `createDeflateRaw`, and `zlib.crc32` (REQ-EXP-203, REQ-SEC-251, REQ-SEC-260).
 * @pre `outPath` does not already exist; every entry names a readable regular file and passes `validateZipEntryName` with no case-only duplicates; `options.utcStamp` matches `YYYYMMDDTHHMMSSZ`.
 * @post Writes deterministic ZIP bytes in ASCII byte order with UNIX `0600` mode, clear UTF-8 flag, fixed UTC DOS timestamp, no comments, and Zip64 records where thresholds are met, returning total archive byte length.
 * @undefinedBehaviour Rejects with `RangeError` on invalid entry paths, case-colliding names, or malformed `utcStamp`, or with the underlying filesystem error on I/O failure. */
export async function writeDeterministicZipStream(outPath: string, entries: readonly ZipFileEntryInput[], options: DeterministicZipOptions): Promise<number> {
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/.exec(options.utcStamp);
  if (!m) throw new RangeError(`Invalid UTC export stamp: ${options.utcStamp}`);
  const [yr = 1980, mo = 1, dy = 1, hr = 0, mn = 0, sc = 0] = m.slice(1).map((v) => Number.parseInt(v, 10));
  const [dosTime, dosDate] = [(hr << 11) | (mn << 5) | Math.floor(sc / 2), (Math.max(0, Math.min(127, yr - 1980)) << 9) | (mo << 5) | dy];
  const [sTh, cTh, seen] = [options.zip64Threshold ?? 0xffffffff, options.zip64EntryThreshold ?? 0xffff, new Set<string>()];
  const sorted = [...entries].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const e of sorted) {
    validateZipEntryName(e.name, options.exportFolderName);
    if (seen.has(e.name.toLowerCase())) throw new RangeError(`Case-colliding zip entry name: ${e.name}`);
    seen.add(e.name.toLowerCase());
  }
  const [fh, cds] = [await fs.open(outPath, 'wx', options.mode), [] as Buffer[]];
  let [off, any64] = [0, false];
  try {
    for (const e of sorted) {
      const [sum, uLen, cLen] = await pipeDeflate(e.filePath);
      const [nb, s64, o64] = [Buffer.from(e.name, 'ascii'), uLen >= sTh || cLen >= sTh, off >= sTh];
      const [e64, sv] = [s64 || o64, s64 ? [BigInt(uLen), BigInt(cLen)] : []];
      const [le, ce, cm, lf, cd] = [mk64(sv), mk64(o64 ? [...sv, BigInt(off)] : sv), Buffer.alloc(24), Buffer.alloc(30), Buffer.alloc(46)];
      w(cm, 2, 0, e64 ? 45 : 20, 4, 8, 6, dosTime, 8, dosDate, 22, nb.byteLength);
      w(cm, 4, 10, sum, 14, s64 ? 0xffffffff : cLen, 18, s64 ? 0xffffffff : uLen);
      [w(lf, 4, 0, 0x04034b50), cm.copy(lf, 4), w(lf, 2, 4, s64 ? 45 : 20, 28, le.byteLength)];
      [w(cd, 4, 0, 0x02014b50, 38, UNIX_0600, 42, o64 ? 0xffffffff : off), w(cd, 2, 4, (3 << 8) | (e64 ? 45 : 20), 30, ce.byteLength), cm.copy(cd, 6)];
      await writeAll(fh, Buffer.concat([lf, nb, le]));
      await pipeDeflate(e.filePath, fh);
      cds.push(cd, nb, ce);
      [off, any64] = [off + lf.byteLength + nb.byteLength + le.byteLength + cLen, any64 || e64];
    }
    const [cdBuf, n, eocd] = [Buffer.concat(cds), sorted.length, Buffer.alloc(22)];
    const [cdSz, parts] = [cdBuf.byteLength, [cdBuf]];
    if (any64 || n >= cTh || cdSz >= sTh || off >= sTh) {
      const [e64, l64] = [Buffer.alloc(56), Buffer.alloc(20)];
      [w(e64, 4, 0, 0x06064b50), w(e64, 2, 12, (3 << 8) | 45, 14, 45), w64(e64, [4, 24, 32, 40, 48], [44n, BigInt(n), BigInt(n), BigInt(cdSz), BigInt(off)])];
      [w(l64, 4, 0, 0x07064b50, 16, 1), w64(l64, [8], [BigInt(off + cdSz)]), parts.push(e64, l64)];
    }
    w(eocd, 4, 0, 0x06054b50, 12, cdSz >= sTh ? 0xffffffff : cdSz, 16, off >= sTh ? 0xffffffff : off);
    w(eocd, 2, 8, n >= cTh ? 0xffff : n, 10, n >= cTh ? 0xffff : n);
    const tail = Buffer.concat([...parts, eocd]);
    await writeAll(fh, tail);
    return off + tail.byteLength;
  } finally {
    await fh.close();
  }
}
