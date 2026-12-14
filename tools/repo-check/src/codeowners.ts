// Governance file checks for agents/risk-tiers.json (RFC-0015 REQ-PRC-006),
// .github/CODEOWNERS (RFC-0008 REQ-BLD-070) and .github/PULL_REQUEST_TEMPLATE.md
// (RFC-0015 REQ-PRC-005).

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMacosMetadata } from './macos-metadata.ts';
import { abs, isObject, readManifest } from './repo.ts';
import type { CheckResult, Finding } from './types.ts';

export type CliIo = { stdout?: (text: string) => void; stderr?: (text: string) => void };

const RISK_TIERS = 'agents/risk-tiers.json';
const CODEOWNERS = '.github/CODEOWNERS';
const PR_TEMPLATE = '.github/PULL_REQUEST_TEMPLATE.md';
const REQUIRED_TIER3 = (
  'provenance-and-hashing,store-custody-and-export,dedup,ingest-and-parsers,' +
  'electron-security,leak-guards-and-hooks,credential-deny-and-harness-hooks,ci-and-rulesets'
).split(',');
const REMEDIATE_TIERS = `repair ${RISK_TIERS} and align ${CODEOWNERS}`;
const REMEDIATE_TEMPLATE = `update ${PR_TEMPLATE} to include required headings, prompts and current thresholds`;
const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const USAGE =
  'Usage: node tools/repo-check/src/codeowners.ts [--root <dir>] [--help]\n  --root <dir>  Repository root directory.\n  --help        Show help.\n';

const isDigit = (c: number): boolean => c >= 48 && c <= 57;
const isWord = (c: number): boolean => isDigit(c) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 95;
const posInt = (v: unknown, fallback: number): number => (typeof v === 'number' && Number.isInteger(v) && v > 0 ? v : fallback);
const isStringArray = (v: unknown, allowEmpty: boolean): v is string[] =>
  Array.isArray(v) && (allowEmpty || v.length > 0) && v.every((s) => typeof s === 'string' && s.trim().length > 0);
const isValidTier = (v: unknown): boolean => isObject(v) && (v.description === undefined || typeof v.description === 'string') && isStringArray(v.paths, true);
const stripLead = (s: string): string => (s.length > 1 && s.startsWith('/') ? s.slice(1) : s);
const normalizePattern = (raw: string): string => (stripLead(raw).length > 1 && stripLead(raw).endsWith('/') ? `${stripLead(raw)}**` : stripLead(raw));

function readText(root: string, rel: string): string | undefined {
  try {
    return fs.readFileSync(abs(root, rel), 'utf8');
  } catch (err) {
    if ((err as { code?: unknown }).code === 'ENOENT') return undefined;
    throw err;
  }
}

function isOwnerToken(tok: string): boolean {
  if (tok.startsWith('@')) return tok.length >= 2;
  const at = tok.indexOf('@');
  return at > 0 && at < tok.length - 1 && tok.indexOf('@', at + 1) === -1 && tok.indexOf('.', at + 2) > at + 1 && !tok.endsWith('.');
}

function splitTokens(line: string): string[] {
  const tokens: string[] = [];
  for (let i = 0; i < line.length; ) {
    while (i < line.length && (line[i] === ' ' || line[i] === '\t')) i += 1;
    if (i >= line.length || line[i] === '#') break;
    const start = i;
    while (i < line.length && line[i] !== ' ' && line[i] !== '\t') i += 1;
    tokens.push(line.slice(start, i));
  }
  return tokens;
}

function stripHtmlComments(text: string): string {
  let out = '';
  for (let pos = 0; pos < text.length; ) {
    const start = text.indexOf('<!--', pos);
    if (start === -1) return out + text.slice(pos);
    out += text.slice(pos, start);
    const end = text.indexOf('-->', start + 4);
    if (end === -1) return out;
    pos = end + 3;
  }
  return out;
}

