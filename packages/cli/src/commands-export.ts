// CLI `export` subcommand delegating strictly to `@viewsesh/core` `exportSessions` (RFC-0009 REQ-EXP-203..222, REQ-EXP-226, REQ-SEC-250..256, REQ-SEC-258..265; CLI-1..6).

import fs from 'node:fs';
import path from 'node:path';
import * as core from '@viewsesh/core';
import {
  computeSessionContentRoots,
  extractRecordText,
  indexSessionManifest,
  isSqliteLockError,
  listLibrarySessions,
  readPreReparseSessionRoots,
  readStoredRecordBytes,
  resolveSessionSelector,
} from './library.ts';
import { EXIT_CODE, type ExitCode, serializeSafeJsonLine } from './output.ts';

type Ro<T> = Readonly<T>;
const UTF8_ENC = new TextEncoder();
const UTF8_DEC = new TextDecoder('utf-8', { fatal: false });
const SLEEP_ARR = new Int32Array(new SharedArrayBuffer(4));

type ExportIn1 = Ro<{ libraryDir: string; cwd: string; platform: core.Platform; format: core.ExportFormat; selectors: readonly string[]; outDir: string }>;
type ExportIn2 = Ro<{ shownVersions: readonly string[]; fullRecords: boolean; zone: string; waitSeconds: number; json: boolean }>;
type ExportIn3 = Ro<{
  context: core.CustodyRuntimeContext;
  now: () => Date;
  stdout: (text: string) => void;
  writeErr: (msg: string) => void;
  fsOps?: core.ExportFsOps;
  onFailureLog?: core.ExportOptions['onFailureLog'];
}>;
export type ExportCommandInput = ExportIn1 & ExportIn2 & ExportIn3;

/** Validates and parses `--shown-version <identity>=<hex-prefix>` arguments (REQ-EXP-221, REQ-CLI-021).
 * @pre `specs` holds raw `--shown-version` values. @post Returns `{ ok: true, map }` for valid unique specs or `{ ok: false, message }` on syntax/duplicate errors. @undefinedBehaviour None. */
export function parseShownVersionSpecs(specs: readonly string[]): Ro<{ ok: true; map: Map<string, string> }> | Ro<{ ok: false; message: string }> {
  const map = new Map<string, string>();
  for (const raw of specs) {
    const eq = raw.indexOf('=');
    const [identity, prefix] = [eq > 0 ? raw.slice(0, eq) : '', eq > 0 ? raw.slice(eq + 1).toLowerCase() : ''];
    if (!identity || !prefix || !/^[0-9a-f]{4,64}$/.test(prefix)) {
      return { ok: false, message: `Invalid --shown-version value (expected <identity>=<hex-prefix>): ${raw}` };
    }
    if (map.has(identity)) return { ok: false, message: `Duplicate --shown-version for transcript: ${identity}` };
    map.set(identity, prefix);
  }
  return { ok: true, map };
}

