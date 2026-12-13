import fs from 'node:fs';
import path from 'node:path';
import { parseClaudeCodeJsonl, verifyClaudeApiBlobHash } from '../adapters/claude-code.ts';
import { verifyCursorSqliteBlobs } from '../adapters/cursor-cli.ts';
import { parseForeignSqliteInWorkerSync, type SqliteSourceSetBytes } from '../ingest/sqlite-worker.ts';
import type { LibraryStore, ManifestData, ManifestSessionVersion, RecordWithSourceRow } from '../store/index.ts';
import { canonicalJson, capSourceValue, hashBytes, hashCanonicalJson, hashRecordRow, SHA256_HEX_RE, toHex } from './hash.ts';

/** Verbatim scope statement required on every verification report and export (RFC-0002 REQ-PRV-027, PRV-5, D7141-038). */
export const VERIFICATION_SCOPE_STATEMENT =
  'viewsesh attests that these bytes match the hashes it recorded at ingest. That shows no change since ingest only when checked against a copy of those hashes kept outside the library. It attests nothing about the bytes before ingest, and does not check that a rendered page matches its data.';

type Ro<T> = Readonly<T>;
type Strs = readonly string[];
type Anchor = Ro<{ seq: number; entryHash: string }>;
type MismatchKind = 'source-file' | 'record' | 'custody' | 'manifest-root' | 'manifest-anchor' | 'manifest-file' | 'manifest-record' | 'native-blob';
type Roots = Ro<{ contentRoot: string; custodyRoot: string; unassignedFiles: Strs; fileHashes: Strs; recordRowHashes: Strs }>;
export type ExternalManifest = Ro<{ v: 1; custodyAnchor: Anchor }> & Roots;
export type VerifyLibraryOptions = Ro<{ expectRoot?: string; expectLogHead?: Anchor; externalManifest?: ExternalManifest; externalManifestPath?: string }>;
export type VerifyMismatch = Ro<{ kind: MismatchKind; id: string; detail: string }>;
export type NativeBlobStatus = 'verified' | 'failed' | 'not-applicable';
type NB1 = Ro<{ adapter: string; hashKind: string; sourceId: string; locator: string }>;
export type NativeBlobCheck = NB1 & Ro<{ expectedHash: string; actualHash: string; status: NativeBlobStatus }>;
export type NativeBlobCounts = Ro<{ verified: number; failed: number; notApplicable: number }>;
type VR1 = Ro<{ ok: boolean; contentRoot: string; custodyRoot: string; custodyAnchor: Anchor; unassignedFiles: Strs; checkedFiles: number }>;
type VR2 = Ro<{ checkedRecords: number; checkedCustodyEntries: number; nativeBlobChecks: readonly NativeBlobCheck[]; nativeBlobCounts: NativeBlobCounts }>;
export type VerifyLibraryResult = VR1 & VR2 & Ro<{ mismatches: readonly VerifyMismatch[]; statement: string; summary: string }>;

const cmpLex = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const errText = (e: unknown): string => (e instanceof Error ? e.message : String(e));
const push = <K, V>(m: Map<K, V[]>, k: K, v: V) => m.set(k, [...(m.get(k) ?? []), v]);
const addSet = (m: Map<bigint, Set<bigint>>, k: bigint, v: bigint) => m.set(k, (m.get(k) ?? new Set()).add(v));
const sort0 = <V>(m: Map<string, V>): [string, V][] => [...m.entries()].sort((a, b) => cmpLex(a[0], b[0]));

