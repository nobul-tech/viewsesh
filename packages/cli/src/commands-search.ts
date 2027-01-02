// CLI `search` subcommand delegating strictly read-only to `@viewsesh/core` `searchLibrary` (RFC-0012 REQ-SRC-090..095, 239..245, 251..254, 258..260, 337..341, and superseded REQ-SRC-255 until #379 reconciles its model-absence reporting with REQ-SRC-357; CLI-1..6, SRC-2..6).

import path from 'node:path';
import * as core from '@viewsesh/core';
import {
  CATALOGUED_SEARCH_FIELDS,
  computeSessionContentRoots,
  extractRecordText,
  listLibrarySessions,
  readPreReparseSessionRoots,
  readStoredRecordBytes,
  resolveSessionSelector,
} from './library.ts';
import type { SettingsReadResult } from './location.ts';
import { EXIT_CODE, type ExitCode, formatTerminalText, serializeSafeJsonLine } from './output.ts';

type Ro<T> = Readonly<T>;
type SearchIn1 = Ro<{ libraryDir: string; query: string; sessionSelector?: string; limit: number; newest: boolean; nearSpellings: boolean }>;
type SearchIn2 = Ro<{ contextLines?: number; semanticFlag?: boolean; modelDir?: string; quiet: boolean; json: boolean }>;
type SearchIn3 = Ro<{ settings: SettingsReadResult; stdout: (text: string) => void; writeErr: (msg: string) => void }>;
export type SearchCommandInput = SearchIn1 & SearchIn2 & SearchIn3 & Ro<{ onSearchLog?: (entry: core.SearchLogEntry) => void }>;
type NeighborRec = Ro<{ seq: number; kind: string; role: string; text: string }>;

function readSettingsSemantic(settings: SettingsReadResult): boolean {
  if (settings.kind !== 'ok') return core.DEFAULT_SEARCH_SETTINGS.semantic;
  const searchObj = settings.validSettings.search as { semantic?: unknown } | undefined;
  return typeof searchObj?.semantic === 'boolean' ? searchObj.semantic : core.DEFAULT_SEARCH_SETTINGS.semantic;
}

function formatAppliedFilters(f: core.SearchFilters, sessionSelector?: string): string[] {
  const parts: string[] = [];
  if (sessionSelector) parts.push(`session=${sessionSelector}`);
  for (const k of ['harness', 'session', 'kind', 'role'] as const) if (f[k]?.length) parts.push(`${k}=${f[k].join(',')}`);
  if (f.after) parts.push(`after=${f.after}`);
  if (f.before) parts.push(`before=${f.before}`);
  if (f.columns?.length) parts.push(`in=${f.columns.join(',')}`);
  if (f.fields?.length) parts.push(...f.fields.map((ff) => `${ff.field}=${ff.value}${ff.prefix ? '*' : ''}`));
  return parts;
}

function loadContextNeighbors(
  ro: core.LibraryStore,
  verToFile: ReadonlyMap<bigint, bigint | null>,
  results: readonly core.SearchResultItem[],
  k: number,
): Map<bigint, Ro<{ before: readonly NeighborRec[]; after: readonly NeighborRec[] }>> {
  const out = new Map<bigint, Ro<{ before: readonly NeighborRec[]; after: readonly NeighborRec[] }>>();
  if (k < 1) return out;
  const byVer = new Map<bigint, core.RecordRow[]>();
  for (const r of results) {
    let rows = byVer.get(r.versionId);
    if (!rows) {
      rows = ro.getRecordsByVersion(r.versionId);
      byVer.set(r.versionId, rows);
    }
    const idx = rows.findIndex((x) => x.id === r.recordId);
    if (idx === -1) continue;
    const fId = verToFile.get(r.versionId) ?? null;
    const toN = (row: core.RecordRow): NeighborRec => {
      const rec = { locatorKind: row.locatorKind, locator: row.locator, seq: row.seq, fileId: fId, recordSha256: row.recordSha256 };
      return { seq: row.seq, kind: row.kind, role: row.role, text: extractRecordText(readStoredRecordBytes(ro, rec).lineBytes) };
    };
    out.set(r.recordId, { before: rows.slice(Math.max(0, idx - k), idx).map(toN), after: rows.slice(idx + 1, idx + 1 + k).map(toN) });
  }
  return out;
}

