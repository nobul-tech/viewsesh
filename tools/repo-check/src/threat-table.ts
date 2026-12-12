// Threat-table coverage check (RFC-0004 REQ-SEC-150, REQ-SEC-159).
// Verifies active REQ-SEC-* IDs in rfcs/*.md map to rfcs/0004-threat-model.md
// Design "Threats" and every threat names a valid requirement or residual risk.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { abs } from './repo.ts';
import type { CheckResult, Finding } from './types.ts';

/** Writable streams for CLI output injection in tests. */
export type CliIo = { stdout?: (text: string) => void; stderr?: (text: string) => void };

type SecReqDef = { id: string; file: string; line: number };
type ThreatRow = { id: string; line: number; reqIds: string[]; residualRisk: string };
type Fence = [char: '`' | '~', len: number] | null;

const REQ_UNMAPPED = 'REQ-SEC-150';
const REQ_UNMITIGATED = 'REQ-SEC-159';
const THREAT_MODEL = 'rfcs/0004-threat-model.md';
const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const REQ_ID = /^REQ-([A-Z]+)-(\d+)$/;
const REQ_SEC_ID = /^REQ-SEC-\d+$/;
const NO_RISK = new Set(['', 'none', 'none known', 'n/a', '-', '—', '–', 'nil']);
const USAGE =
  'Usage: node tools/repo-check/src/threat-table.ts [--root <dir>] [--help]\n' +
  '  --root <dir>  Repository root directory (defaults to this repository).\n' +
  '  --help, -h    Print this usage text.\n' +
  'Exit codes: 0 clean, 1 findings, 2 usage error, 3 internal error.\n';

const stripTicks = (value: string): string => value.replaceAll('`', '').trim();
const isSepRow = (line: string): boolean => {
  if (!line.trim().startsWith('|')) return false;
  const cells = splitRow(line);
  return cells.length >= 2 && cells.every((c) => /^:?-{3,}:?$/.test(c));
};
function hasSubstantiveRisk(cell: string): boolean {
  let s = stripTicks(cell).toLowerCase().split(/\s+/).join(' ');
  while (s.endsWith('.')) s = s.slice(0, -1);
  return !NO_RISK.has(s.trim());
}

function stepFence(line: string, fence: Fence): { fence: Fence; skip: boolean } {
  let i = 0;
  while (i < line.length && i < 3 && line[i] === ' ') i += 1;
  const ch = line[i];
  let end = i;
  if (ch === '`' || ch === '~') while (end < line.length && line[end] === ch) end += 1;
  const len = end - i;
  const rest = len >= 3 ? line.slice(end).trim() : '';
  if (fence !== null) return { fence: len >= fence[1] && ch === fence[0] && rest === '' ? null : fence, skip: true };
  if (len >= 3 && (ch === '~' || (ch === '`' && !rest.includes('`')))) return { fence: [ch, len], skip: true };
  return { fence: null, skip: false };
}

function splitRow(line: string): string[] {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|')) {
    let slashes = 0;
    for (let k = s.length - 2; k >= 0 && s[k] === '\\'; k -= 1) slashes += 1;
    if (slashes % 2 === 0) s = s.slice(0, -1);
  }
  const cells: string[] = [];
  let cur = '';
  for (let i = 0; i < s.length; i += 1) {
    if (s[i] === '\\' && s[i + 1] === '|') [cur, i] = [`${cur}|`, i + 1];
    else if (s[i] === '|') [cur] = ['', cells.push(cur.trim())];
    else cur += s[i];
  }
  cells.push(cur.trim());
  return cells;
}

function parseHeading(line: string): { level: number; text: string } | null {
  const s = line.trim();
  let level = 0;
  while (level < s.length && level < 6 && s[level] === '#') level += 1;
  if (level === 0 || level >= s.length || (s[level] !== ' ' && s[level] !== '\t')) return null;
  const raw = s.slice(level + 1).trim();
  return { level, text: raw.toLowerCase() };
}