function computeLibraryRoots(store: LibraryStore, anchor: Anchor, data: ManifestData = store.listManifestData()): Roots {
  const [allFiles, allRecs] = [store.listSourceFiles(), store.listAllRecords()];
  const [allRels, allObs] = [store.listVersionRelations(), store.listObservations()];
  const [bySess, recsByVer, sessObs] = [new Map<bigint, ManifestSessionVersion[]>(), new Map<bigint, string[]>(), new Map<bigint, string[]>()];
  const [verToSess, fileToSess, recToSess] = [new Map<bigint, bigint>(), new Map<bigint, Set<bigint>>(), new Map<bigint, bigint>()];
  const memBySet = new Map<bigint, (typeof data.setMembers)[number][]>();
  for (const m of data.setMembers) push(memBySet, m.setId, m);
  for (const sv of data.sessionVersions) {
    [push(bySess, sv.sessionId, sv), verToSess.set(sv.versionId, sv.sessionId)];
    if (sv.fileId !== null) addSet(fileToSess, sv.fileId, sv.sessionId);
    if (sv.setId !== null) for (const m of memBySet.get(sv.setId) ?? []) addSet(fileToSess, m.fileId, sv.sessionId);
  }
  for (const r of allRecs) {
    push(recsByVer, r.versionId, r.rowHash);
    const sid = verToSess.get(r.versionId);
    if (sid !== undefined) recToSess.set(r.id, sid);
  }
  const libObs: string[] = [];
  for (const o of allObs) {
    const rSids = o.recordIds.map((rid) => recToSess.get(rid)).filter((s): s is bigint => s !== undefined);
    const sids = new Set<bigint>([...rSids, ...o.fileIds.flatMap((fid) => [...(fileToSess.get(fid) ?? [])])]);
    if (sids.size === 1) push(sessObs, [...sids][0], o.rowHash);
    else libObs.push(o.rowHash);
  }
  const sessionRoots = [...bySess].map(([sid, svs]) => {
    const [fMap, sMap, trMap] = [new Map<string, string>(), new Map<string, [string, string][]>(), new Map<string, ManifestSessionVersion[]>()];
    for (const sv of svs) {
      push(trMap, sv.identity, sv);
      if (sv.fileSha256 !== null) fMap.set(sv.fileSha256, String(sv.fileSize ?? 0));
      if (sv.setId !== null && sv.setHash !== null) {
        const mems = memBySet.get(sv.setId) ?? [];
        const pairs: [string, string][] = mems.map((m) => [m.role, m.sha256]);
        sMap.set(sv.setHash, pairs);
        for (const m of mems) fMap.set(m.sha256, String(m.size));
      }
    }
    const [files, sets] = [sort0(fMap).map(([hash, size]) => ({ hash, size })), sort0(sMap).map(([hash, members]) => ({ hash, members }))];
    const vObj = (v: ManifestSessionVersion) => ({
      key: v.fileSha256 ? { file: v.fileSha256 } : { set: v.setHash as string },
      records: recsByVer.get(v.versionId) ?? [],
    });
    const transcripts = sort0(trMap).map(([identity, vs]) => ({ identity, versions: vs.map(vObj) }));
    const relations = allRels
      .filter((r) => verToSess.get(r.a) === sid && verToSess.get(r.b) === sid)
      .map((r) => r.rowHash)
      .sort(cmpLex);
    return hashCanonicalJson({ files, sets, transcripts, relations, observations: (sessObs.get(sid) ?? []).sort(cmpLex) });
  });
  const contentRoot = hashCanonicalJson({ sessions: sessionRoots.sort(cmpLex), unassigned_files: data.unassignedFiles, observations: libObs.sort(cmpLex) });
  const c1 = { anchor: { seq: anchor.seq, entry_hash: anchor.entryHash }, acquisitions: data.acquisitionHashes, reparses: [] };
  const custodyRoot = hashCanonicalJson({ ...c1, occurrences: data.occurrenceHashes, record_acquisitions: [] });
  const [fileHashes, recordRowHashes] = [allFiles.map((f) => f.sha256).sort(cmpLex), allRecs.map((r) => r.rowHash).sort(cmpLex)];
  return { contentRoot, custodyRoot, unassignedFiles: [...data.unassignedFiles], fileHashes, recordRowHashes };
}

