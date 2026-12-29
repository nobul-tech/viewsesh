// RFC file-level and cross-RFC frontmatter validation (RFC-0040 REQ-GOV-060, REQ-GOV-062).

import { type FrontmatterDiagnostic, findDisallowedCodePoint, type ParsedFrontmatter, parseFrontmatter } from './frontmatter.ts';
import type { ReqDef } from './trace.ts';

export type RfcFileResult =
  | {
      ok: true;
      file: string;
      title: string;
      frontmatter: ParsedFrontmatter;
      reqs: ReqDef[];
      openQuestions: number;
      warnings: FrontmatterDiagnostic[];
    }
  | {
      ok: false;
      file: string;
      diagnostics: FrontmatterDiagnostic[];
      warnings: FrontmatterDiagnostic[];
    };

export type CrossRfcInput = {
  file: string;
  filenameRfc?: string;
  frontmatter: ParsedFrontmatter;
  warnings?: FrontmatterDiagnostic[];
};

export type CrossRfcDiagnostic = {
  file: string;
  rfc: string;
  targetRfc?: string;
  code: string;
  severity: 'error' | 'warning';
  message: string;
  owner: string;
  fix: string;
};

export type CrossRfcValidationResult = {
  ok: boolean;
  diagnostics: CrossRfcDiagnostic[];
  warnings: CrossRfcDiagnostic[];
};