function expandRequirementIds(cell: string): string[] {
  const ids: string[] = [];
  for (const segment of cell.split(';')) {
    let area: string | null = null;
    for (const part of segment.split(',')) {
      const token = stripTicks(part);
      const m = REQ_ID.exec(token);
      if (m !== null) [area] = [m[1], ids.push(`REQ-${m[1]}-${m[2]}`)];
      else if (area !== null && /^\d+$/.test(token)) ids.push(`REQ-${area}-${token}`);
      else area = null;
    }
  }
  return ids;
}

function parseActiveSecReqs(lines: readonly string[], file: string): SecReqDef[] {
  const defs: SecReqDef[] = [];
  let fence: Fence = null;
  for (let i = 0; i < lines.length; i += 1) {
    const f = stepFence(lines[i], fence);
    fence = f.fence;
    if (f.skip || !lines[i].trim().startsWith('|') || i + 1 >= lines.length || !isSepRow(lines[i + 1])) continue;
    const hdr = splitRow(lines[i]);
    if (hdr.length < 2 || hdr[0].toLowerCase() !== 'id' || !/^requirement\b/i.test(hdr[1])) continue;
    for (i += 2; i < lines.length && lines[i].trim().startsWith('|'); i += 1) {
      const cells = splitRow(lines[i]);
      const id = stripTicks(cells[0] ?? '');
      if (REQ_SEC_ID.test(id) && !/^Superseded by\b/i.test((cells[1] ?? '').trim())) defs.push({ id, file, line: i + 1 });
    }
    i -= 1;
  }
  return defs;
}

function parseThreatTable(lines: readonly string[]): { found: boolean; rows: ThreatRow[] } {
  const rows: ThreatRow[] = [];
  let fence: Fence = null;
  let [inDesign, inThreats] = [false, false];
  for (let i = 0; i < lines.length; i += 1) {
    const f = stepFence(lines[i], fence);
    fence = f.fence;
    if (f.skip) continue;
    const h = parseHeading(lines[i]);
    if (h !== null) {
      if (h.level <= 2) [inDesign, inThreats] = [h.level === 2 && h.text === 'design', false];
      else if (h.level === 3) inThreats = inDesign && h.text === 'threats';
      continue;
    }
    if (!inThreats || !lines[i].trim().startsWith('|') || i + 1 >= lines.length || !isSepRow(lines[i + 1])) continue;
    const hdr = splitRow(lines[i]).map((c) => c.toLowerCase());
    const [idIdx, reqIdx, riskIdx] = [hdr.indexOf('id'), hdr.indexOf('requirements'), hdr.indexOf('residual risk')];
    if (idIdx === -1 || reqIdx === -1 || riskIdx === -1) continue;
    for (i += 2; i < lines.length && lines[i].trim().startsWith('|'); i += 1) {
      const cells = splitRow(lines[i]);
      const id = stripTicks(cells[idIdx] ?? '');
      if (/^T\d+$/.test(id)) rows.push({ id, line: i + 1, reqIds: expandRequirementIds(cells[reqIdx] ?? ''), residualRisk: cells[riskIdx] ?? '' });
    }
    return { found: true, rows };
  }
  return { found: false, rows };
}

