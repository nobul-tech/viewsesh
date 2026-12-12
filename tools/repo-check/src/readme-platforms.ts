// README supported-platforms check (RFC-0008 REQ-BLD-067): compares README.md's
// Supported platforms table against RFC-0008 Design and CI workflow runner matrices.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { abs } from './repo.ts';
import type { CheckResult, Finding } from './types.ts';

export type CliIo = { stdout?: (text: string) => void; stderr?: (text: string) => void };
const REQ = 'REQ-BLD-067';
const P = { readme: 'README.md', rfc: 'rfcs/0008-repository-build-release.md', ci: '.github/workflows/ci.yml', platforms: '.github/workflows/platforms.yml' };
const ALLOWED_STATUSES = new Set(['CI-tested', 'tested by a recorded manual run', 'untested']);
const ALLOWED_LIST = '`CI-tested`, `tested by a recorded manual run`, or `untested`';
const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const USAGE = 'Usage: node tools/repo-check/src/readme-platforms.ts [--root <dir>] [--help]\n  --root <dir>  Repository root (default: this repo).\n';
const splitLines = (text: string): string[] => text.replaceAll('\r\n', '\n').replaceAll('\r', '\n').split('\n');

function stripYamlComment(line: string): string {
  let quote = '';
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quote !== '') {
      if ((quote === '"' && ch === '\\') || (quote === "'" && ch === "'" && line[i + 1] === "'")) i += 1;
      else if (ch === quote) quote = '';
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '#' && (i === 0 || line[i - 1] === ' ' || line[i - 1] === '\t')) return line.slice(0, i).trimEnd();
  }
  return line.trimEnd();
}

function addRunner(runners: Set<string>, raw: string): void {
  let s = raw.trim();
  if (s.length >= 2 && s.startsWith('"') && s.endsWith('"')) s = s.slice(1, -1).replaceAll('\\"', '"').trim();
  else if (s.length >= 2 && s.startsWith("'") && s.endsWith("'")) s = s.slice(1, -1).replaceAll("''", "'").trim();
  if (s !== '' && !s.includes('$' + '{{')) runners.add(s);
}

/** O(n) YAML scanner collecting CI runners from `runs-on:` and `matrix.os` (flow/block), ignoring expressions. */
export function extractWorkflowRunners(yamlText: string): Set<string> {
  const runners = new Set<string>();
  const addFlow = (raw: string): void => {
    const open = raw.indexOf('[');
    const close = raw.indexOf(']', open + 1);
    if (open >= 0 && close > open) for (const item of raw.slice(open + 1, close).split(',')) addRunner(runners, item);
  };
  let matrixIndent = -1;
  let blockIndent = -1;
  let flowBuf: string | null = null;
  for (const rawLine of splitLines(yamlText)) {
    const cleaned = stripYamlComment(rawLine);
    const trimmed = cleaned.trimStart();
    const indent = cleaned.length - trimmed.length;
    if (trimmed === '') continue;
    if (flowBuf !== null) {
      flowBuf += ' ' + trimmed;
      if (flowBuf.includes(']')) {
        addFlow(flowBuf);
        flowBuf = null;
      }
      continue;
    }
    if (blockIndent >= 0 && indent >= blockIndent && (trimmed.startsWith('- ') || trimmed === '-')) {
      addRunner(runners, trimmed.slice(1));
      continue;
    }
    blockIndent = -1;
    if (matrixIndent >= 0 && indent <= matrixIndent) matrixIndent = -1;
    const body = trimmed.startsWith('- ') ? trimmed.slice(2).trimStart() : trimmed;
    const colon = body.indexOf(':');
    if (colon <= 0 || (colon + 1 < body.length && body[colon + 1] !== ' ')) continue;
    const key = body.slice(0, colon).trim();
    const val = body.slice(colon + 1).trim();
    if (key === 'matrix' && val === '') matrixIndent = indent;
    else if (key === 'runs-on' || (matrixIndent >= 0 && key === 'os')) {
      if (val === '') blockIndent = indent;
      else if (val.startsWith('[') && val.includes(']')) addFlow(val);
      else if (val.startsWith('[')) flowBuf = val;
      else addRunner(runners, val);
    }
  }
  return runners;
}

function parsePipeRow(line: string): string[] {
  const t = line.trim();
  const s = t.slice(t.startsWith('|') ? 1 : 0, t.endsWith('|') && !t.endsWith('\\|') ? -1 : t.length);
  return s
    .replaceAll('\\|', '\0')
    .split('|')
    .map((c) => c.replaceAll('\0', '|').trim());
}

