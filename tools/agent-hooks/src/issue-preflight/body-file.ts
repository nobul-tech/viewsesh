// Credential-guarded, device-guarded, descriptor-bounded single-read loader
// and safe display-path redactor for `--body-file` (`-F`) arguments
// (RFC-0042 REQ-HOK-603, REQ-HOK-604; REQ-SEC-155, REQ-SEC-164, REQ-HRN-044,
// REQ-HRN-071, D40ff-008).

import fs from 'node:fs';
import path from 'node:path';

import { type BoundedReadErrorKind, isWindowsReservedDevicePath, readFileBoundedStrict } from '../../../repo-check/src/bounded-read.ts';
import { scanP11 } from '../../../repo-check/src/p11.ts';
import { matchCredentialPath } from '../credential-guard.ts';

export const MAX_BODY_FILE_BYTES = 262_144; // 256 KiB

export type ReadValidatedBodyFileResult =
  | { ok: true; text: string; bytes: number; resolvedPath: string; redactedPath: string }
  | { ok: false; failureClass: string; reason: string };

function tryRealpath(p: string): string {
  try {
    return fs.realpathSync(p);
  } catch {
    return path.resolve(p);
  }
}

/**
 * Redacts a resolved `--body-file` path for diagnostics (REQ-HOK-604, REQ-HOK-608(5)):
 * - paths inside `<repoRoot>/.scratch/...` -> `<scratch>/<basename>`
 * - other paths inside `<repoRoot>` -> POSIX repo-relative path
 * - paths outside `<repoRoot>` -> neutral `<body-file>` token
 */
export function redactBodyFilePath(resolvedPath: string, repoRoot: string): string {
  const absTarget = path.resolve(resolvedPath);
  const absRoot = path.resolve(repoRoot);

  let rel = path.relative(absRoot, absTarget);
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    // Re-check via realpath in case one side traverses a system symlink (e.g. /var -> /private/var).
    rel = path.relative(tryRealpath(absRoot), tryRealpath(absTarget));
  }

  if (rel === '' || rel.startsWith('..') || path.isAbsolute(rel)) {
    return '<body-file>';
  }

  const relPosix = rel.split(path.sep).join('/');
  if (relPosix === '.scratch' || relPosix.startsWith('.scratch/')) {
    const base = path.posix.basename(relPosix);
    if (base === '' || base === '.scratch' || scanP11(base).length > 0) return '<body-file>';
    return `<scratch>/${base}`;
  }

  if (scanP11(relPosix).length > 0) return '<body-file>';
  return relPosix;
}

function makeBodyFileDeny(failureClass: string, detail: string): ReadValidatedBodyFileResult {
  return {
    ok: false,
    failureClass,
    reason:
      `issue-preflight (REQ-HOK-603): --body-file rejected (${detail}). ` +
      'Owner: author. Fix: write the issue body to a regular non-credential UTF-8 file <= 262,144 bytes (for example in session scratch) and retry with --body-file <body-file>. ' +
      'Retest: npm run check:issue.',
  };
}

function mapBoundedReadFailure(kind: BoundedReadErrorKind): ReadValidatedBodyFileResult {
  switch (kind) {
    case 'enoent':
      return makeBodyFileDeny('missing', 'file missing or not found');
    case 'device':
      return makeBodyFileDeny('device', 'Windows reserved device or extended device namespace path');
    case 'symlink':
      return makeBodyFileDeny('symlink', 'symlink or directory junction is not allowed');
    case 'non-regular':
      return makeBodyFileDeny('non-regular', 'non-regular file (such as a directory or FIFO) is not allowed');
    case 'oversized':
      return makeBodyFileDeny('oversized', `file exceeds 256 KiB (${MAX_BODY_FILE_BYTES} bytes) cap`);
    case 'invalid-utf8':
      return makeBodyFileDeny('invalid-utf8', 'file contains invalid UTF-8 byte sequences');
    case 'io':
      return makeBodyFileDeny('io', 'file is unreadable due to an I/O or permission error');
  }
}

