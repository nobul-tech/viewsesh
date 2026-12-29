// Shared descriptor-guarded bounded file and stdin readers with fatal UTF-8
// decoding and extension-agnostic Windows reserved-device rejection
// (RFC-0041 REQ-ISS-011; RFC-0042 REQ-HOK-603).
//
// Zero-dependency acyclic leaf helper (Node built-ins only; no external packages).

import fs from 'node:fs';

export type BoundedReadErrorKind = 'enoent' | 'device' | 'symlink' | 'non-regular' | 'oversized' | 'invalid-utf8' | 'io';

export type BoundedReadResult = { ok: true; text: string; bytes: number } | { ok: false; kind: BoundedReadErrorKind; message: string };

const READ_CHUNK_BYTES = 65_536;
const WIN_NAMESPACE_RE = /^(?:\\\\|\/\/)[?.](?:\\|\/)/;
const WIN_RESERVED_STEM_RE = /^(?:CON|PRN|AUX|NUL|CONIN\$|CONOUT\$|COM[1-9]|LPT[1-9])$/;

function errCode(err: unknown): string | undefined {
  const code = (err as { code?: unknown } | null)?.code;
  return typeof code === 'string' ? code : undefined;
}

function errMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function decodeStrictUtf8(buf: Buffer): { ok: true; text: string } | { ok: false; message: string } {
  try {
    // ignoreBOM: true preserves U+FEFF so downstream P11 scanning catches leading BOMs.
    const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(buf);
    return { ok: true, text };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : 'invalid UTF-8 byte sequence' };
  }
}

/**
 * True when `filePath` targets a Windows extended/device namespace (`\\?\`, `\\.\`,
 * `//?/`, `//./`) or contains any path segment whose extension-agnostic stem is a
 * Windows reserved DOS device name (`CON`, `PRN`, `AUX`, `NUL`, `COM1`–`COM9`,
 * `LPT1`–`LPT9`, with optional extensions, trailing dots/spaces, or ADS suffixes).
 */
export function isWindowsReservedDevicePath(filePath: string): boolean {
  if (WIN_NAMESPACE_RE.test(filePath)) return true;
  const segments = filePath.split(/[\\/]+/);
  for (const seg of segments) {
    if (seg === '') continue;
    const colonIdx = seg.indexOf(':');
    const beforeStream = colonIdx === -1 ? seg : seg.slice(0, colonIdx);
    const dotIdx = beforeStream.indexOf('.');
    const stem = (dotIdx === -1 ? beforeStream : beforeStream.slice(0, dotIdx)).trimEnd().toUpperCase();
    if (WIN_RESERVED_STEM_RE.test(stem)) return true;
  }
  return false;
}

/**
 * Reads a regular, non-symlink UTF-8 file up to `maxBytes` inclusive using:
 * - extension-agnostic Windows reserved device & namespace rejection;
 * - Windows `lstatSync` symlink/junction pre-check;
 * - POSIX `O_RDONLY | O_NOFOLLOW | O_NONBLOCK` open;
 * - `fstatSync(fd).isFile()` and size verification;
 * - bounded chunked `readSync` loop capped at `maxBytes`;
 * - fatal UTF-8 decoding (`TextDecoder('utf-8', { fatal: true, ignoreBOM: true })`).
 */