const OWNER = 'RFC author';
const FILENAME_RFC_RE = /^(\d{4})-.*\.md$/;
const H1_RFC_RE = /^#\s+RFC-(\d{4}):\s*(.+)$/;
const H1_ANY_RE = /^#\s+(.*)$/;
const H2_ANY_RE = /^##\s+(.*)$/;
const VERSIONS_BULLET_RE = /^-\s+v([^\s(]+)/;
const VALID_REQ_ID = /^REQ-([A-Z]+)-(\d+)$/;

function extractFilenameRfc(file: string): string | undefined {
  const base = file.slice(Math.max(file.lastIndexOf('/'), file.lastIndexOf('\\')) + 1);
  return FILENAME_RFC_RE.exec(base)?.[1];
}

function splitTableRow(line: string): string[] {
  let start = 0;
  let end = line.length;
  while (start < end && line[start] === ' ') start += 1;
  while (end > start && line[end - 1] === ' ') end -= 1;
  if (start < end && line[start] === '|') start += 1;
  if (end > start && line[end - 1] === '|') end -= 1;

  const cells: string[] = [];
  let cur = '';
  for (let i = start; i < end; i += 1) {
    if (line[i] === '\\' && i + 1 < end && line[i + 1] === '|') {
      cur += '|';
      i += 1;
    } else if (line[i] === '|') {
      cells.push(cur.trim());
      cur = '';
    } else {
      cur += line[i];
    }
  }
  cells.push(cur.trim());
  return cells;
}

/** Validates an RFC file's YAML frontmatter, sole H1, Versions: block, ## Summary placement, requirements, and open questions (REQ-GOV-060, REQ-GOV-062). */
export function validateRfcFile(input: string | Buffer, file: string): RfcFileResult {
  const filenameRfc = extractFilenameRfc(file);
  const parsed = parseFrontmatter(input, { file, filenameRfc });
  if (!parsed.ok) {
    return { ok: false, file, diagnostics: parsed.diagnostics, warnings: [] };
  }

  const fm = parsed.frontmatter;
  const warnings: FrontmatterDiagnostic[] = [...parsed.warnings];
  const diagnostics: FrontmatterDiagnostic[] = [];

  const addError = (line: number, column: number, code: string, message: string, fix: string, key?: string): void => {
    const diag: FrontmatterDiagnostic = { file, line, column, code, severity: 'error', message, owner: OWNER, fix };
    if (key !== undefined) diag.key = key;
    diagnostics.push(diag);
  };

  const text = Buffer.isBuffer(input) ? input.toString('utf8') : input;
  const bodyText = text.slice(fm.bodyStartOffset);
  const bodyLines = bodyText.split(/\r?\n/);

  let fence: [string, number] | null = null;
  let inHtmlComment = false;

  let firstNonBlankLine = -1;
  const h1Lines: Array<{ line: number; text: string }> = [];
  const h2Lines: Array<{ line: number; heading: string }> = [];
  let versionsLine = -1;
  let versionsBullet: { line: number; version: string } | undefined;
  let inUnresolvedQuestions = false;
  let openQuestions = 0;
  const reqs: ReqDef[] = [];

  for (let i = 0; i < bodyLines.length; i += 1) {
    const line = bodyLines[i];
    const lineNum = fm.endLine + 1 + i;

    const fmMatch = /^\s{0,3}(`{3,}|~{3,})/.exec(line);
    if (fence !== null) {
      if (fmMatch && fmMatch[1][0] === fence[0] && fmMatch[1].length >= fence[1] && /^\s{0,3}(?:`{3,}|~{3,})\s*$/.test(line)) {
        fence = null;
      }
      continue;
    }
    if (fmMatch) {
      fence = [fmMatch[1][0], fmMatch[1].length];
      continue;
    }

    const trimmed = line.trim();
    if (inHtmlComment) {
      if (trimmed.includes('-->')) inHtmlComment = false;
      continue;
    }
    if (trimmed.startsWith('<!--')) {
      if (!trimmed.includes('-->')) inHtmlComment = true;
      continue;
    }

    if (firstNonBlankLine === -1 && trimmed !== '') {
      firstNonBlankLine = lineNum;
    }

    if (H1_ANY_RE.test(line)) {
      h1Lines.push({ line: lineNum, text: line });
      continue;
    }

    const h2Match = H2_ANY_RE.exec(line);
    if (h2Match) {
      const heading = h2Match[1].trim();
      h2Lines.push({ line: lineNum, heading });
      inUnresolvedQuestions = heading.toLowerCase() === 'unresolved questions';
      continue;
    }

    if (inUnresolvedQuestions && /^ {0,3}###\s+answered\s+questions\b/i.test(line)) {
      inUnresolvedQuestions = false;
      continue;
    }

    // Track Versions: block before the first H2 (## Summary)
    if (h2Lines.length === 0) {
      if (versionsLine === -1 && /^Versions:\s*$/.test(trimmed)) {
        versionsLine = lineNum;
      } else if (versionsLine !== -1 && versionsBullet === undefined && trimmed.startsWith('- ')) {
        const vm = VERSIONS_BULLET_RE.exec(trimmed);
        versionsBullet = { line: lineNum, version: vm ? vm[1] : '' };
      }
    }

    // Count open questions under ## Unresolved questions
    if (inUnresolvedQuestions) {
      const bm = /^(?:[-*+]|\d+[.)])\s+(.*)$/.exec(line);
      if (bm && !/^none\.?$/i.test(bm[1].trim())) {
        openQuestions += 1;
      }
    }

    // Extract normative requirement table rows (matching trace.ts parseRfcs)
    if (trimmed.startsWith('|')) {
      const hdr = splitTableRow(line);
      const sep = (bodyLines[i + 1] ?? '').trim();
      if (hdr.length >= 2 && hdr[0].toLowerCase() === 'id' && /^requirement\b/i.test(hdr[1]) && /^\|\s*:?-{3,}/.test(sep)) {
        for (i += 2; i < bodyLines.length && bodyLines[i].trim().startsWith('|'); i += 1) {
          const cells = splitTableRow(bodyLines[i]);
          const id = (cells[0] ?? '').replace(/^`|`$/g, '').trim();
          if (VALID_REQ_ID.test(id)) {
            reqs.push({
              id,
              rfcNum: fm.rfc,
              file,
              line: fm.endLine + 1 + i,
              superseded: /^Superseded by\b/i.test(cells[1] ?? ''),
              status: fm.status,
              text: cells[1] ?? '',
            });
          }
        }
        i -= 1;
      }
    }
  }

  // Sole H1 validation
  let title = '';
  if (h1Lines.length === 0) {
    addError(
      fm.endLine + 1,
      1,
      'missing-h1',
      `RFC file ${file} is missing its sole H1 heading "# RFC-${fm.rfc}: <Title>".`,
      `Add "# RFC-${fm.rfc}: <Title>" immediately below the closing --- in ${file} and rerun npm run governance:sync -- --check.`,
    );
  } else {
    const primaryH1 = h1Lines[0];
    if (firstNonBlankLine !== primaryH1.line) {
      addError(
        primaryH1.line,
        1,
        'h1-not-first',
        `H1 heading in ${file} must appear as the first non-blank line immediately below closing ---.`,
        `Move "# RFC-${fm.rfc}: <Title>" immediately below closing --- in ${file} and rerun npm run governance:sync -- --check.`,
      );
    }
    if (h1Lines.length > 1) {
      addError(
        h1Lines[1].line,
        1,
        'duplicate-h1',
        `RFC file ${file} must have a single H1 heading; extra H1 found at line ${h1Lines[1].line}.`,
        `Demote or remove the extra H1 heading at line ${h1Lines[1].line} of ${file} and rerun npm run governance:sync -- --check.`,
      );
    }
    const h1Match = H1_RFC_RE.exec(primaryH1.text);
    if (!h1Match) {
      addError(
        primaryH1.line,
        1,
        'invalid-h1-format',
        `H1 heading in ${file} must match "# RFC-${fm.rfc}: <Title>".`,
        `Format the H1 heading in ${file} as "# RFC-${fm.rfc}: <Title>" and rerun npm run governance:sync -- --check.`,
      );
    } else {
      const h1Rfc = h1Match[1];
      const rawTitle = h1Match[2];
      if (h1Rfc !== fm.rfc) {
        addError(
          primaryH1.line,
          1,
          'h1-rfc-mismatch',
          `H1 heading RFC-${h1Rfc} does not match frontmatter rfc "${fm.rfc}".`,
          `Align the H1 heading in ${file} to "# RFC-${fm.rfc}: <Title>" and rerun npm run governance:sync -- --check.`,
          'rfc',
        );
      }
      const badTitleCp = findDisallowedCodePoint(rawTitle);
      if (badTitleCp !== undefined) {
        addError(
          primaryH1.line,
          1,
          'disallowed-code-point',
          `H1 title in ${file} contains disallowed RFC-0007 REQ-HRN-108 code point ${badTitleCp.hex}.`,
          `Remove code point ${badTitleCp.hex} from the H1 title in ${file} and rerun npm run governance:sync -- --check.`,
        );
      }
      title = rawTitle.trim();
      if (title.length < 1 || title.length > 160) {
        addError(
          primaryH1.line,
          1,
          'h1-title-length',
          `H1 title length (${title.length}) must be between 1 and 160 UTF-16 code units.`,
          `Shorten the H1 title in ${file} to 1–160 characters and rerun npm run governance:sync -- --check.`,
        );
      }
    }
  }

  // ## Summary as first H2
  if (h2Lines.length === 0 || h2Lines[0].heading !== 'Summary') {
    const errLine = h2Lines.length > 0 ? h2Lines[0].line : fm.endLine + 1;
    addError(
      errLine,
      1,
      'missing-summary-h2',
      `RFC file ${file} must have "## Summary" as its first level-2 heading.`,
      `Place "## Summary" as the first H2 section in ${file} and rerun npm run governance:sync -- --check.`,
    );
  }

  // Versions: block before ## Summary matching frontmatter.version
  if (versionsLine === -1) {
    const errLine = h2Lines.length > 0 ? h2Lines[0].line : fm.endLine + 1;
    addError(
      errLine,
      1,
      'missing-versions-block',
      `RFC file ${file} is missing a "Versions:" block before "## Summary".`,
      `Add a "Versions:" block with leading bullet "- v${fm.version} ..." before "## Summary" in ${file} and rerun npm run governance:sync -- --check.`,
      'version',
    );
  } else if (versionsBullet === undefined || versionsBullet.version !== fm.version) {
    const errLine = versionsBullet !== undefined ? versionsBullet.line : versionsLine;
    addError(
      errLine,
      1,
      'version-mismatch',
      `Leading "Versions:" bullet does not match frontmatter version "${fm.version}".`,
      `Align the leading "Versions:" bullet in ${file} to start with "- v${fm.version}" (or update frontmatter version) and rerun npm run governance:sync -- --check.`,
      'version',
    );
  }

  if (diagnostics.length > 0) {
    return { ok: false, file, diagnostics, warnings };
  }

  return { ok: true, file, title, frontmatter: fm, reqs, openQuestions, warnings };
}