function extractSectionTable(mdText: string, targetLevel: number, targetTitle: string): { headers: string[]; rows: string[][] } | undefined {
  const lines = splitLines(mdText);
  const want = `${'#'.repeat(targetLevel)} ${targetTitle.toLowerCase()}`;
  let fence = '';
  let inSection = false;
  for (let i = 0; i < lines.length; i += 1) {
    const trimmed = lines[i].trim();
    if (trimmed.startsWith('```') || trimmed.startsWith('~~~')) {
      let n = 0;
      while (n < trimmed.length && trimmed[n] === trimmed[0]) n += 1;
      if (fence === '') fence = trimmed[0].repeat(n);
      else if (fence[0] === trimmed[0] && n >= fence.length && trimmed.slice(n).trim() === '') fence = '';
      continue;
    }
    if (fence !== '') continue;
    if (trimmed.startsWith('#')) {
      let level = 0;
      while (level < trimmed.length && trimmed[level] === '#') level += 1;
      if (!inSection && trimmed.toLowerCase() === want) inSection = true;
      else if (inSection && level <= targetLevel && trimmed[level] === ' ') break;
      continue;
    }
    const next = lines[i + 1]?.trim() ?? '';
    if (inSection && trimmed.startsWith('|') && next.startsWith('|')) {
      const sep = parsePipeRow(next);
      if (sep.length > 0 && sep.every((c) => c.includes('-') && [...c].every((ch) => ch === '-' || ch === ':' || ch === ' '))) {
        const rows: string[][] = [];
        for (let j = i + 2; j < lines.length && lines[j].trim().startsWith('|'); j += 1) rows.push(parsePipeRow(lines[j]));
        return { headers: parsePipeRow(trimmed), rows };
      }
    }
  }
  return undefined;
}

function platformKey(os: string, ver: string, arch: string): string {
  const s = ver.trim();
  let end = 0;
  while (end < s.length && ((s[end] >= '0' && s[end] <= '9') || (end > 0 && s[end] === '.'))) end += 1;
  while (end > 0 && s[end - 1] === '.') end -= 1;
  return `${os.trim().toLowerCase()}|${end > 0 ? s.slice(0, end) : s.toLowerCase().split(',')[0].trim()}|${arch.trim().toLowerCase()}`;
}

