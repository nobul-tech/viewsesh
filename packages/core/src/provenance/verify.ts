import fs from 'node:fs';
import path from 'node:path';
import type { LibraryStore, RecordWithSourceRow } from '../store/index.ts';
import { canonicalJson, capSourceValue, hashBytes, hashCanonicalJson, hashRecordRow, SHA256_HEX_RE, toHex } from './hash.ts';

/** Verbatim scope statement required on every verification report and export (RFC-0002 REQ-PRV-027, PRV-5, D7141-038). */
export const VERIFICATION_SCOPE_STATEMENT =
  'viewsesh attests that these bytes match the hashes it recorded at ingest. ' +
  'That shows no change since ingest only when checked against a copy of those hashes kept outside the library. ' +
  'It attests nothing about the bytes before ingest, and does not check that a rendered page matches its data.';

type Ro<T> = Readonly<T>;
type Anchor = Ro<{ seq: number; entryHash: string }>;
type MismatchKind = 'source-file' | 'record' | 'custody' | 'manifest-root' | 'manifest-anchor' | 'manifest-file' | 'manifest-record';
export type ExternalManifest = Ro<{ v: 1; contentRoot: string; custodyAnchor: Anchor; fileHashes: readonly string[]; recordRowHashes: readonly string[] }>;
export type VerifyLibraryOptions = Ro<{ expectRoot?: string; expectLogHead?: Anchor; externalManifest?: ExternalManifest; externalManifestPath?: string }>;
export type VerifyMismatch = Ro<{ kind: MismatchKind; id: string; detail: string }>;
type VR1 = Ro<{ ok: boolean; contentRoot: string; custodyAnchor: Anchor; checkedFiles: number; checkedRecords: number; checkedCustodyEntries: number }>;
export type VerifyLibraryResult = VR1 & Ro<{ mismatches: readonly VerifyMismatch[]; statement: string; summary: string }>;

const cmpLex = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const errText = (e: unknown): string => (e instanceof Error ? e.message : String(e));

function computeLibraryContent(store: LibraryStore): { contentRoot: string; fileHashes: string[]; recordRowHashes: string[] } {
  const files = store.listSourceFiles().map((f) => ({ hash: f.sha256, size: String(f.size) }));
  files.sort((a, b) => cmpLex(a.hash, b.hash));
  const recordRowHashes = store.listAllRecords().map((r) => r.rowHash);
  const relations = store.listVersionRelations().map((r) => r.rowHash);
  const observations = store.listObservations().map((o) => o.rowHash);
  for (const a of [recordRowHashes, relations, observations]) a.sort(cmpLex);
  const contentRoot = hashCanonicalJson({ v: 1, files, records: recordRowHashes, relations, observations });
  return { contentRoot, fileHashes: files.map((f) => f.hash), recordRowHashes };
}

function recomputeRecordHash(r: RecordWithSourceRow): string {
  const source = r.fileSha256 !== null ? { file: r.fileSha256 } : { set: r.setHash as string };
  const [locator, uninterpreted] = [JSON.parse(r.locator) as Record<string, string | number>, JSON.parse(r.uninterpreted) as (readonly [string, string])[]];
  const capped = r.naturalKey !== null && Buffer.byteLength(r.naturalKey, 'utf8') === 64 && SHA256_HEX_RE.test(r.naturalKey);
  const natural_key = r.naturalKey !== null ? (capped ? r.naturalKey : capSourceValue(r.naturalKey)) : null;
  const f1 = { v: 1 as const, source, locator, seq: r.seq, record: r.recordSha256, kind: r.kind, role: r.role, natural_key };
  const f2 = { ts_raw: r.tsRaw !== null ? toHex(r.tsRaw) : null, ts_utc: r.tsUtc, ts_precision: r.tsPrecision, ts_zone_source: r.tsZoneSource };
  const f3 = { ts_source: r.tsSource, harness_version: r.harnessVersion !== null ? toHex(r.harnessVersion) : null, adapter: r.adapter };
  return hashRecordRow({ ...f1, ...f2, ...f3, adapter_version: r.adapterVersion, uninterpreted });
}

function diffHashLists(kind: 'manifest-file' | 'manifest-record', expected: readonly string[], actual: readonly string[], out: VerifyMismatch[]): void {
  const [expSet, actSet] = [new Set(expected), new Set(actual)];
  for (const h of expSet) if (!actSet.has(h)) out.push({ kind, id: h, detail: `expected hash missing from library: ${h}` });
  for (const h of actSet) if (!expSet.has(h)) out.push({ kind, id: h, detail: `unexpected hash present in library: ${h}` });
}

/** Exports a deterministic offline integrity manifest (`contentRoot`, `custodyAnchor`, sorted file and record hashes) for external storage outside the library (RFC-0002 REQ-PRV-022, REQ-PRV-024, REQ-PRV-071, P7).
 * @pre `store` is an open `LibraryStore`; optional `outPath` is a writable path outside the library directory.
 * @post Computes the order-independent `contentRoot` and current `custodyAnchor` without mutating `store`, optionally writes canonical JSON to `outPath`, and returns the `ExternalManifest`.
 * @undefinedBehaviour Throws if `store` is closed or `outPath` cannot be written. */
