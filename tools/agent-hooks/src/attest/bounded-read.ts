// Shared descriptor-based bounded file reader for attestation helpers
// (RFC-0007 v1.10 REQ-HRN-109: guards both `<git-common-dir>/agent-attestation/<id>.json`
// at <= 65,536 bytes and `commit-msg` `<file>` at <= 16,777,216 bytes).
//
// On POSIX, opens with `O_RDONLY | O_NOFOLLOW | O_NONBLOCK`, verifies
// `fstatSync(fd).isFile()` and `size <= maxBytes`, and reads in bounded chunks
// up to `maxBytes + 1` bytes before closing `fd`.
// On Windows (`win32`), performs an `lstatSync` pre-check (rejecting symlinks,
// NTFS junctions, non-regular entries, and oversized files) before opening and
// verifying `fstatSync(fd)` plus bounded `readSync`.

import fs from 'node:fs';

export type BoundedReadResult = { ok: true; text: string } | { ok: false; kind: 'enoent' | 'symlink' | 'non-regular' | 'oversized' | 'io'; message: string };

const READ_CHUNK_BYTES = 65_536;

function errCode(err: unknown): string | undefined {
  const code = (err as { code?: unknown } | null)?.code;
  return typeof code === 'string' ? code : undefined;
}

function errMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

/**
 * Reads a regular, non-symlink UTF-8 file up to `maxBytes` inclusive using a
 * descriptor-guarded open + `fstatSync` + bounded `readSync` loop.
 */
export function readFileBounded(filePath: string, maxBytes: number): BoundedReadResult {
  if (process.platform === 'win32') {
    let st: fs.Stats;
    try {
      st = fs.lstatSync(filePath);
    } catch (err) {
      const code = errCode(err);
      if (code === 'ENOENT') return { ok: false, kind: 'enoent', message: errMessage(err) };
      return { ok: false, kind: 'io', message: errMessage(err) };
    }
    if (st.isSymbolicLink()) {
      return { ok: false, kind: 'symlink', message: 'symlink or junction is not allowed' };
    }
    if (!st.isFile()) {
      return { ok: false, kind: 'non-regular', message: 'non-regular file is not allowed' };
    }
    if (st.size > maxBytes) {
      return { ok: false, kind: 'oversized', message: `file exceeds ${maxBytes} bytes` };
    }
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
    if (!fst.isFile()) {
      return { ok: false, kind: 'non-regular', message: 'non-regular file is not allowed' };
    }
    if (fst.size > maxBytes) {
      return { ok: false, kind: 'oversized', message: `file exceeds ${maxBytes} bytes` };
    }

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
      if (total > maxBytes) {
        return { ok: false, kind: 'oversized', message: `file exceeds ${maxBytes} bytes` };
      }
      chunks.push(n === toRead ? buf : buf.subarray(0, n));
    }

    return { ok: true, text: Buffer.concat(chunks, total).toString('utf8') };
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