function parseRfcRunner(cell: string): string | undefined {
  const trimmed = cell.trim();
  const lower = trimmed.toLowerCase();
  if (lower === '' || /^none(?:$|[:\s(])/.test(lower)) return undefined;
  const open = trimmed.indexOf('`');
  const close = open >= 0 ? trimmed.indexOf('`', open + 1) : -1;
  const tok = (close > open + 1 ? trimmed.slice(open + 1, close) : trimmed.split(' ')[0]).trim();
  return tok === '' || tok.toLowerCase() === 'none' ? undefined : tok;
}

/** Checks README.md's Supported platforms table against RFC-0008 and CI runner matrices (REQ-BLD-067). */
export function checkReadmePlatforms(root: string): CheckResult {
  const findings: Finding[] = [];
  const checked = [P.readme, P.rfc, P.ci, P.platforms];
  const add = (file: string, detail: string): undefined => {
    findings.push({ req: REQ, path: file, message: `${file}: ${detail}` });
    return undefined;
  };
  const read = (rel: string, action: string): string | undefined => {
    try {
      return fs.readFileSync(abs(root, rel), 'utf8');
    } catch (err) {
      if ((err as { code?: unknown }).code === 'ENOENT') return add(rel, `file is missing; ${action}`);
      throw err;
    }
  };
  const cols = (headers: readonly string[], specs: readonly (readonly string[])[], file: string): number[] | undefined => {
    const lower = headers.map((h) => h.trim().toLowerCase());
    const out: number[] = [];
    for (const names of specs) {
      const idx = lower.findIndex((h) => names.includes(h));
      if (idx < 0) return add(file, `Supported platforms table is missing column ${names[0]}; restore table columns`);
      out.push(idx);
    }
    return out;
  };
  const readmeText = read(P.readme, 'restore README.md with a Supported platforms table');
  const rfcText = read(P.rfc, 'restore rfcs/0008-repository-build-release.md with Design "Supported platforms"');
  const ciText = read(P.ci, 'restore .github/workflows/ci.yml with the CI runner matrix');
  const platformsText = read(P.platforms, 'restore .github/workflows/platforms.yml with the platform runner matrix');
  const ciRunners = new Set<string>([...(ciText ? extractWorkflowRunners(ciText) : []), ...(platformsText ? extractWorkflowRunners(platformsText) : [])]);
  const rfcTable = rfcText !== undefined ? extractSectionTable(rfcText, 3, 'Supported platforms') : undefined;
  const readmeTable = readmeText !== undefined ? extractSectionTable(readmeText, 2, 'Supported platforms') : undefined;
  if (rfcText !== undefined && !rfcTable?.rows.length) add(P.rfc, 'missing non-empty "### Supported platforms" table; restore the Design platform table');
  if (readmeText !== undefined && !readmeTable?.rows.length) add(P.readme, 'missing non-empty "## Supported platforms" table; add the platform table');
  if (!rfcTable?.rows.length || !readmeTable?.rows.length) return { findings, checked };
  const rfcCols = cols(rfcTable.headers, [['os'], ['versions', 'version'], ['architectures', 'architecture'], ['ci runner']], P.rfc);
  const readmeCols = cols(readmeTable.headers, [['os'], ['version', 'versions'], ['architecture', 'architectures'], ['status']], P.readme);
  if (rfcCols === undefined || readmeCols === undefined) return { findings, checked };
  const rfcRows = new Map<string, { label: string; runner: string | undefined }>();
  for (const row of rfcTable.rows) {
    const [os, ver, arch, runner] = rfcCols.map((i) => row[i] ?? '');
    rfcRows.set(platformKey(os, ver, arch), { label: `${os} ${ver} (${arch})`, runner: parseRfcRunner(runner) });
  }
  const seenReadme = new Set<string>();
  for (const row of readmeTable.rows) {
    const [os, ver, arch, status] = readmeCols.map((i) => row[i] ?? '');
    const key = platformKey(os, ver, arch);
    const label = `${os} ${ver} (${arch})`;
    seenReadme.add(key);
    if (!ALLOWED_STATUSES.has(status)) add(P.readme, `${label} has invalid Status ${JSON.stringify(status)}; set Status to exactly ${ALLOWED_LIST}`);
    else if (status === 'CI-tested') {
      const spec = rfcRows.get(key);
      if (spec === undefined) add(P.readme, `${label} is marked CI-tested but absent from ${P.rfc}; add it to RFC-0008 and CI or change Status`);
      else if (spec.runner === undefined) add(P.readme, `${label} is marked CI-tested, but RFC-0008 runner is none; set Status to untested or manual run`);
      else if (!ciRunners.has(spec.runner)) add(P.readme, `${label} is CI-tested, but runner ${spec.runner} is absent from CI; add it or change Status`);
    }
  }
  for (const [key, spec] of rfcRows) if (!seenReadme.has(key)) add(P.readme, `omits RFC-0008 row ${spec.label}; add it to README.md`);
  return { findings, checked };
}

export function runCli(argv: readonly string[], io?: CliIo): number {
  const out = io?.stdout ?? ((s: string) => process.stdout.write(s));
  const err = io?.stderr ?? ((s: string) => process.stderr.write(s));
  const emit = (fn: (s: string) => void, msg: string, code: number): number => {
    fn(msg);
    return code;
  };
  let root = REPO_ROOT;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--help' || argv[i] === '-h') return emit(out, USAGE, 0);
    if (argv[i] === '--root') {
      const next = argv[++i];
      if (!next || next.startsWith('-')) return emit(err, 'readme-platforms: --root requires a directory.\n  Action: Pass `--root <dir>`.\n', 2);
      root = path.resolve(next);
    } else return emit(err, `readme-platforms: unknown argument ${argv[i]}.\n  Action: Remove ${argv[i]} or run \`--help\`.\n`, 2);
  }
  try {
    const res = checkReadmePlatforms(root);
    if (res.findings.length === 0) return emit(out, `readme-platforms: OK (checked ${res.checked.length} files)\n`, 0);
    for (const f of res.findings) err(`${f.req} ${f.path}: ${f.message}\n`);
    return 1;
  } catch (e) {
    return emit(err, `readme-platforms: internal error: ${e instanceof Error ? e.message : String(e)}\n  Action: Check readability under ${root}.\n`, 3);
  }
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = runCli(process.argv.slice(2));
