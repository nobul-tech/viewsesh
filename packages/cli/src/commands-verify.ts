// CLI `verify` subcommand delegating strictly to `@viewsesh/core` `verifyLibrary` and `exportLibraryManifest` (RFC-0002 REQ-PRV-024, 026..028, 078, 083, 084, 088; RFC-0003 REQ-ING-016, 017; RFC-0001 REQ-CLI-019..021; PRV-5, CLI-1..5).

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as core from '@viewsesh/core';
import { EXIT_CODE, type ExitCode, formatTerminalText, serializeSafeJsonLine } from './output.ts';

type Ro<T> = Readonly<T>;
type VerifyIn1 = Ro<{ libraryDir: string; cwd: string; expectRoot?: string; expectLogHead?: string; manifestPath?: string; writeManifestPath?: string }>;
type VerifyIn2 = Ro<{ report: boolean; json: boolean; version: string; buildHash: string; now: () => Date }>;
type VerifyIn3 = Ro<{ stdout: (text: string) => void; writeErr: (msg: string) => void }>;
export type VerifyCommandInput = VerifyIn1 & VerifyIn2 & VerifyIn3;

/** Parses a `<seq>:<64-hex>` custody log head anchor specification (REQ-PRV-084).
 * @pre `raw` is a candidate `--expect-log-head` argument string. @post Returns `{ seq, entryHash }` iff `seq` is a positive integer and `entryHash` matches `SHA256_HEX_RE`, else `null`. @undefinedBehaviour None. */
export function parseExpectLogHead(raw: string): Ro<{ seq: number; entryHash: string }> | null {
  const idx = raw.indexOf(':');
  if (idx <= 0) return null;
  const [seqStr, hash] = [raw.slice(0, idx), raw.slice(idx + 1)];
  if (!/^[1-9]\d*$/.test(seqStr) || !core.SHA256_HEX_RE.test(hash)) return null;
  const seq = Number(seqStr);
  return Number.isSafeInteger(seq) ? { seq, entryHash: hash } : null;
}

function hasIncompleteContentRoot(store: core.LibraryStore): boolean {
  const rows = store.queryReadOnly('SELECT entry_json AS ej FROM custody_log ORDER BY seq ASC');
  for (const row of rows) {
    try {
      const parsed = JSON.parse(String(row.ej)) as { event?: unknown; outputs?: { watchdog?: unknown } };
      if (parsed.event === 'ingest-completed' && Array.isArray(parsed.outputs?.watchdog) && parsed.outputs.watchdog.length > 0) return true;
    } catch {
      // Malformed custody entries are reported by verifyLibrary.
    }
  }
  return false;
}

/** Runs `viewsesh verify` read-only over `@viewsesh/core` `verifyLibrary` with optional external manifest export/verification, harness-native blob hash reporting, incomplete-root exit `7`, mismatch exit `1`, and verbatim `REQ-PRV-027` wording (REQ-PRV-024, REQ-PRV-026..028, REQ-PRV-078, REQ-PRV-083, REQ-PRV-084, REQ-PRV-088, REQ-ING-016, REQ-ING-017, REQ-CLI-019..021, PRV-5).
 * @pre `input.libraryDir` holds a probed v1 library.
 * @post Leaves `viewsesh.db` unmodified, optionally exports an external manifest via `core.exportLibraryManifest`, verifies files/records/native blob hashes/custody/manifests via `core.verifyLibrary`, emits verbatim `VERIFICATION_SCOPE_STATEMENT`, and returns `0` (clean), `1` (mismatch), `2` (usage), `3` (unreadable manifest), or `7` (incomplete root on `--expect-root`).
 * @undefinedBehaviour Never throws on hash mismatches or corrupt blobs; records mismatches in output and returns `1`. */