/** Validates cross-RFC uniqueness, filename prefix matching, graph acyclicity, Superseded reciprocity, and maturity monotonicity (REQ-GOV-062). */
export function validateCrossRfcs(rfcs: readonly CrossRfcInput[]): CrossRfcValidationResult {
  const diagnostics: CrossRfcDiagnostic[] = [];
  const warnings: CrossRfcDiagnostic[] = [];

  const pushDiag = (severity: 'error' | 'warning', file: string, rfc: string, code: string, message: string, fix: string, targetRfc?: string): void => {
    const diag: CrossRfcDiagnostic = { file, rfc, code, severity, message, owner: OWNER, fix };
    if (targetRfc !== undefined) diag.targetRfc = targetRfc;
    if (severity === 'error') diagnostics.push(diag);
    else warnings.push(diag);
  };

  // 1. Filename prefix match and integer RFC uniqueness (e.g., 0040 == 40)
  const byInt = new Map<number, CrossRfcInput[]>();
  const rfcMap = new Map<string, CrossRfcInput>();

  for (const item of rfcs) {
    const rfc = item.frontmatter.rfc;
    const expectedPrefix = item.filenameRfc ?? extractFilenameRfc(item.file);
    if (expectedPrefix !== undefined && rfc !== expectedPrefix) {
      pushDiag(
        'error',
        item.file,
        rfc,
        'filename-rfc-mismatch',
        `Frontmatter rfc "${rfc}" does not match filename prefix "${expectedPrefix}" in ${item.file}.`,
        `Align frontmatter "rfc" with filename prefix "${expectedPrefix}" in ${item.file} and rerun npm run governance:sync -- --check.`,
      );
    }

    if (/^\d+$/.test(rfc)) {
      const intVal = Number.parseInt(rfc, 10);
      const list = byInt.get(intVal);
      if (list === undefined) byInt.set(intVal, [item]);
      else list.push(item);
    }
    if (!rfcMap.has(rfc)) rfcMap.set(rfc, item);
  }

  for (const [intVal, list] of byInt.entries()) {
    if (list.length <= 1) continue;
    const filesDesc = list.map((x) => x.file).join(', ');
    for (const item of list) {
      pushDiag(
        'error',
        item.file,
        item.frontmatter.rfc,
        'duplicate-rfc-number',
        `Integer RFC number ${intVal} collides across multiple RFC files (${filesDesc}).`,
        `Assign unique RFC numbers across ${filesDesc} and rerun npm run governance:sync -- --check.`,
      );
    }
  }

  // 2. Self-loops, undefined requires/supersedes targets, and directed cycles in requires, supersedes, and superseded_by
  const edgeFields = ['requires', 'supersedes', 'superseded_by'] as const;
  for (const field of edgeFields) {
    for (const item of rfcs) {
      const rfc = item.frontmatter.rfc;
      for (const targetId of item.frontmatter[field]) {
        const isSelf = targetId === rfc || (/^\d+$/.test(rfc) && /^\d+$/.test(targetId) && Number.parseInt(rfc, 10) === Number.parseInt(targetId, 10));
        if (isSelf) {
          pushDiag(
            'error',
            item.file,
            rfc,
            `${field}-self-loop`,
            `RFC-${rfc} lists itself in frontmatter "${field}".`,
            `Remove self-reference "${targetId}" from "${field}" in ${item.file} and rerun npm run governance:sync -- --check.`,
            targetId,
          );
        } else if ((field === 'requires' || field === 'supersedes') && !rfcMap.has(targetId)) {
          pushDiag(
            'error',
            item.file,
            rfc,
            `${field}-missing-target`,
            `RFC-${rfc} references nonexistent RFC-${targetId} in frontmatter "${field}".`,
            `Update "${field}" in ${item.file} to reference an existing RFC or remove "${targetId}", then rerun npm run governance:sync -- --check.`,
            targetId,
          );
        }
      }
    }

    const color = new Map<string, 0 | 1 | 2>();
    const dfs = (node: CrossRfcInput): void => {
      const u = node.frontmatter.rfc;
      color.set(u, 1);
      for (const v of node.frontmatter[field]) {
        if (v === u) continue;
        const next = rfcMap.get(v);
        if (next === undefined) continue;
        const c = color.get(v) ?? 0;
        if (c === 1) {
          pushDiag(
            'error',
            node.file,
            u,
            `${field}-cycle`,
            `Frontmatter "${field}" forms a cycle between RFC-${u} and RFC-${v}.`,
            `Break the "${field}" cycle involving RFC-${u} and RFC-${v} in ${node.file} and rerun npm run governance:sync -- --check.`,
            v,
          );
        } else if (c === 0) {
          dfs(next);
        }
      }
      color.set(u, 2);
    };

    for (const item of rfcs) {
      if ((color.get(item.frontmatter.rfc) ?? 0) === 0) dfs(item);
    }
  }

  // 3. Superseded reciprocity and maturity monotonicity
  for (const item of rfcs) {
    const fm = item.frontmatter;
    if (fm.status === 'Superseded') {
      if (fm.superseded_by.length === 0) {
        pushDiag(
          'error',
          item.file,
          fm.rfc,
          'superseded-missing-successor',
          `Superseded RFC-${fm.rfc} must list at least one Accepted or Implemented successor in "superseded_by".`,
          `Populate "superseded_by" in ${item.file} with its Accepted/Implemented successor RFC and rerun npm run governance:sync -- --check.`,
        );
      } else {
        for (const targetId of fm.superseded_by) {
          const target = rfcMap.get(targetId);
          if (target === undefined) {
            pushDiag(
              'error',
              item.file,
              fm.rfc,
              'superseded-missing-target',
              `Superseded RFC-${fm.rfc} references nonexistent successor RFC-${targetId}.`,
              `Update "superseded_by" in ${item.file} to an existing Accepted or Implemented RFC and rerun npm run governance:sync -- --check.`,
              targetId,
            );
            continue;
          }
          if (target.frontmatter.status !== 'Accepted' && target.frontmatter.status !== 'Implemented') {
            pushDiag(
              'error',
              item.file,
              fm.rfc,
              'superseded-invalid-target-status',
              `Superseded RFC-${fm.rfc} points to RFC-${targetId} with status "${target.frontmatter.status}"; successors must be Accepted or Implemented.`,
              `Accept RFC-${targetId} or update "superseded_by" in ${item.file} to an Accepted/Implemented successor and rerun npm run governance:sync -- --check.`,
              targetId,
            );
          }
          if (!target.frontmatter.supersedes.includes(fm.rfc)) {
            pushDiag(
              'error',
              item.file,
              fm.rfc,
              'superseded-missing-reciprocity',
              `Successor RFC-${targetId} (${target.file}) does not reciprocally list "${fm.rfc}" in its "supersedes" field.`,
              `Add "${fm.rfc}" to "supersedes" in ${target.file} and rerun npm run governance:sync -- --check.`,
              targetId,
            );
          }
        }
      }
    } else if (fm.superseded_by.length > 0) {
      pushDiag(
        'error',
        item.file,
        fm.rfc,
        'non-superseded-has-superseded-by',
        `${fm.status} RFC-${fm.rfc} must leave "superseded_by" empty unless its status is "Superseded".`,
        `Clear "superseded_by" (set to []) in ${item.file} or mark RFC-${fm.rfc} as Superseded, then rerun npm run governance:sync -- --check.`,
      );
      for (const targetId of fm.superseded_by) {
        const isSelf = targetId === fm.rfc || (/^\d+$/.test(fm.rfc) && /^\d+$/.test(targetId) && Number.parseInt(fm.rfc, 10) === Number.parseInt(targetId, 10));
        if (!isSelf && !rfcMap.has(targetId)) {
          pushDiag(
            'error',
            item.file,
            fm.rfc,
            'superseded-by-missing-target',
            `${fm.status} RFC-${fm.rfc} references nonexistent RFC-${targetId} in frontmatter "superseded_by".`,
            `Remove nonexistent target "${targetId}" from "superseded_by" in ${item.file} and rerun npm run governance:sync -- --check.`,
            targetId,
          );
        }
      }
    }

    if (fm.status === 'Accepted' || fm.status === 'Implemented') {
      for (const targetId of fm.requires) {
        const target = rfcMap.get(targetId);
        if (target === undefined) continue;
        const tStatus = target.frontmatter.status;
        if (tStatus === 'Rejected' || tStatus === 'Superseded') {
          pushDiag(
            'error',
            item.file,
            fm.rfc,
            'requires-retired-rfc',
            `${fm.status} RFC-${fm.rfc} cannot require ${tStatus} RFC-${targetId}.`,
            `Remove RFC-${targetId} from "requires" in ${item.file} (or point to its active successor) and rerun npm run governance:sync -- --check.`,
            targetId,
          );
        } else if (tStatus === 'Proposed') {
          pushDiag(
            'warning',
            item.file,
            fm.rfc,
            'requires-proposed-rfc',
            `${fm.status} RFC-${fm.rfc} lists Proposed RFC-${targetId} in "requires" (advisory maturity notice).`,
            `Accept RFC-${targetId} or drop the Proposed dependency in ${item.file} when ready.`,
            targetId,
          );
        }
      }
    }
  }

  return { ok: diagnostics.length === 0, diagnostics, warnings };
}