/** Runs `viewsesh search` strictly read-only over `@viewsesh/core` `searchLibrary` with 2 s query bound, parameterized FTS5, catalogued field filters, optional `--context 1..10`, hostile-text escaping, and versioned JSONL output (REQ-SRC-090..095, 239..245, 251..254, 258..260, 337..341, REQ-CLI-005, REQ-CLI-023, and superseded REQ-SRC-255 until #379 reconciles its model-absence reporting with REQ-SRC-357).
 * @pre `input.libraryDir` holds a probed v1 library; `input.limit` is `1..1000`; optional `input.contextLines` is `1..10`.
 * @post Writes nothing to `viewsesh.db` or `index/search.db`, runs keyword search (or exits `3` when `--semantic` is explicitly requested with no checked model), escapes hostile text on stdout/stderr, logs only counts and durations via `onSearchLog`, and returns `ExitCode`.
 * @undefinedBehaviour Returns `EXIT_CODE.USAGE` (`2`) on refused queries or invalid selectors and `EXIT_CODE.UNREADABLE` (`3`) on explicit `--semantic` without a checked model. */
export async function runSearchCommand(input: SearchCommandInput): Promise<ExitCode> {
  const parsedQ = core.parseSearchQuery(input.query, CATALOGUED_SEARCH_FIELDS);
  if (!parsedQ.ok) {
    input.writeErr(`Refused search query: ${parsedQ.reason}`);
    return EXIT_CODE.USAGE;
  }

  const dbPath = path.join(input.libraryDir, 'viewsesh.db');
  let sessionId: bigint | undefined;
  if (input.sessionSelector !== undefined) {
    const listed = listLibrarySessions(input.libraryDir);
    const ro = core.LibraryStore.openReadOnly(dbPath);
    try {
      const matched = resolveSessionSelector(listed, computeSessionContentRoots(ro), input.sessionSelector, readPreReparseSessionRoots(ro));
      if (matched.kind !== 'ok') {
        const msg =
          matched.kind === 'not-found'
            ? `Session not found: ${input.sessionSelector}`
            : `Session selector is ambiguous (${matched.matches.length} matches): ${input.sessionSelector}`;
        input.writeErr(msg);
        return EXIT_CODE.USAGE;
      }
      sessionId = BigInt(matched.session.id);
    } finally {
      ro.close();
    }
  }

  const wantSemantic = input.semanticFlag ?? readSettingsSemantic(input.settings);
  if (input.semanticFlag === true) {
    const detail = input.modelDir
      ? `no verified local model manifest or runtime available for --model-dir ${input.modelDir}`
      : 'no checked local semantic model bundle is configured (pass --model-dir or use the packaged app)';
    input.writeErr(`Semantic search unavailable: ${detail}`);
    return EXIT_CODE.UNREADABLE;
  }
  if (wantSemantic && !input.quiet) input.writeErr('Semantic search unavailable (no checked model bundle); running keyword search only');

  const roText = core.LibraryStore.openReadOnly(dbPath);
  const [verToFile, recSeq] = [new Map<bigint, bigint | null>(), new Map<bigint, number>()];
  for (const row of roText.queryReadOnly('SELECT id, file_id AS fileId FROM version', [], true))
    verToFile.set(row.id as bigint, (row.fileId as bigint | null) ?? null);
  for (const row of roText.queryReadOnly('SELECT id, seq FROM record', [], true)) recSeq.set(row.id as bigint, Number(row.seq as bigint));
  let model: core.SearchResultModel;
  let neighbors = new Map<bigint, Ro<{ before: readonly NeighborRec[]; after: readonly NeighborRec[] }>>();
  try {
    const resolveRecordText = (rec: { id: bigint; versionId: bigint; locatorKind: string; locator: string; recordSha256: string | null }) => {
      const q = { locatorKind: rec.locatorKind, locator: rec.locator, seq: recSeq.get(rec.id) ?? 1, fileId: verToFile.get(rec.versionId) ?? null };
      return extractRecordText(readStoredRecordBytes(roText, { ...q, recordSha256: rec.recordSha256 }).lineBytes);
    };
    const opts1 = { libraryDbPath: dbPath, libraryRoot: input.libraryDir, query: input.query, semantic: false, nearSpellings: input.nearSpellings };
    const opts2 = { order: (input.newest ? 'newest-first' : 'relevance') as 'newest-first' | 'relevance', sessionId, limit: input.limit };
    model = await core.searchLibrary({ ...opts1, ...opts2, cataloguedFields: CATALOGUED_SEARCH_FIELDS, resolveRecordText, onSearchLog: input.onSearchLog });
    if (input.contextLines !== undefined) neighbors = loadContextNeighbors(roText, verToFile, model.results, input.contextLines);
  } finally {
    roText.close();
  }

  for (const st of model.statements) {
    if (st.kind === 'search-index-refused' || st.kind === 'binding-mismatch') {
      input.writeErr(`Search index notice: ${typeof st.params.reason === 'string' ? st.params.reason : st.kind}; running keyword exact match and filters only`);
    }
  }
  if (model.incomplete) input.writeErr(`Search incomplete (time bound reached); incomplete legs: ${model.incompleteLegs.join(', ')}`);

  if (input.json) {
    const m1 = { v: 1 as const, type: 'search-meta' as const, schemaVersion: model.schemaVersion, order: model.order, scope: model.scope };
    const m2 = {
      totalResults: model.totalResults,
      offset: model.offset,
      limit: model.limit,
      incomplete: model.incomplete,
      incompleteLegs: model.incompleteLegs,
    };
    const mOpt = {
      ...(model.fusionStrategyId !== undefined ? { fusionStrategyId: model.fusionStrategyId } : {}),
      ...(model.rerankerId !== undefined ? { rerankerId: model.rerankerId } : {}),
      ...(model.generation ? { generation: { ...model.generation, id: String(model.generation.id) } } : {}),
    };
    input.stdout(serializeSafeJsonLine({ ...m1, ...m2, legs: model.legs, filters: model.filters, statements: model.statements, ...mOpt }));
    for (const r of model.results) {
      const ctx = neighbors.get(r.recordId);
      const r1 = { v: 1 as const, type: 'search-result' as const, place: r.place, recordId: String(r.recordId), sessionId: String(r.sessionId) };
      const r2 = { versionId: String(r.versionId), rowHash: r.rowHash, harness: r.harness, sessionNativeId: r.sessionNativeId, locatorKind: r.locatorKind };
      const r3 = { locator: r.locator, kind: r.kind, role: r.role, tsRaw: r.tsRaw, tsUtc: r.tsUtc, tsPrecision: r.tsPrecision, tsZoneSource: r.tsZoneSource };
      const r4 = { tsSource: r.tsSource, labels: r.labels, evidence: r.evidence, snippet: r.snippet, otherVersionCount: r.otherVersionCount };
      const r5 = { partial: r.partial, approximate: r.approximate, moreLikeThisAvailable: r.moreLikeThisAvailable };
      const rOpt = {
        ...(r.group !== undefined ? { group: r.group } : {}),
        ...(r.keywordPlace !== undefined ? { keywordPlace: r.keywordPlace } : {}),
        ...(r.semanticPlace !== undefined ? { semanticPlace: r.semanticPlace } : {}),
        ...(ctx ? { contextBefore: ctx.before, contextAfter: ctx.after } : {}),
      };
      input.stdout(serializeSafeJsonLine({ ...r1, ...r2, ...r3, ...r4, ...r5, ...rOpt }));
    }
    return EXIT_CODE.OK;
  }

  const methods = model.legs.flatMap((l) => l.methods);
  const methodLabel = methods.length > 0 ? methods.join(', ') : core.SEARCH_METHOD_IDS.exact;
  const applied = formatAppliedFilters(model.filters, input.sessionSelector);
  const outLines: string[] = [];
  if (applied.length > 0) outLines.push(`Filters applied: ${applied.join('; ')}`);
  for (const st of model.statements) {
    if (st.kind === 'showing-corrected') {
      outLines.push(`Showing results for ${String(st.params.corrected ?? '')}. Search instead for ${String(st.params.original ?? '')}`);
    } else if (st.kind === 'did-you-mean') outLines.push(`Did you mean: ${String(st.params.suggestion ?? '')}`);
    else if (st.kind === 'helpers-unavailable') outLines.push('Word forms and spelling suggestions are not yet available.');
    else if (st.kind === 'query-truncated') outLines.push(`Query truncated to ${String(st.params.maxTokens ?? 128)} tokens`);
    else if (st.kind === 'filters-removed-semantic') outLines.push(`Filters removed ${String(st.params.count ?? 0)} semantic candidate(s)`);
  }
  if (model.results.length === 0 && !model.incomplete) {
    outLines.push(`no match by ${methodLabel}`);
    input.stdout(formatTerminalText(`${outLines.join('\n')}\n`));
    return EXIT_CODE.OK;
  }
  outLines.push(`${model.totalResults} result(s) by ${methodLabel}`);
  for (const r of model.results) {
    const ctx = neighbors.get(r.recordId);
    if (ctx) for (const b of ctx.before) outLines.push(`  [context -] seq=${b.seq} ${b.kind}/${b.role}: ${b.text}`);
    const labels = r.labels.map((l) => l.methodId).join(',');
    const tm = `${r.tsRaw ?? r.tsUtc ?? 'none'} (${r.tsPrecision}, zone=${r.tsZoneSource}, ${r.tsSource})`;
    outLines.push(`${r.place}\t${r.harness}:${r.sessionNativeId}\t${r.locator}\t${r.kind}\t${r.role}\t${tm}\t[${labels}]\t${r.snippet.text}`);
    if (ctx) for (const a of ctx.after) outLines.push(`  [context +] seq=${a.seq} ${a.kind}/${a.role}: ${a.text}`);
  }
  input.stdout(formatTerminalText(`${outLines.join('\n')}\n`));
  return EXIT_CODE.OK;
}