function isValidIanaZone(zone: string): boolean {
  if (!zone) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

async function runWithLockWaitAsync<T>(waitSeconds: number, fn: () => Promise<T>): Promise<T> {
  const deadline = Date.now() + Math.max(0, Math.round(waitSeconds * 1000));
  for (;;) {
    try {
      return await fn();
    } catch (err) {
      if (!isSqliteLockError(err) || Date.now() >= deadline) throw err;
      Atomics.wait(SLEEP_ARR, 0, 0, Math.min(25, Math.max(1, deadline - Date.now())));
    }
  }
}

function buildExportSessionsFromLibrary(
  libraryDir: string,
  selectors: readonly string[],
  shownSpecs: ReadonlyMap<string, string>,
): Ro<{ ok: true; sessions: core.ExportSessionInput[]; secretCounts: Record<string, number>; secretTotal: number }> | Ro<{ ok: false; message: string }> {
  const dbPath = path.join(libraryDir, 'viewsesh.db');
  const listed = listLibrarySessions(libraryDir);
  const ro = core.LibraryStore.openReadOnly(dbPath);
  try {
    const [roots, preRoots] = [computeSessionContentRoots(ro), readPreReparseSessionRoots(ro)];
    const chosenIds = new Set<string>();
    const chosen: (typeof listed)[number][] = [];
    for (const sel of selectors) {
      const r = resolveSessionSelector(listed, roots, sel, preRoots);
      if (r.kind === 'not-found') return { ok: false, message: `Session not found: ${sel}` };
      if (r.kind === 'ambiguous') return { ok: false, message: `Session selector is ambiguous (${r.matches.length} matches): ${sel}` };
      if (chosenIds.has(r.session.id)) return { ok: false, message: `Duplicate session selector: ${sel}` };
      chosenIds.add(r.session.id);
      chosen.push(r.session);
    }

    const { data: manifestData, allRels, memBySet, sessObs } = indexSessionManifest(ro);
    const custodyEntries = ro.queryReadOnly('SELECT entry_json AS ej FROM custody_log ORDER BY seq ASC').map((row) => {
      try {
        return JSON.parse(String(row.ej)) as Record<string, unknown>;
      } catch {
        return {};
      }
    });

    const firstAcq = new Map<bigint, { utc: string; id: bigint }>();
    const acqSql =
      'SELECT v.id AS vid, MIN(a.started_utc) AS utc, MIN(a.id) AS aid FROM version v LEFT JOIN occurrence o ON (o.file_id = v.file_id OR o.set_id = v.set_id) LEFT JOIN acquisition a ON a.id = o.acquisition_id GROUP BY v.id';
    for (const row of ro.queryReadOnly(acqSql, [], true)) {
      firstAcq.set(row.vid as bigint, { utc: typeof row.utc === 'string' ? row.utc : '\uffff', id: (row.aid as bigint | null) ?? 9007199254740991n });
    }
    const [matchedShown, secretCounts, outSessions] = [new Set<string>(), {} as Record<string, number>, [] as core.ExportSessionInput[]];
    let secretTotal = 0;

    for (const sess of chosen) {
      const [sid, byTr] = [BigInt(sess.id), new Map<string, typeof manifestData.sessionVersions>()];
      for (const sv of manifestData.sessionVersions) if (sv.sessionId === sid) byTr.set(sv.identity, [...(byTr.get(sv.identity) ?? []), sv]);
      const [filesMap, setsMap, verIds, transcripts] = [
        new Map<string, string>(),
        new Map<string, [string, string][]>(),
        new Set<bigint>(),
        [] as core.ExportTranscriptInput[],
      ];

      for (const [identity, rawVersions] of byTr) {
        const versions = [...rawVersions].sort((a, b) => (a.versionId < b.versionId ? -1 : a.versionId > b.versionId ? 1 : 0));
        const specPfx = shownSpecs.get(identity);
        const vIdSet = new Set(versions.map((v) => v.versionId));
        const extended = new Set(allRels.filter((r) => r.kind === 'extends' && vIdSet.has(r.a) && vIdSet.has(r.b)).map((r) => r.a));
        const terms = versions.map((v, idx) => ({ v, idx })).filter((x) => !extended.has(x.v.versionId));
        const pool = terms.length > 0 ? terms : versions.map((v, idx) => ({ v, idx }));
        pool.sort((x, y) => {
          const [ax, ay] = [firstAcq.get(x.v.versionId), firstAcq.get(y.v.versionId)];
          if (ax && ay && ax.utc !== ay.utc) return ax.utc < ay.utc ? -1 : 1;
          if (ax && ay && ax.id !== ay.id) return ax.id < ay.id ? -1 : 1;
          return x.v.versionId < y.v.versionId ? -1 : 1;
        });
        let pickedIdx = pool[0]?.idx ?? 0;
        if (specPfx !== undefined) {
          const hits = versions.map((v, idx) => ({ idx, key: (v.fileSha256 ?? v.setHash ?? '').toLowerCase() })).filter((x) => x.key.startsWith(specPfx));
          if (hits.length !== 1) return { ok: false, message: `Version key prefix "${specPfx}" for "${identity}" matched ${hits.length} versions` };
          pickedIdx = hits[0]?.idx ?? 0;
          matchedShown.add(identity);
        }
        const picked = versions[pickedIdx];
        if (!picked) continue;
        verIds.add(picked.versionId);
        if (picked.fileSha256 !== null) filesMap.set(picked.fileSha256, String(picked.fileSize ?? 0));
        if (picked.setId !== null && picked.setHash !== null) {
          const mems = memBySet.get(picked.setId) ?? [];
          setsMap.set(
            picked.setHash,
            mems.map((m) => [m.role, m.sha256]),
          );
          for (const m of mems) filesMap.set(m.sha256, String(m.size));
        }

        const dbRecs = ro.getRecordsByVersion(picked.versionId);
        const expRecs: core.ExportRecordInput[] = dbRecs.map((r) => {
          const rq = { locatorKind: r.locatorKind, locator: r.locator, seq: r.seq, fileId: picked.fileId, recordSha256: r.recordSha256 };
          const { lineBytes } = readStoredRecordBytes(ro, rq);
          const scan = core.scanSecrets(UTF8_DEC.decode(lineBytes));
          for (const [k, n] of Object.entries(scan.counts)) [secretCounts[k], secretTotal] = [(secretCounts[k] ?? 0) + n, secretTotal + n];
          const contentText = extractRecordText(lineBytes);
          const [locator, metaObj] = [JSON.parse(r.locator) as Record<string, string | number>, JSON.parse(r.meta) as Record<string, unknown>];
          const model = typeof metaObj.model === 'string' ? metaObj.model : null;
          const base = { seq: r.seq, locator, rowHash: r.rowHash, recordSha256: r.recordSha256, kind: r.kind, role: r.role, model };
          const tm = { tsRaw: r.tsRaw, tsUtc: r.tsUtc, tsPrecision: r.tsPrecision, tsZoneSource: r.tsZoneSource, tsSource: r.tsSource };
          const cLen = UTF8_ENC.encode(contentText).byteLength;
          return { ...base, ...tm, bytes: lineBytes, contentText, contentByteLength: cLen, contentLineCount: contentText.split('\n').length };
        });
        const firstRec = dbRecs[0];
        const versionKey = picked.fileSha256 !== null ? { file: picked.fileSha256 } : { set: picked.setHash as string };
        const adapterOpt = firstRec ? { adapter: { name: firstRec.adapter, version: firstRec.adapterVersion } } : {};
        transcripts.push({ identity, versionKey, versionIndex: pickedIdx + 1, versionCount: versions.length, records: expRecs, ...adapterOpt });
      }

      const [relations, obsHashes] = [allRels.filter((r) => verIds.has(r.a) && verIds.has(r.b)).map((r) => r.rowHash), sessObs.get(sid) ?? []];
      const sessionContentRoot = roots.get(sid) ?? core.hashCanonicalJson({ harness: sess.harness, nativeId: sess.nativeId, transcripts: [] });
      const manifestContent = {
        files: [...filesMap.entries()].map(([hash, size]) => ({ hash, size })),
        sets: [...setsMap.entries()].map(([hash, members]) => ({ hash, members })),
        relations,
        observations: obsHashes,
      };
      const custodyRows = { acquisitions: manifestData.acquisitionHashes, occurrences: manifestData.occurrenceHashes };
      outSessions.push({ harness: sess.harness, nativeId: sess.nativeId, sessionContentRoot, transcripts, custodyEntries, manifestContent, custodyRows });
    }

    for (const id of shownSpecs.keys()) {
      if (!matchedShown.has(id)) return { ok: false, message: `Transcript identity not found in selected sessions: ${id}` };
    }
    return { ok: true, sessions: outSessions, secretCounts, secretTotal };
  } finally {
    ro.close();
  }
}

/** Runs `viewsesh export` over `@viewsesh/core` `exportSessions` with pre-write validation, `REQ-SEC-261` secret count notice on stderr, lock-wait retry, and versioned JSONL output (REQ-EXP-221, REQ-EXP-222, REQ-SEC-261, REQ-CLI-009, REQ-CLI-014, REQ-CLI-018).
 * @pre `input.libraryDir` holds a probed v1 library; `input.selectors` and `input.outDir` are provided by CLI arg parsing.
 * @post Exits `2` without writing on invalid flags/selectors/`--out`, reports secret-like counts on stderr without values, writes deterministic export folder or zip via `core.exportSessions`, emits versioned JSONL on stdout, and returns `ExitCode`.
 * @undefinedBehaviour Returns `EXIT_CODE.LOCK_TIMEOUT` (`4`) on writer lock timeout and `EXIT_CODE.FAILURE` (`1`) on runtime export errors without throwing uncaught exceptions. */
export async function runExportCommand(input: ExportCommandInput): Promise<ExitCode> {
  const usage = (m: string): ExitCode => {
    input.writeErr(m);
    return EXIT_CODE.USAGE;
  };
  if (input.selectors.length === 0) return usage('Export requires at least one --session <selector>');
  if (!isValidIanaZone(input.zone)) return usage(`Invalid IANA time zone: ${input.zone}`);
  const absOut = path.resolve(input.cwd, input.outDir);
  let outIsDir = false;
  try {
    outIsDir = fs.statSync(absOut).isDirectory();
  } catch {
    outIsDir = false;
  }
  if (!outIsDir) return usage(`Export destination is not an existing directory: ${input.outDir}`);
  const parsedShown = parseShownVersionSpecs(input.shownVersions);
  if (!parsedShown.ok) return usage(parsedShown.message);

  try {
    const built = buildExportSessionsFromLibrary(input.libraryDir, input.selectors, parsedShown.map);
    if (!built.ok) return usage(built.message);

    const secretParts = Object.entries(built.secretCounts)
      .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
      .map(([k, n]) => `${k}=${n}`);
    const secretSummary = secretParts.length > 0 ? secretParts.join(', ') : 'none';
    input.writeErr(
      `Export notice (pattern list v${core.SECRET_PATTERN_LIST_VERSION}): ${built.secretTotal} secret-like string match(es) (${secretSummary}); export includes acquisition host, OS user, chosen root, custodian, and source paths`,
    );

    const dbPath = path.join(input.libraryDir, 'viewsesh.db');
    const exportTimeUtc = input.now().toISOString();
    const res = await runWithLockWaitAsync(input.waitSeconds, async () => {
      const store = core.LibraryStore.open(dbPath);
      try {
        const expOpts1 = { format: input.format, destinationDir: absOut, sessions: built.sessions, context: input.context, exportTimeUtc };
        const expOpts2 = { zone: input.zone, fullRecords: input.fullRecords, platform: input.platform, onNotice: (m: string) => input.writeErr(m) };
        const onFailureLog: core.ExportOptions['onFailureLog'] = (e) => {
          input.onFailureLog?.(e);
          if (e.partialPathHashes.length > 0)
            input.writeErr(`Export failure (${e.stage}, ${e.errorCode}); partial path hashes: ${e.partialPathHashes.join(', ')}`);
        };
        const fsOpt = input.fsOps ? { fsOps: input.fsOps } : {};
        return await core.exportSessions(store, { ...expOpts1, ...expOpts2, ...fsOpt, onFailureLog });
      } finally {
        store.close();
      }
    });

    const p1 = { v: 1 as const, type: 'export' as const, format: res.format, folderName: res.folderName, outputPath: res.outputPath, isZip: res.isZip };
    const p2 = { zipSha256: res.zipSha256, zipSize: res.zipSize, indexFile: res.indexFile, indexSha256: res.indexSha256, permissions: res.permissions };
    const p3 = { setAnchor: res.setAnchor, batchCustodySeq: res.batchCustodySeq, batchCustodyEntryHash: res.batchCustodyEntryHash };
    const p4 = { files: res.sessions.flatMap((s) => s.files), sessions: res.sessions, statement: core.EXPORT_ATTESTATION_STATEMENT };
    input.stdout(serializeSafeJsonLine({ ...p1, ...p2, ...p3, ...p4 }));
    return EXIT_CODE.OK;
  } catch (err) {
    if (isSqliteLockError(err)) {
      input.writeErr(`Another viewsesh process is writing to the library (lock timeout after ${input.waitSeconds}s); retry or pass --wait <seconds>`);
      return EXIT_CODE.LOCK_TIMEOUT;
    }
    input.writeErr(err instanceof Error && err.message ? err.message : 'Export failed');
    return EXIT_CODE.FAILURE;
  }
}