function recomputeRecordHash(r: RecordWithSourceRow): string {
  const source = r.fileSha256 !== null ? { file: r.fileSha256 } : { set: r.setHash as string };
  const [locator, uninterpreted] = [JSON.parse(r.locator) as Record<string, string | number>, JSON.parse(r.uninterpreted) as (readonly [string, string])[]];
  const nk = r.naturalKey;
  const natural_key = nk !== null ? (Buffer.byteLength(nk, 'utf8') === 64 && SHA256_HEX_RE.test(nk) ? nk : capSourceValue(nk)) : null;
  const f1 = { v: 1 as const, source, locator, seq: r.seq, record: r.recordSha256, kind: r.kind, role: r.role, natural_key };
  const f2 = { ts_raw: r.tsRaw !== null ? toHex(r.tsRaw) : null, ts_utc: r.tsUtc, ts_precision: r.tsPrecision, ts_zone_source: r.tsZoneSource };
  const f3 = { ts_source: r.tsSource, harness_version: r.harnessVersion !== null ? toHex(r.harnessVersion) : null, adapter: r.adapter };
  return hashRecordRow({ ...f1, ...f2, ...f3, adapter_version: r.adapterVersion, uninterpreted });
}

/** Exports a deterministic offline RFC-0002 library manifest for external storage outside the library (RFC-0002 REQ-PRV-022, REQ-PRV-024, REQ-PRV-071, REQ-DED-008, P7).
 * @pre `store` is open; optional `outPath` is writable. @post Computes `contentRoot`, `custodyRoot`, `unassignedFiles`, and `custodyAnchor` without mutating `store`, optionally writes canonical JSON to `outPath`. @undefinedBehaviour Throws if `store` is closed or `outPath` fails. */
export function exportLibraryManifest(store: LibraryStore, outPath?: string): ExternalManifest {
  const c = store.verifyCustodyChain();
  const custodyAnchor = { seq: c.headSeq, entryHash: c.headHash };
  const manifest: ExternalManifest = { v: 1, ...computeLibraryRoots(store, custodyAnchor), custodyAnchor };
  if (outPath !== undefined) [fs.mkdirSync(path.dirname(outPath), { recursive: true }), fs.writeFileSync(outPath, `${canonicalJson(manifest)}\n`, 'utf8')];
  return manifest;
}