function extractHeadings(text: string): Set<string> {
  const headings = new Set<string>();
  for (const raw of text.split('\n')) {
    const line = raw.endsWith('\r') ? raw.slice(0, -1) : raw;
    let i = 0;
    while (i < line.length && i < 3 && line[i] === ' ') i += 1;
    const start = i;
    while (i < line.length && line[i] === '#') i += 1;
    if (i - start < 1 || i - start > 6 || (line[i] !== ' ' && line[i] !== '\t')) continue;
    let title = line.slice(i).trim();
    while (title.endsWith('#')) title = title.slice(0, -1).trimEnd();
    if (title.length > 0) headings.add(title.toLowerCase());
  }
  return headings;
}

function extractNumbers(text: string): Set<number> {
  const nums = new Set<number>();
  for (let i = 0; i < text.length; ) {
    if (!isDigit(text.charCodeAt(i))) i += 1;
    else {
      const prev = i > 0 ? text.charCodeAt(i - 1) : 0;
      let j = i;
      let digits = '';
      for (; j < text.length; j += 1) {
        const c = text.charCodeAt(j);
        if (isDigit(c)) digits += text[j];
        else if (!(c === 44 && j + 1 < text.length && isDigit(text.charCodeAt(j + 1)))) break;
      }
      const next = j < text.length ? text.charCodeAt(j) : 0;
      if (!isWord(prev) && prev !== 35 && prev !== 45 && !isWord(next)) nums.add(Number(digits));
      i = j;
    }
  }
  return nums;
}

/** Validates agents/risk-tiers.json against the RFC-0015 REQ-PRC-006 schema. */
export function checkRiskTiers(root: string): CheckResult {
  const findings: Finding[] = [];
  const add = (m: string): void => void findings.push({ req: 'REQ-PRC-006', path: RISK_TIERS, message: `${m}; ${REMEDIATE_TIERS}` });
  const doc = readManifest(root, RISK_TIERS);
  if (typeof doc === 'string') {
    const why = doc === 'missing' ? `${RISK_TIERS} is missing` : `${RISK_TIERS} is malformed JSON or not a JSON object`;
    return { findings: [{ req: 'REQ-PRC-006', path: RISK_TIERS, message: `${why}; ${REMEDIATE_TIERS}` }], checked: [RISK_TIERS] };
  }
  if (doc.schemaVersion !== 1) add('schemaVersion must be 1');
  if (!isObject(doc.thresholds)) add('thresholds.general and thresholds.tier3 must be defined');
  else {
    if (doc.thresholds.general !== 1500) add('thresholds.general must be 1500');
    if (doc.thresholds.tier3 !== 800) add('thresholds.tier3 must be 800');
  }
  const prec = doc.precedence;
  if (!Array.isArray(prec) || prec.length !== 3 || prec.join(',') !== 'tier3,tier2,tier1') add('precedence must be ["tier3","tier2","tier1"]');
  if (doc.defaultTier !== 'tier2') add('defaultTier must be "tier2"');
  if (!isObject(doc.tiers)) add('tiers must be a JSON object');
  else {
    const t3 = doc.tiers.tier3;
    if (!isObject(t3) || !isObject(t3.categories)) add('tiers.tier3.categories must be a JSON object');
    else
      for (const key of new Set([...REQUIRED_TIER3, ...Object.keys(t3.categories)])) {
        if (!isStringArray(t3.categories[key], false)) add(`tiers.tier3.categories.${key} must be a non-empty glob array`);
      }
    if (!isValidTier(doc.tiers.tier2)) add('tiers.tier2 must be a valid tier object with a paths array');
    if (!isValidTier(doc.tiers.tier1)) add('tiers.tier1 must be a valid tier object with a paths array');
  }
  return { findings, checked: [RISK_TIERS] };
}