export function exportLibraryManifest(store: LibraryStore, outPath?: string): ExternalManifest {
  const { contentRoot, fileHashes, recordRowHashes } = computeLibraryContent(store);
  const custody = store.verifyCustodyChain();
  const manifest: ExternalManifest = { v: 1, contentRoot, custodyAnchor: { seq: custody.headSeq, entryHash: custody.headHash }, fileHashes, recordRowHashes };
  if (outPath !== undefined) {
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, `${canonicalJson(manifest)}\n`, 'utf8');
  }
  return manifest;
}

/** Verifies an open library offline by rebuilding every stored source file byte-for-byte, recomputing every record row hash via `hashRecordRow`, verifying the full `custody_log` chain, and checking optional external manifest or expected root/anchor values (RFC-0002 REQ-STO-011, REQ-PRV-015, REQ-PRV-021..024, REQ-PRV-027, REQ-PRV-071, REQ-PRV-083, REQ-PRV-084; PRV-1..PRV-5, P6, P7, P8).
 * @pre `store` is an open `LibraryStore`; any `options.externalManifestPath` points to a readable JSON file exported by `exportLibraryManifest`.
 * @post Leaves `store` unmodified, checks all stored files, records, and custody entries, returns every mismatch, and emits the verbatim `REQ-PRV-027` scope statement with phrasing strictly about bytes matching ingest hashes.
 * @undefinedBehaviour Records corrupt blobs, mismatched record hashes, broken custody chains, or unreadable/mismatched external manifests in `mismatches` with `ok: false` rather than claiming verification passed. */
export function verifyLibrary(store: LibraryStore, options?: VerifyLibraryOptions): VerifyLibraryResult {
  const mismatches: VerifyMismatch[] = [];
  const add = (kind: MismatchKind, id: string, detail: string) => mismatches.push({ kind, id, detail });
  const sourceFiles = store.listSourceFiles();
  for (const f of sourceFiles) {
    try {
      const rebuilt = store.rebuildSourceFile(f.id);
      const actual = hashBytes(rebuilt);
      if (actual !== f.sha256 || rebuilt.byteLength !== f.size)
        add('source-file', String(f.id), `rebuilt bytes hash ${actual} (${rebuilt.byteLength} B) differs from ingest hash ${f.sha256} (${f.size} B)`);
    } catch (err) {
      add('source-file', String(f.id), errText(err));
    }
  }
  const records = store.listAllRecords();
  for (const r of records) {
    try {
      const recomputed = recomputeRecordHash(r);
      if (recomputed !== r.rowHash) add('record', String(r.id), `recomputed row hash ${recomputed} differs from stored ${r.rowHash}`);
    } catch (err) {
      add('record', String(r.id), errText(err));
    }
  }
  const custody = store.verifyCustodyChain(options?.expectLogHead);
  if (!custody.ok) add('custody', String(custody.headSeq), custody.error ?? 'custody chain mismatch');
  const { contentRoot, fileHashes, recordRowHashes } = computeLibraryContent(store);
  if (options?.expectRoot !== undefined && options.expectRoot !== contentRoot)
    add('manifest-root', contentRoot, `content root ${contentRoot} differs from expected ${options.expectRoot}`);
  let manifest = options?.externalManifest;
  if (manifest === undefined && options?.externalManifestPath !== undefined) {
    try {
      manifest = JSON.parse(fs.readFileSync(options.externalManifestPath, 'utf8')) as ExternalManifest;
    } catch (err) {
      add('manifest-root', options.externalManifestPath, errText(err));
    }
  }
  if (manifest !== undefined) {
    if (manifest.contentRoot !== contentRoot)
      add('manifest-root', contentRoot, `content root ${contentRoot} differs from external manifest ${manifest.contentRoot}`);
    const anchorCheck = store.verifyCustodyChain(manifest.custodyAnchor);
    if (!anchorCheck.ok) add('manifest-anchor', `${manifest.custodyAnchor.seq}:${manifest.custodyAnchor.entryHash}`, anchorCheck.error ?? 'anchor mismatch');
    diffHashLists('manifest-file', manifest.fileHashes, fileHashes, mismatches);
    diffHashLists('manifest-record', manifest.recordRowHashes, recordRowHashes, mismatches);
  }
  const ok = mismatches.length === 0;
  const summary = ok
    ? `Verified ${sourceFiles.length} stored file(s), ${records.length} record row hash(es), and ${custody.count} custody entry/entries: stored bytes match ingest hashes.`
    : `Verification found ${mismatches.length} mismatch(es) across ${sourceFiles.length} stored file(s), ${records.length} record(s), and ${custody.count} custody entry/entries.`;
  const r1 = { ok, contentRoot, custodyAnchor: { seq: custody.headSeq, entryHash: custody.headHash }, checkedFiles: sourceFiles.length };
  return { ...r1, checkedRecords: records.length, checkedCustodyEntries: custody.count, mismatches, statement: VERIFICATION_SCOPE_STATEMENT, summary };
}
