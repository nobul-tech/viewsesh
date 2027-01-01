// Soft context budgets and the `## Overflows` record of docs/engineering/context-profiles.md:
// RFC-0005 REQ-HRN-294, REQ-HRN-295 and REQ-HRN-296, and the agent-sync clauses of RFC-0040
// REQ-GOV-079 (D2f16-048). A total over its budget or a file over its soft cap is reported in one
// line and held as a row; only a total over the context-window bound of REF-0005-12 fails.
// Plain Node built-ins only.

import fs from 'node:fs';
import path from 'node:path';
import { isValidSince, lazyHeadSince, sinceDefect } from '../../governance/src/overflow-since.ts';

/** The context-window bound `(W - B) x r` of REF-0005-12, in UTF-16 code units. */
export const CONTEXT_WINDOW_BOUND = 1_750_000;
export const OVERFLOWS_FILE = 'docs/engineering/context-profiles.md';
const RESEARCH_SUMMARY = 'docs/engineering/research-summary.md';
const HEADER = ['Subject', 'Size', 'Limit', 'Excess', 'Since'];
const RERUN = `Run npm run agents:sync and commit ${OVERFLOWS_FILE} (owner: the author of the change), then rerun npm run agents:sync -- --check.`;

export type ProfileTotalClass = 'within' | 'over-budget' | 'over-bound';

/** REQ-HRN-294: over the bound whatever the budget, else over its budget, else within. */
export function classifyProfileTotal(total: number, budget: number): ProfileTotalClass {
  if (total > CONTEXT_WINDOW_BOUND) return 'over-bound';
  return total > budget ? 'over-budget' : 'within';
}

export type Overflow = { subject: string; size: number; limit: number };
type CountedSet = { files: readonly { path: string; chars: number }[]; total: number };

/** REQ-HRN-294: the one-line report of a profile or resolution over its budget and within the bound. */
export function overBudgetWarning(label: string, total: number, budget: number): string {
  return `REQ-HRN-294 ${label}: read-in-full total ${total} chars is over its budget ${budget} by ${total - budget} (a soft budget; the context-window bound is ${CONTEXT_WINDOW_BOUND}). Move non-normative text to supplements (D8326-004) or read by section; the row in the ## Overflows table of ${OVERFLOWS_FILE} tracks it meanwhile.`;
}

/** REQ-HRN-294, REQ-GOV-079: the failure of a profile or resolution over the context-window bound. */
export function overBoundError(label: string, profileFile: string, m: CountedSet): string {
  const files = m.files.map((f) => `  - ${f.path}: ${f.chars} chars`).join('\n');
  return `REQ-HRN-294 ${label}: read-in-full total ${m.total} chars is over the context-window bound of ${CONTEXT_WINDOW_BOUND} characters (REF-0005-12), so no file was written. Counted files:\n${files}\nThe owner of ${profileFile} takes one action: move non-normative text to supplements (D8326-004) or read the largest files by section, then reruns npm run agents:sync.`;
}

/** REQ-HRN-296: the one-line report of a research summary over its soft cap. */
export function researchSummaryWarning(size: number, cap: number): string {
  return `REQ-HRN-296 ${RESEARCH_SUMMARY}: ${size} chars is over its ${cap}-character soft cap by ${size - cap}. Shorten rows of docs/research/README.md or move its older rows to docs/research/README-history.md, then rerun npm run agents:sync.`;
}

const byteOrder = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const cleanCell = (cell: string): string => cell.replaceAll('`', '').trim();

function splitCells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split(/(?<!\\)\|/)
    .map(cleanCell);
}