/**
 * Resolves the deepest existing ancestor directory for parent-symlink credential
 * checks so even non-existent `HOME_EXACT_FILES` targets behind a symlinked parent
 * (e.g. `link-home/.netrc` or `link-ssh/nonexistent-key`) are caught before open.
 */
function collectParentRealpathCandidates(resolved: string): string[] {
  const out: string[] = [];
  const parentDir = path.dirname(resolved);
  const baseName = path.basename(resolved);

  try {
    const realParent = fs.realpathSync(parentDir);
    out.push(realParent);
    out.push(path.join(realParent, baseName));
    return out;
  } catch {
    // Walk upward to the deepest existing ancestor if intermediate segments do not exist.
  }

  let cur = parentDir;
  const tail: string[] = [baseName];
  for (let depth = 0; depth < 32; depth += 1) {
    const up = path.dirname(cur);
    if (up === cur) break;
    tail.unshift(path.basename(cur));
    cur = up;
    try {
      const realAncestor = fs.realpathSync(cur);
      out.push(realAncestor);
      out.push(path.join(realAncestor, ...tail));
      break;
    } catch {
      // Keep walking upward.
    }
  }
  return out;
}

/**
 * Validates and reads a `--body-file` argument once without reopening (REQ-HOK-603):
 * 1) rejects Windows reserved device stems and extended namespaces before open;
 * 2) runs `matchCredentialPath` on raw arg, resolved path, `realpathSync(parent)`,
 *    and `path.join(realpathSync(parent), basename)`;
 * 3) reads via descriptor-guarded `readFileBoundedStrict` (`262,144 B`, fatal UTF-8).
 */
export function readValidatedBodyFile(
  rawArg: string,
  effectiveCwd: string,
  env: Readonly<Record<string, string | undefined>>,
  repoRoot: string,
): ReadValidatedBodyFileResult {
  const trimmed = rawArg.trim();
  if (trimmed === '') {
    return makeBodyFileDeny('missing', 'empty --body-file argument');
  }

  // 1) Extension-agnostic Windows reserved device & extended namespace guard before open.
  // Preserve leading/trailing whitespace in rawArg because POSIX filenames can include spaces.
  const resolved = path.resolve(effectiveCwd, rawArg);
  if (isWindowsReservedDevicePath(rawArg) || isWindowsReservedDevicePath(trimmed) || isWindowsReservedDevicePath(resolved)) {
    return makeBodyFileDeny('device', 'Windows reserved device stem or extended device namespace path');
  }

  // 2) Triple+ matchCredentialPath check (raw, trimmed if distinct, resolved, realpathSync(parent),
  //    join(realpathSync(parent), basename)); fail closed on REQ-HRN-071 or other inspection throws.
  const mutableEnv: Record<string, string | undefined> = { ...env };
  const credCandidates = new Set<string>([rawArg, ...(trimmed !== rawArg ? [trimmed] : []), resolved, ...collectParentRealpathCandidates(resolved)]);
  for (const candidate of credCandidates) {
    let matched: string | null;
    try {
      matched = matchCredentialPath(candidate, mutableEnv, effectiveCwd);
    } catch {
      return makeBodyFileDeny('credential', 'credential path inspection failed closed (REQ-SEC-155, REQ-SEC-164, REQ-HRN-071)');
    }
    if (matched !== null) {
      return makeBodyFileDeny('credential', 'protected credential path (REQ-SEC-155, REQ-SEC-164)');
    }
  }

  // 3) Single descriptor-guarded bounded UTF-8 read.
  const readRes = readFileBoundedStrict(resolved, MAX_BODY_FILE_BYTES);
  if (!readRes.ok) {
    return mapBoundedReadFailure(readRes.kind);
  }

  return {
    ok: true,
    text: readRes.text,
    bytes: readRes.bytes,
    resolvedPath: resolved,
    redactedPath: redactBodyFilePath(resolved, repoRoot),
  };
}