function verifyNativeBlobs(
  store: LibraryStore,
  data: ManifestData,
  records: readonly RecordWithSourceRow[],
  add: (kind: MismatchKind, id: string, detail: string) => void,
): { checks: NativeBlobCheck[]; counts: NativeBlobCounts } {
  const checks: NativeBlobCheck[] = [];
  const [recsByVer, memBySet] = [new Map<bigint, RecordWithSourceRow[]>(), new Map<bigint, (typeof data.setMembers)[number][]>()];
  for (const r of records) push(recsByVer, r.versionId, r);
  for (const m of data.setMembers) push(memBySet, m.setId, m);
  const rec = (adapter: string, hashKind: string, sourceId: string, locator: string, expectedHash: string, actualHash: string, status: NativeBlobStatus) =>
    checks.push({ adapter, hashKind, sourceId, locator, expectedHash, actualHash, status });
  for (const sv of data.sessionVersions) {
    const vRecs = recsByVer.get(sv.versionId) ?? [];
    const adapters = [...new Set(vRecs.map((r) => r.adapter))].sort(cmpLex);
    const sid = sv.fileSha256 ?? sv.setHash ?? String(sv.versionId);
    for (const adapter of adapters) {
      if (adapter === 'claude-code') {
        const blobRecs = vRecs.filter((r) => r.adapter === 'claude-code' && r.kind === 'api-request-blob').sort((a, b) => a.seq - b.seq);
        if (sv.fileId === null || sv.fileSha256 === null || blobRecs.length === 0) {
          rec('claude-code', 'api-request-blob.hash', sid, 'none', '', '', 'not-applicable');
          continue;
        }
        try {
          const parsed = parseClaudeCodeJsonl(store.rebuildSourceFile(sv.fileId));
          const byLine = new Map(parsed.records.map((pr) => [pr.lineNo, pr]));
          for (const br of blobRecs) {
            const pr = byLine.get(br.seq);
            const loc = `line:${br.seq}`;
            if (pr && pr.kind === 'api-request-blob') {
              const v = verifyClaudeApiBlobHash(pr);
              rec('claude-code', 'api-request-blob.hash', sv.fileSha256, loc, v.expectedHash, v.actualHash, v.status);
              if (v.status === 'failed')
                add('native-blob', `${sv.fileSha256}:${loc}`, `claude-code api-request-blob hash mismatch: expected ${v.expectedHash}, got ${v.actualHash}`);
            } else {
              rec('claude-code', 'api-request-blob.hash', sv.fileSha256, loc, '', '', 'failed');
              add('native-blob', `${sv.fileSha256}:${loc}`, 'claude-code api-request-blob line could not be parsed from stored bytes');
            }
          }
        } catch (err) {
          for (const br of blobRecs) {
            rec('claude-code', 'api-request-blob.hash', sv.fileSha256, `line:${br.seq}`, '', '', 'failed');
            add('native-blob', `${sv.fileSha256}:line:${br.seq}`, `claude-code source rebuild failed: ${errText(err)}`);
          }
        }
      } else if (adapter === 'cursor-cli') {
        if (sv.setId === null || sv.setHash === null) {
          rec('cursor-cli', 'blobs.id', sid, 'none', '', '', 'not-applicable');
          continue;
        }
        try {
          const rawSet: { db?: Uint8Array; wal?: Uint8Array; shm?: Uint8Array; journal?: Uint8Array } = {};
          for (const m of memBySet.get(sv.setId) ?? []) {
            if (m.role === 'db' || m.role === 'wal' || m.role === 'shm' || m.role === 'journal') rawSet[m.role] = store.rebuildSourceFile(m.fileId);
          }
          if (!rawSet.db) {
            rec('cursor-cli', 'blobs.id', sv.setHash, 'sqlite-set', '', '', 'failed');
            add('native-blob', sv.setHash, 'cursor-cli SQLite set missing db member');
            continue;
          }
          const wRes = parseForeignSqliteInWorkerSync(rawSet as SqliteSourceSetBytes);
          if (!wRes.ok) {
            rec('cursor-cli', 'blobs.id', sv.setHash, 'sqlite-set', '', '', 'failed');
            add('native-blob', sv.setHash, `cursor-cli SQLite set verification failed (${wRes.reason}): ${wRes.detail}`);
            continue;
          }
          const blobs = verifyCursorSqliteBlobs(wRes);
          if (blobs.length === 0) rec('cursor-cli', 'blobs.id', sv.setHash, 'none', '', '', 'not-applicable');
          for (const b of blobs) {
            const hashKind = b.table === 'blobs' ? 'blobs.id' : 'cursorDiskKV.agentKv:blob';
            const loc = `${b.table}:${b.key}`;
            rec('cursor-cli', hashKind, sv.setHash, loc, b.expectedHash, b.actualHash, b.status);
            if (b.status === 'failed')
              add('native-blob', `${sv.setHash}:${loc}`, `cursor-cli ${b.table} blob hash mismatch: expected ${b.expectedHash}, got ${b.actualHash}`);
          }
        } catch (err) {
          rec('cursor-cli', 'blobs.id', sv.setHash, 'sqlite-set', '', '', 'failed');
          add('native-blob', sv.setHash, `cursor-cli source rebuild failed: ${errText(err)}`);
        }
      } else {
        rec(adapter, 'none', sid, 'none', '', '', 'not-applicable');
      }
    }
  }
  const counts: NativeBlobCounts = {
    verified: checks.filter((c) => c.status === 'verified').length,
    failed: checks.filter((c) => c.status === 'failed').length,
    notApplicable: checks.filter((c) => c.status === 'not-applicable').length,
  };
  return { checks, counts };
}

/** Verifies an open library offline by rebuilding stored source files, recomputing record hashes via `hashRecordRow`, verifying `custody_log`, checking adapter harness-native blob hashes, and checking optional external manifests/roots (RFC-0002 REQ-STO-011, REQ-PRV-015, REQ-PRV-021..028, REQ-PRV-071, REQ-PRV-083, REQ-PRV-084; RFC-0003 REQ-ING-016, REQ-ING-017; PRV-1..5, P6..P8).
 * @pre `store` is open; optional `externalManifestPath` names a manifest file.
 * @post Leaves `store` unmodified, checks Claude Code `api-request-blob` and Cursor CLI `blobs`/`cursorDiskKV` native SHA-256 hashes, reports all mismatches and `nativeBlobChecks`/`nativeBlobCounts`, and emits the verbatim `REQ-PRV-027` scope statement.
 * @undefinedBehaviour Records corrupt blobs, tampered native hashes, tampered row hashes, broken chains, or bad manifests in `mismatches` with `ok: false`. */