export function readFileBoundedStrict(filePath: string, maxBytes: number): BoundedReadResult {
  if (!Number.isInteger(maxBytes) || maxBytes < 0) {
    return { ok: false, kind: 'io', message: 'maxBytes must be a non-negative integer' };
  }
  if (isWindowsReservedDevicePath(filePath)) {
    return { ok: false, kind: 'device', message: 'Windows reserved device or extended namespace path is not allowed' };
  }

  if (process.platform === 'win32') {
    let st: fs.Stats;
    try {
      st = fs.lstatSync(filePath);
    } catch (err) {
      const code = errCode(err);
      if (code === 'ENOENT') return { ok: false, kind: 'enoent', message: errMessage(err) };
      return { ok: false, kind: 'io', message: errMessage(err) };
    }
    if (st.isSymbolicLink()) return { ok: false, kind: 'symlink', message: 'symlink or junction is not allowed' };
    if (!st.isFile()) return { ok: false, kind: 'non-regular', message: 'non-regular file is not allowed' };
    if (st.size > maxBytes) return { ok: false, kind: 'oversized', message: `file exceeds ${maxBytes} bytes` };
  }

  let fd: number;
  try {
    if (process.platform === 'win32') {
      fd = fs.openSync(filePath, 'r');
    } else {
      const flags = fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW ?? 0) | (fs.constants.O_NONBLOCK ?? 0);
      fd = fs.openSync(filePath, flags);
    }
  } catch (err) {
    const code = errCode(err);
    if (code === 'ENOENT') return { ok: false, kind: 'enoent', message: errMessage(err) };
    if (code === 'ELOOP' || code === 'EMLINK') return { ok: false, kind: 'symlink', message: 'symlink is not allowed' };
    if (code === 'EISDIR' || code === 'ENXIO') return { ok: false, kind: 'non-regular', message: 'non-regular file is not allowed' };
    return { ok: false, kind: 'io', message: errMessage(err) };
  }

  try {
    const fst = fs.fstatSync(fd);
    if (!fst.isFile()) return { ok: false, kind: 'non-regular', message: 'non-regular file is not allowed' };
    if (fst.size > maxBytes) return { ok: false, kind: 'oversized', message: `file exceeds ${maxBytes} bytes` };

    const limit = maxBytes + 1;
    const chunks: Buffer[] = [];
    let total = 0;
    const chunkSize = Math.min(READ_CHUNK_BYTES, limit);

    while (total < limit) {
      const toRead = Math.min(chunkSize, limit - total);
      const buf = Buffer.allocUnsafe(toRead);
      const n = fs.readSync(fd, buf, 0, toRead, null);
      if (n === 0) break;
      total += n;
      if (total > maxBytes) return { ok: false, kind: 'oversized', message: `file exceeds ${maxBytes} bytes` };
      chunks.push(n === toRead ? buf : buf.subarray(0, n));
    }

    const decoded = decodeStrictUtf8(Buffer.concat(chunks, total));
    if (!decoded.ok) return { ok: false, kind: 'invalid-utf8', message: decoded.message };
    return { ok: true, text: decoded.text, bytes: total };
  } catch (err) {
    return { ok: false, kind: 'io', message: errMessage(err) };
  } finally {
    try {
      fs.closeSync(fd);
    } catch {
      // Descriptor already closed or invalid.
    }
  }
}

/**
 * Reads an async byte stream (defaulting to `process.stdin`) up to `maxBytes`
 * inclusive, handling multi-byte UTF-8 sequences split across chunks and
 * rejecting oversized payloads or invalid UTF-8 strictly.
 */
export async function readStdinBoundedStrict(
  maxBytes: number,
  stream: AsyncIterable<Buffer | Uint8Array | string> = process.stdin,
): Promise<BoundedReadResult> {
  if (!Number.isInteger(maxBytes) || maxBytes < 0) {
    return { ok: false, kind: 'io', message: 'maxBytes must be a non-negative integer' };
  }

  const chunks: Buffer[] = [];
  let total = 0;

  try {
    for await (const chunk of stream) {
      const buf =
        typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk.buffer, chunk.byteOffset, chunk.byteLength);
      total += buf.length;
      if (total > maxBytes) return { ok: false, kind: 'oversized', message: `stdin exceeds ${maxBytes} bytes` };
      chunks.push(buf);
    }
  } catch (err) {
    return { ok: false, kind: 'io', message: errMessage(err) };
  }

  const decoded = decodeStrictUtf8(Buffer.concat(chunks, total));
  if (!decoded.ok) return { ok: false, kind: 'invalid-utf8', message: decoded.message };
  return { ok: true, text: decoded.text, bytes: total };
}