/** Checks every active REQ-SEC ID and every threat row in rfcs/0004-threat-model.md. */
export function checkThreatTable(root: string): CheckResult {
  const findings: Finding[] = [];
  const rfcsDir = abs(root, 'rfcs');
  if (!fs.existsSync(rfcsDir) || !fs.statSync(rfcsDir).isDirectory()) {
    return { findings: [{ req: REQ_UNMAPPED, path: 'rfcs', message: `rfcs/ directory is missing; restore rfcs/ and ${THREAT_MODEL}` }], checked: [] };
  }
  const names = fs.readdirSync(rfcsDir).filter((n) => n.endsWith('.md') && /^\d{4}-/.test(n));
  names.sort();
  const checked = names.map((n) => `rfcs/${n}`);
  if (!fs.existsSync(abs(root, THREAT_MODEL))) {
    const msg = `${THREAT_MODEL} is missing; restore RFC-0004 with its Design "Threats" table`;
    return { findings: [{ req: REQ_UNMAPPED, path: THREAT_MODEL, message: msg }], checked };
  }
  const activeSec: SecReqDef[] = [];
  let rfc4Lines: string[] = [];
  for (const name of names) {
    const rel = `rfcs/${name}`;
    const raw = fs.readFileSync(abs(root, rel), 'utf8');
    const lines = raw.split('\n').map((l) => (l.endsWith('\r') ? l.slice(0, -1) : l));
    if (rel === THREAT_MODEL) rfc4Lines = lines;
    activeSec.push(...parseActiveSecReqs(lines, rel));
  }
  const table = parseThreatTable(rfc4Lines);
  const mappedSec = new Set<string>();
  if (!table.found || table.rows.length === 0) {
    const msg = `${THREAT_MODEL} is missing a Design "Threats" table with threat rows; add the Threats table (ID, Requirements, Residual risk)`;
    findings.push({ req: REQ_UNMITIGATED, path: THREAT_MODEL, message: msg });
  } else {
    for (const row of table.rows) {
      for (const id of row.reqIds) if (REQ_SEC_ID.test(id)) mappedSec.add(id);
      if (row.reqIds.length === 0 && !hasSubstantiveRisk(row.residualRisk)) {
        const msg = `Threat ${row.id} (${THREAT_MODEL}:${row.line}) names neither a valid REQ-<AREA>-<NNN> nor a substantive residual risk; add one in ${THREAT_MODEL}`;
        findings.push({ req: REQ_UNMITIGATED, path: THREAT_MODEL, message: msg });
      }
    }
  }
  for (const d of activeSec) {
    if (!mappedSec.has(d.id)) {
      const msg = `${d.id} (${d.file}:${d.line}) is not mapped in ${THREAT_MODEL} (Design, "Threats"); map ${d.id} to a threat or mark it "Superseded by <ID>"`;
      findings.push({ req: REQ_UNMAPPED, path: d.file, message: msg });
    }
  }
  return { findings, checked };
}

/** CLI entry point supporting --root <dir> and --help. */
export function runCli(argv: readonly string[], io?: CliIo): number {
  const out = io?.stdout ?? ((text: string) => process.stdout.write(text));
  const err = io?.stderr ?? ((text: string) => process.stderr.write(text));
  const reply = (write: (text: string) => void, msg: string, code: number): number => {
    write(msg);
    return code;
  };
  let root = REPO_ROOT;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') return reply(out, USAGE, 0);
    if (arg === '--root') {
      const next = argv[i + 1];
      if (!next || next.startsWith('-')) return reply(err, 'threat-table: --root requires a directory path.\n  Action: Pass `--root <dir>` or `--help`.\n', 2);
      [root, i] = [path.resolve(next), i + 1];
    } else return reply(err, `threat-table: unknown argument ${arg}.\n  Action: Remove ${arg} or run \`--help\` for usage.\n`, 2);
  }
  try {
    const res = checkThreatTable(root);
    if (res.findings.length === 0) return reply(out, `threat-table: OK (${res.checked.length} RFCs checked, 0 findings)\n`, 0);
    for (const f of res.findings) err(`threat-table: ${f.req}: ${f.path}: ${f.message}\n`);
    return 1;
  } catch (cause) {
    const msg = cause instanceof Error ? cause.message : String(cause);
    return reply(err, `threat-table: internal error: ${msg}\n  Action: Verify repository layout and file readability under ${root}.\n`, 3);
  }
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = runCli(process.argv.slice(2));