export function verifyLibrary(store: LibraryStore, options?: VerifyLibraryOptions): VerifyLibraryResult {
  const mismatches: VerifyMismatch[] = [];
  const add = (kind: MismatchKind, id: string, detail: string) => mismatches.push({ kind, id, detail });
  const run = (kind: MismatchKind, id: string, fn: () => string | null) => {
    try {
      const d = fn();
      if (d !== null) add(kind, id, d);
    } catch (err) {
      add(kind, id, errText(err));
    }
  };
  const [sourceFiles, records, manifestData] = [store.listSourceFiles(), store.listAllRecords(), store.listManifestData()];
  for (const f of sourceFiles)
    run('source-file', String(f.id), () => {
      const b = store.rebuildSourceFile(f.id);
      return hashBytes(b) !== f.sha256 || b.byteLength !== f.size ? `rebuilt (${b.byteLength} B) != ingest ${f.sha256} (${f.size} B)` : null;
    });
  for (const r of records) run('record', String(r.id), () => (recomputeRecordHash(r) !== r.rowHash ? `row hash differs from stored ${r.rowHash}` : null));
  const { checks: nativeBlobChecks, counts: nativeBlobCounts } = verifyNativeBlobs(store, manifestData, records, add);
  const custody = store.verifyCustodyChain(options?.expectLogHead);
  if (!custody.ok) add('custody', String(custody.headSeq), custody.error ?? 'custody chain mismatch');
  const custodyAnchor = { seq: custody.headSeq, entryHash: custody.headHash };
  const { contentRoot, custodyRoot, unassignedFiles, fileHashes, recordRowHashes } = computeLibraryRoots(store, custodyAnchor, manifestData);
  if (options?.expectRoot !== undefined && options.expectRoot !== contentRoot) add('manifest-root', contentRoot, `expected ${options.expectRoot}`);
  let manifest = options?.externalManifest;
  const mp = options?.externalManifestPath;
  if (manifest === undefined && mp !== undefined)
    run('manifest-root', mp, () => {
      manifest = JSON.parse(fs.readFileSync(mp, 'utf8')) as ExternalManifest;
      return null;
    });
  if (manifest !== undefined) {
    if (manifest.contentRoot !== contentRoot) add('manifest-root', contentRoot, `content root ${contentRoot} differs from ${manifest.contentRoot}`);
    if (manifest.custodyRoot !== custodyRoot) add('manifest-anchor', custodyRoot, `custody root ${custodyRoot} differs from ${manifest.custodyRoot}`);
    const ac = store.verifyCustodyChain(manifest.custodyAnchor);
    if (!ac.ok) add('manifest-anchor', `${manifest.custodyAnchor.seq}:${manifest.custodyAnchor.entryHash}`, ac.error ?? 'anchor mismatch');
    const lists = [
      ['manifest-file', manifest.fileHashes, fileHashes],
      ['manifest-record', manifest.recordRowHashes, recordRowHashes],
    ] as const;
    for (const [k, exp, act] of lists) {
      const [eS, aS] = [new Set(exp), new Set(act)];
      for (const h of eS) if (!aS.has(h)) add(k, h, `expected hash missing: ${h}`);
      for (const h of aS) if (!eS.has(h)) add(k, h, `unexpected hash present: ${h}`);
    }
  }
  const [ok, counts] = [
    mismatches.length === 0,
    `${sourceFiles.length} stored file(s), ${records.length} record(s), ${custody.count} custody entry/entries, and ${nativeBlobChecks.length} native hash check(s)`,
  ];
  const summary = ok ? `Verified ${counts}: stored bytes match ingest hashes.` : `Verification found ${mismatches.length} mismatch(es) across ${counts}.`;
  const r1 = { ok, contentRoot, custodyRoot, custodyAnchor, unassignedFiles, checkedFiles: sourceFiles.length, checkedRecords: records.length };
  const r2 = { checkedCustodyEntries: custody.count, nativeBlobChecks, nativeBlobCounts };
  return { ...r1, ...r2, mismatches, statement: VERIFICATION_SCOPE_STATEMENT, summary };
}