/** Checks .github/CODEOWNERS covers every Tier-3 path from agents/risk-tiers.json (RFC-0008 REQ-BLD-070). */
export function checkCodeowners(root: string): CheckResult {
  const findings: Finding[] = [];
  const checked = [RISK_TIERS, CODEOWNERS];
  const add = (p: string, m: string): void => void findings.push({ req: 'REQ-BLD-070', path: p, message: m });
  const doc = readManifest(root, RISK_TIERS);
  const t3 = typeof doc !== 'string' && isObject(doc.tiers) && isObject(doc.tiers.tier3) ? doc.tiers.tier3 : undefined;
  const cats = t3 && isObject(t3.categories) ? t3.categories : undefined;
  const tier3Globs = new Set<string>();
  if (cats === undefined) add(RISK_TIERS, `${RISK_TIERS} is missing or invalid; ${REMEDIATE_TIERS}`);
  else for (const v of Object.values(cats)) if (Array.isArray(v)) for (const s of v) if (typeof s === 'string' && s.trim()) tier3Globs.add(s.trim());
  const text = readText(root, CODEOWNERS);
  if (text === undefined) {
    add(CODEOWNERS, `${CODEOWNERS} is missing; add owned lines for every Tier-3 path`);
    return { findings, checked };
  }
  const owned = new Set<string>();
  const unowned = new Set<string>();
  for (const raw of text.split('\n')) {
    const tokens = splitTokens(raw.endsWith('\r') ? raw.slice(0, -1) : raw);
    if (tokens.length === 0) continue;
    const [pattern, ...rest] = tokens;
    const norm = normalizePattern(pattern);
    if (rest.some(isOwnerToken)) owned.add(norm);
    else {
      unowned.add(norm);
      add(CODEOWNERS, `unowned path ${pattern} in ${CODEOWNERS}; assign an @owner or email`);
    }
  }
  for (const g of tier3Globs) {
    if (!owned.has(normalizePattern(g)) && !unowned.has(normalizePattern(g)))
      add(CODEOWNERS, `missing owned line for ${g}; add "${g} @<owner>" to ${CODEOWNERS}`);
  }
  return { findings, checked };
}

/** Validates .github/PULL_REQUEST_TEMPLATE.md headings, prompts and soft thresholds (RFC-0015 REQ-PRC-005). */
export function checkPrTemplate(root: string): CheckResult {
  const findings: Finding[] = [];
  const checked = [PR_TEMPLATE];
  const add = (m: string): void => void findings.push({ req: 'REQ-PRC-005', path: PR_TEMPLATE, message: `${m}; ${REMEDIATE_TEMPLATE}` });
  const text = readText(root, PR_TEMPLATE);
  if (text === undefined)
    return { findings: [{ req: 'REQ-PRC-005', path: PR_TEMPLATE, message: `${PR_TEMPLATE} is missing; ${REMEDIATE_TEMPLATE}` }], checked };
  const tiersDoc = readManifest(root, RISK_TIERS);
  if (typeof tiersDoc !== 'string') checked.push(RISK_TIERS);
  const thr = typeof tiersDoc !== 'string' && isObject(tiersDoc.thresholds) ? tiersDoc.thresholds : undefined;
  const general = posInt(thr?.general, 1500);
  const tier3 = posInt(thr?.tier3, 800);
  const stripped = stripHtmlComments(text);
  const headings = extractHeadings(stripped);
  for (const h of ['Summary', 'Test changes', 'Review after', 'Evidence', 'Doc review', 'Compliance review'])
    if (!headings.has(h.toLowerCase())) add(`missing required heading "${h}"`);
  for (const p of ['Depends on:', 'Agent-Session:']) if (!stripped.includes(p)) add(`missing required prompt "${p}"`);
  const allNums = extractNumbers(stripped);
  if (!allNums.has(general)) add(`expected general threshold ${general} from ${RISK_TIERS}`);
  if (!allNums.has(tier3)) add(`expected Tier-3 threshold ${tier3} from ${RISK_TIERS}`);
  const keywords = ['line', 'limit', 'threshold', 'tier', 'diff', 'general', 'changed'];
  const pairLegacy = allNums.has(400) && allNums.has(200) && general !== 400 && tier3 !== 200;
  const lineLegacy = stripped.split('\n').some((line) => {
    const low = line.toLowerCase();
    if (!keywords.some((kw) => low.includes(kw))) return false;
    const nums = extractNumbers(line);
    return (nums.has(400) && general !== 400 && tier3 !== 400) || (nums.has(200) && general !== 200 && tier3 !== 200);
  });
  if (pairLegacy || lineLegacy) add('legacy 400/200 PR line limit found; remove it');
  return { findings, checked };
}