export async function runVerifyCommand(input: VerifyCommandInput): Promise<ExitCode> {
  if (input.expectRoot !== undefined && !core.SHA256_HEX_RE.test(input.expectRoot)) {
    input.writeErr(`Invalid --expect-root SHA-256 value: ${input.expectRoot}`);
    return EXIT_CODE.USAGE;
  }
  let parsedHead: Ro<{ seq: number; entryHash: string }> | undefined;
  if (input.expectLogHead !== undefined) {
    const h = parseExpectLogHead(input.expectLogHead);
    if (!h) {
      input.writeErr(`Invalid --expect-log-head value (expected <seq>:<sha256>): ${input.expectLogHead}`);
      return EXIT_CODE.USAGE;
    }
    parsedHead = h;
  }
  let absManifest: string | undefined;
  if (input.manifestPath !== undefined) {
    absManifest = path.resolve(input.cwd, input.manifestPath);
    try {
      if (!fs.statSync(absManifest).isFile()) {
        input.writeErr(`Cannot read manifest file: ${input.manifestPath}`);
        return EXIT_CODE.UNREADABLE;
      }
    } catch {
      input.writeErr(`Cannot read manifest file: ${input.manifestPath}`);
      return EXIT_CODE.UNREADABLE;
    }
  }
  const absWriteManifest = input.writeManifestPath !== undefined ? path.resolve(input.cwd, input.writeManifestPath) : undefined;

  const dbPath = path.join(input.libraryDir, 'viewsesh.db');
  const store = core.LibraryStore.openReadOnly(dbPath);
  try {
    if (input.expectRoot !== undefined && hasIncompleteContentRoot(store)) {
      if (input.json) {
        const pay = { v: 1 as const, type: 'verify' as const, ok: false, incompleteRoot: true, statement: core.VERIFICATION_SCOPE_STATEMENT };
        input.stdout(serializeSafeJsonLine(pay));
      } else {
        input.writeErr('Cannot compare --expect-root: library content root is marked incomplete');
        input.stdout(formatTerminalText(`${core.VERIFICATION_SCOPE_STATEMENT}\n`));
      }
      return EXIT_CODE.INCOMPLETE_ROOT;
    }

    if (absWriteManifest !== undefined) core.exportLibraryManifest(store, absWriteManifest);
    const res = core.verifyLibrary(store, {
      ...(input.expectRoot !== undefined ? { expectRoot: input.expectRoot } : {}),
      ...(parsedHead !== undefined ? { expectLogHead: parsedHead } : {}),
      ...(absManifest !== undefined ? { externalManifestPath: absManifest } : {}),
    });
    const anchorStr = `${res.custodyAnchor.seq}:${res.custodyAnchor.entryHash}`;

    if (input.json) {
      const a = { v: 1 as const, type: 'verify' as const, ok: res.ok, contentRoot: res.contentRoot, custodyRoot: res.custodyRoot };
      const b = { custodyAnchor: anchorStr, custodyAnchorSeq: res.custodyAnchor.seq, custodyAnchorHash: res.custodyAnchor.entryHash };
      const c = { checkedFiles: res.checkedFiles, checkedRecords: res.checkedRecords, checkedCustodyEntries: res.checkedCustodyEntries };
      const d = { nativeBlobCounts: res.nativeBlobCounts, nativeBlobChecks: res.nativeBlobChecks, unassignedFiles: res.unassignedFiles };
      input.stdout(
        serializeSafeJsonLine({
          ...a,
          ...b,
          ...c,
          ...d,
          mismatches: res.mismatches,
          manifestWritten: absWriteManifest ?? null,
          summary: res.summary,
          statement: res.statement,
        }),
      );
    } else {
      const nb = res.nativeBlobCounts;
      const reportLines: string[] = [];
      if (input.report) {
        const host = os.hostname() || 'unknown';
        reportLines.push(
          'Algorithm: SHA-256',
          `Place: host=${host} library=${input.libraryDir}`,
          `Runtime: viewsesh ${input.version} (${input.buildHash}) on node/${process.versions.node}`,
          `Verified at: ${input.now().toISOString()}`,
        );
        for (const sf of store.listSourceFiles()) {
          let [actual, result] = ['unreadable', 'mismatch'];
          try {
            actual = core.hashBytes(store.rebuildSourceFile(sf.id));
            result = actual === sf.sha256 ? 'match' : 'mismatch';
          } catch {
            result = 'mismatch';
          }
          reportLines.push(`Source #${sf.id} (${sf.format}): algorithm=SHA-256 recorded=${sf.sha256} recomputed=${actual} Result: ${result}`);
        }
        for (const chk of res.nativeBlobChecks) {
          reportLines.push(
            chk.status === 'not-applicable'
              ? `Native hash [${chk.adapter}] (${chk.sourceId}): ${chk.hashKind} Result: not applicable`
              : `Native hash [${chk.adapter}] ${chk.locator} (${chk.sourceId}): algorithm=SHA-256 recorded=${chk.expectedHash} recomputed=${chk.actualHash} Result: ${chk.status}`,
          );
        }
        reportLines.push('Record the content root and custody anchor outside the machine to detect later changes.');
      }
      const lines = [
        res.summary,
        `Content root: ${res.contentRoot}`,
        `Custody anchor: ${anchorStr}`,
        `Custody root: ${res.custodyRoot}`,
        `Native hashes: ${nb.verified} verified, ${nb.failed} failed, ${nb.notApplicable} not applicable`,
        ...(absWriteManifest ? [`Manifest written: ${absWriteManifest}`] : []),
        ...reportLines,
        ...res.mismatches.map((m) => `Mismatch [${m.kind}] ${m.id}: ${m.detail}`),
        res.statement,
      ];
      input.stdout(formatTerminalText(`${lines.join('\n')}\n`));
    }
    return res.ok ? EXIT_CODE.OK : EXIT_CODE.FAILURE;
  } finally {
    store.close();
  }
}
