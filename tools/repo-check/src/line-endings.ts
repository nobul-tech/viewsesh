// Line-ending check: REQ-BLD-007 (RFC-0008, "Toolchain", "Line endings").
// `.gitattributes` holds `* text=auto eol=lf` and `fixtures/synthetic/**
// -text`, and no tracked text file outside fixtures/synthetic/ holds a CR
// byte in the working tree. A file with a NUL byte counts as binary and is
// skipped; fixtures/synthetic/ keeps its bytes as committed (REQ-BLD-006).

import fs from 'node:fs';
import { abs, trackedFiles } from './repo.ts';
import type { CheckResult, Finding } from './types.ts';

/** The lines `.gitattributes` must hold (RFC-0008, "Line endings"). */
const REQUIRED_LINES = ['* text=auto eol=lf', 'fixtures/synthetic/** -text'];

const FIXTURES = 'fixtures/synthetic/';

function checkAttributes(root: string, findings: Finding[]): void {
  const req = 'REQ-BLD-007';
  let text: string;
  try {
    text = fs.readFileSync(abs(root, '.gitattributes'), 'utf8');
  } catch (err) {
    if ((err as { code?: unknown }).code !== 'ENOENT') throw err;
    findings.push({ req, path: '.gitattributes', message: `.gitattributes is missing; it must hold ${REQUIRED_LINES.join(' and ')}` });
    return;
  }
  const lines = new Set(text.split(/\r?\n/).map((l) => l.trim().replace(/\s+/g, ' ')));
  for (const line of REQUIRED_LINES) {
    if (!lines.has(line)) {
      findings.push({ req, path: '.gitattributes', message: `.gitattributes lacks the line ${line}` });
    }
  }
}

/** Checks the line endings of the tracked text files of the repository at `root`. */
export function checkLineEndings(root: string): CheckResult {
  const findings: Finding[] = [];
  const checked = ['.gitattributes'];
  checkAttributes(root, findings);
  for (const rel of trackedFiles(root)) {
    if (rel.startsWith(FIXTURES)) continue;
    const file = abs(root, rel);
    let bytes: Buffer;
    try {
      // Symbolic links and submodules are not text files of this repository.
      if (!fs.lstatSync(file).isFile()) continue;
      bytes = fs.readFileSync(file);
    } catch (err) {
      // A tracked file deleted from the working tree has nothing to check out.
      if ((err as { code?: unknown }).code === 'ENOENT') continue;
      throw err;
    }
    if (bytes.includes(0x00)) continue;
    if (rel !== '.gitattributes') checked.push(rel);
    if (bytes.includes(0x0d)) {
      findings.push({ req: 'REQ-BLD-007', path: rel, message: `${rel} holds a CR byte; tracked text files check out with LF line endings` });
    }
  }
  return { findings, checked };
}