function listTrackedPaths(root: string): string[] {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
  const git = spawnSync('git', ['-C', root, 'ls-files', '-z'], { encoding: 'utf8', env });
  if (git.status === 0) return (git.stdout ?? '').split('\0').filter(Boolean);
  const out: string[] = [];
  const walk = (dir: string, prefix: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === '.git' || entry.name === 'node_modules' || isMacosMetadata(entry.name)) continue;
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walk(path.join(dir, entry.name), rel);
      else if (entry.isFile()) out.push(rel);
    }
  };
  walk(root, '');
  return out.sort();
}

function matchesOwnerPattern(pattern: string, file: string): boolean {
  if (pattern === '*') return true;
  if (pattern.endsWith('/**')) {
    const dir = pattern.slice(0, -3);
    return file.startsWith(`${dir}/`);
  }
  return pattern === file;
}

/** Checks every tracked repository path has an owner in .github/CODEOWNERS (RFC-0008 REQ-BLD-069). */
export function checkTrackedOwners(root: string): CheckResult {
  const checked = [CODEOWNERS];
  const text = readText(root, CODEOWNERS);
  if (text === undefined) return { findings: [], checked };
  const owned: string[] = [];
  for (const raw of text.split('\n')) {
    const tokens = splitTokens(raw.endsWith('\r') ? raw.slice(0, -1) : raw);
    if (tokens.length === 0) continue;
    const [pattern, ...rest] = tokens;
    if (rest.some(isOwnerToken)) owned.push(normalizePattern(pattern));
  }
  if (owned.includes('*')) return { findings: [], checked };
  const findings: Finding[] = [];
  for (const rel of listTrackedPaths(root)) {
    if (!owned.some((p) => matchesOwnerPattern(p, rel))) {
      findings.push({
        req: 'REQ-BLD-069',
        path: CODEOWNERS,
        message: `tracked path ${rel} has no owner in ${CODEOWNERS}; add an owner line or "* @<owner>"`,
      });
    }
  }
  return { findings, checked };
}

/** Runs risk-tiers, CODEOWNERS, tracked-owners and PR-template governance checks and merges their results. */
export function checkGovernanceFiles(root: string): CheckResult {
  const results = [checkRiskTiers(root), checkCodeowners(root), checkTrackedOwners(root), checkPrTemplate(root)];
  return { findings: results.flatMap((r) => r.findings), checked: [...new Set(results.flatMap((r) => r.checked))] };
}

/** CLI entry point supporting --root <dir> and --help; exits non-zero on findings with remediation. */
export function runCli(argv: readonly string[], io?: CliIo): number {
  const out = io?.stdout ?? ((text: string) => process.stdout.write(text));
  const err = io?.stderr ?? ((text: string) => process.stderr.write(text));
  const done = (fn: (s: string) => void, msg: string, code: number): number => {
    fn(msg);
    return code;
  };
  let root = REPO_ROOT;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') return done(out, USAGE, 0);
    if (arg === '--root') {
      const next = argv[i + 1];
      if (!next || next.startsWith('-')) return done(err, 'codeowners: --root requires a directory path.\n  Action: Pass `--root <dir>` or run `--help`.\n', 2);
      root = path.resolve(next);
      i += 1;
    } else return done(err, `codeowners: unknown argument ${arg}.\n  Action: Remove ${arg} or run \`--help\` for usage.\n`, 2);
  }
  try {
    const res = checkGovernanceFiles(root);
    if (res.findings.length === 0) return done(out, `codeowners: OK (${res.checked.length} files checked)\n`, 0);
    for (const f of res.findings) err(`${f.req} ${f.path}: ${f.message}\n`);
    return 1;
  } catch (e) {
    return done(err, `codeowners: internal error: ${e instanceof Error ? e.message : String(e)}\n  Action: Check readability under ${root}.\n`, 3);
  }
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = runCli(process.argv.slice(2));