/** The `## Overflows` rows on disk by Subject, as cleaned cells; empty when the file, heading or header is absent. */
function readRowsOnDisk(root: string): Map<string, string[]> {
  const rows = new Map<string, string[]>();
  const full = path.join(root, ...OVERFLOWS_FILE.split('/'));
  if (!fs.existsSync(full)) return rows;
  const lines = fs.readFileSync(full, 'utf8').replace(/\r\n/g, '\n').split('\n');
  const start = lines.findIndex((l) => /^##\s+Overflows\s*$/.test(l));
  if (start === -1) return rows;
  const table: string[] = [];
  for (let i = start + 1; i < lines.length && !/^#{1,2}\s/.test(lines[i]); i += 1) {
    if (lines[i].trim().startsWith('|')) table.push(lines[i]);
    else if (table.length > 0) break;
  }
  if (table.length < 2 || splitCells(table[0]).join('|') !== HEADER.join('|')) return rows;
  for (const line of table.slice(2)) {
    const cells = splitCells(line);
    if (cells[0] !== '' && !rows.has(cells[0])) rows.set(cells[0], cells);
  }
  return rows;
}

/** The overflows of one agents:sync run, their report lines and, in --check, the record's drift. */
export class OverflowRecord {
  readonly warnings: string[] = [];
  readonly drift: string[] = [];
  readonly #subjects: Overflow[] = [];
  readonly #root: string;
  readonly #check: boolean;

  constructor(root: string, check: boolean) {
    this.#root = root;
    this.#check = check;
  }

  add(overflow: Overflow, warning: string): void {
    this.#subjects.push(overflow);
    this.warnings.push(warning);
  }

  /**
   * REQ-HRN-295: the `## Overflows` section, or no lines when nothing is over. A write run carries a
   * valid `Since` forward and writes a missing or malformed one anew from HEAD with one warning
   * (REQ-HRN-071); --check keeps the value on disk, never consults HEAD, and records drift instead.
   */
  render(): string[] {
    const onDisk = readRowsOnDisk(this.#root);
    const head = lazyHeadSince(this.#root);
    const subjects = [...this.#subjects].sort((a, b) => byteOrder(a.subject, b.subject));
    const rows = subjects.map(({ subject, size, limit }) => {
      const cells = [String(size), String(limit), String(size - limit)];
      const disk = onDisk.get(subject);
      const diskSince = disk?.[4];
      let since: string;
      if (this.#check) {
        since = diskSince ?? 'none';
        if (disk === undefined) {
          this.drift.push(`REQ-HRN-295 ${OVERFLOWS_FILE}: the ## Overflows table has no row for ${subject}, which is over its limit. ${RERUN}`);
        } else {
          if (disk.slice(1, 4).join('|') !== cells.join('|'))
            this.drift.push(
              `REQ-HRN-295 ${OVERFLOWS_FILE}: the ## Overflows row for ${subject} is stale; this run measures Size ${size}, Limit ${limit}, Excess ${size - limit}. ${RERUN}`,
            );
          if (!isValidSince(diskSince))
            this.drift.push(`REQ-HRN-295 ${OVERFLOWS_FILE}: the Since of the ## Overflows row for ${subject} is ${sinceDefect(diskSince)}. ${RERUN}`);
        }
      } else if (isValidSince(diskSince)) {
        since = diskSince;
      } else {
        since = head();
        if (disk !== undefined)
          this.warnings.push(
            `REQ-HRN-295 ${OVERFLOWS_FILE}: the Since of the ## Overflows row for ${subject} was ${sinceDefect(diskSince)}; this run wrote it anew from HEAD as ${since}. Commit ${OVERFLOWS_FILE} to keep it (owner: the author of the change).`,
          );
      }
      return `| \`${subject}\` | ${cells.join(' | ')} | ${since} |`;
    });
    if (this.#check) {
      const expected = new Set(subjects.map((s) => s.subject));
      for (const subject of [...onDisk.keys()].filter((s) => !expected.has(s)).sort(byteOrder))
        this.drift.push(`REQ-HRN-295 ${OVERFLOWS_FILE}: the ## Overflows table holds a row for ${subject}, which is within its limit. ${RERUN}`);
    }
    if (rows.length === 0) return [];
    return [
      '## Overflows',
      '',
      'Subjects over their soft limit (`REQ-HRN-295`). `Since` names the commit at',
      'the first write; each row goes once its subject is within its limit.',
      '',
      `| ${HEADER.join(' | ')} |`,
      '| --- | ---: | ---: | ---: | --- |',
      ...rows,
      '',
    ];
  }
}
