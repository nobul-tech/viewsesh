// Lists and reads members of the tar.gz and zip archives that pinned tools
// ship in, with Node built-ins only (RFC-0008, REQ-BLD-091). The callers
// check each archive's SHA-256 against its pin before they read it; this
// reader still rejects malformed input instead of returning partial data.

import zlib from 'node:zlib';

export type ArchiveKind = 'tar.gz' | 'zip';

/** 'tar.gz' for names ending .tar.gz or .tgz, 'zip' for .zip, else undefined (case-insensitive). */
export function archiveKind(name: string): ArchiveKind | undefined {
  const lower = name.toLowerCase();
  if (lower.endsWith('.tar.gz') || lower.endsWith('.tgz')) return 'tar.gz';
  if (lower.endsWith('.zip')) return 'zip';
  return undefined;
}

/** Member paths in archive order (directories included, with their trailing slash as stored). */
export function listMembers(archive: Uint8Array, kind: ArchiveKind): string[] {
  return entries(archive, kind).map((e) => e.path);
}

/** The bytes of `member`, or undefined when the archive has no such member. Throws on a malformed archive. */
export function readMember(archive: Uint8Array, kind: ArchiveKind, member: string): Uint8Array | undefined {
  const entry = entries(archive, kind).find((e) => e.path === member);
  return entry === undefined ? undefined : entry.read();
}

interface Entry {
  path: string;
  read: () => Uint8Array;
}

function entries(archive: Uint8Array, kind: ArchiveKind): Entry[] {
  return kind === 'zip' ? zipEntries(archive) : tarEntries(new Uint8Array(zlib.gunzipSync(archive)));
}

// --- tar (ustar) ------------------------------------------------------------

const BLOCK = 512;
const latin1 = new TextDecoder('latin1');
const utf8 = new TextDecoder('utf-8');

/** The text of a NUL-terminated header field. */
function field(header: Uint8Array, offset: number, length: number): string {
  const raw = header.subarray(offset, offset + length);
  const end = raw.indexOf(0);
  return utf8.decode(end === -1 ? raw : raw.subarray(0, end));
}

/** An octal header number; throws on anything else. */
function octal(header: Uint8Array, offset: number, length: number, what: string): number {
  const text = latin1
    .decode(header.subarray(offset, offset + length))
    .replace(/[\0 ]+$/, '')
    .trim();
  if (!/^[0-7]+$/.test(text)) throw new Error(`malformed tar archive: ${what} field "${text}" is not an octal number`);
  return Number.parseInt(text, 8);
}

function tarEntries(tar: Uint8Array): Entry[] {
  const out: Entry[] = [];
  let at = 0;
  while (at + BLOCK <= tar.length) {
    const header = tar.subarray(at, at + BLOCK);
    if (header.every((b) => b === 0)) return out;
    let sum = 0;
    for (let i = 0; i < BLOCK; i++) sum += i >= 148 && i < 156 ? 0x20 : header[i];
    const stored = octal(header, 148, 8, 'checksum');
    if (stored !== sum) throw new Error(`malformed tar archive: header checksum ${stored} at offset ${at}, computed ${sum}`);
    const name = field(header, 0, 100);
    const prefix = field(header, 345, 155);
    const size = octal(header, 124, 12, 'size');
    const start = at + BLOCK;
    const end = start + size;
    if (end > tar.length) throw new Error(`malformed tar archive: ${name} needs ${size} bytes at offset ${start}, past the end`);
    out.push({ path: prefix.length > 0 ? `${prefix}/${name}` : name, read: () => tar.slice(start, end) });
    at = start + Math.ceil(size / BLOCK) * BLOCK;
  }
  throw new Error('malformed tar archive: no end-of-archive block');
}

// --- zip ----------------------------------------------------------------------

const EOCD = 0x06054b50;
const CENTRAL = 0x02014b50;
const LOCAL = 0x04034b50;
/** The end record's 22 bytes plus the longest archive comment. */
const EOCD_SEARCH = 22 + 0xffff;

function zipEntries(zip: Uint8Array): Entry[] {
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  let eocd = -1;
  for (let i = zip.length - 22; i >= Math.max(0, zip.length - EOCD_SEARCH); i--) {
    if (view.getUint32(i, true) === EOCD) {
      eocd = i;
      break;
    }
  }
  if (eocd === -1) throw new Error('malformed zip archive: no end-of-central-directory record');
  const count = view.getUint16(eocd + 10, true);
  let at = view.getUint32(eocd + 16, true);
  const out: Entry[] = [];
  for (let n = 0; n < count; n++) {
    if (at + 46 > zip.length || view.getUint32(at, true) !== CENTRAL) {
      throw new Error(`malformed zip archive: no central directory header at offset ${at}`);
    }
    const method = view.getUint16(at + 10, true);
    const compressed = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true);
    const extraLength = view.getUint16(at + 30, true);
    const commentLength = view.getUint16(at + 32, true);
    const local = view.getUint32(at + 42, true);
    const name = utf8.decode(zip.subarray(at + 46, at + 46 + nameLength));
    out.push({ path: name, read: () => zipData(zip, view, name, method, compressed, local) });
    at += 46 + nameLength + extraLength + commentLength;
  }
  return out;
}

function zipData(zip: Uint8Array, view: DataView, name: string, method: number, compressed: number, local: number): Uint8Array {
  if (local + 30 > zip.length || view.getUint32(local, true) !== LOCAL) {
    throw new Error(`malformed zip archive: no local header for ${name} at offset ${local}`);
  }
  const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
  const end = start + compressed;
  if (end > zip.length) throw new Error(`malformed zip archive: ${name} needs ${compressed} bytes at offset ${start}, past the end`);
  const data = zip.subarray(start, end);
  if (method === 0) return data.slice();
  if (method === 8) return new Uint8Array(zlib.inflateRawSync(data));
  throw new Error(`unsupported zip compression method ${method} for ${name}`);
}
