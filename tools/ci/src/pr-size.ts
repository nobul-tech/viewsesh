// PR soft size check (`npm run ci:pr-size`): RFC-0015 REQ-PRC-007 and REQ-PRC-008
// (D40ff-008, D40ff-011). Counts added+deleted text lines (binary = 0) and ALWAYS exits 0 on valid runs.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const STR_FLAGS = ['root', 'range', 'risk-tiers', 'gitattributes'] as const;
type AttrRule = { pattern: string; generated: boolean };
type RiskTiers = { thresholds: { general: number; tier3: number }; precedence: string[]; defaultTier: string; globs: Map<string, string[]> };
export type PrSizeReport = {
  status: 'ok' | 'advisory';
  nonBlocking: true;
  generalLines: number;
  generalThreshold: number;
  generalExceeded: boolean;
  tier3Lines: number;
  tier3Threshold: number;
  tier3Exceeded: boolean;
  excludedFiles: string[];
  tier3Files: string[];
  advisory: string | null;
};

const toPosix = (p: string): string => p.replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\/+/, '');

/** Iterative two-pointer wildcard matcher (no regex, no exponential backtracking). */
function matchWildcard<T>(pat: ArrayLike<T>, seq: ArrayLike<T>, isStar: (p: T) => boolean, eq: (p: T, s: T) => boolean): boolean {
  let [pi, si, starPi, starSi] = [0, 0, -1, 0];
  while (si < seq.length) {
    if (pi < pat.length && isStar(pat[pi] as T)) {
      starPi = pi++;
      starSi = si;
    } else if (pi < pat.length && eq(pat[pi] as T, seq[si] as T)) {
      pi += 1;
      si += 1;
    } else if (starPi !== -1) {
      pi = starPi + 1;
      si = ++starSi;
    } else return false;
  }
  while (pi < pat.length && isStar(pat[pi] as T)) pi += 1;
  return pi === pat.length;
}

const matchSegment = (pat: string, seg: string): boolean =>
  matchWildcard(
    pat,
    seg,
    (p) => p === '*',
    (p, s) => p === '?' || p === s,
  );

/** Non-backtracking segment glob matcher supporting `**`, `*`, and `?`. */
export function matchGlob(pattern: string, filePath: string, basenameFallback = false): boolean {
  const pat = toPosix(pattern);
  const file = toPosix(filePath);
  if (basenameFallback && !pattern.startsWith('/') && !pat.includes('/')) return matchSegment(pat, path.posix.basename(file));
  return matchWildcard(pat.split('/').filter(Boolean), file.split('/').filter(Boolean), (p) => p === '**', matchSegment);
}

function loadGeneratedRules(filePath: string): AttrRule[] {
  if (!fs.existsSync(filePath)) return [];
  const rules: AttrRule[] = [];
  for (const raw of fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const [pattern = '', ...attrs] = line.split(/\s+/);
    let generated: boolean | undefined;
    for (const a of attrs) {
      if (a === 'linguist-generated' || a === 'linguist-generated=true') generated = true;
      else if (a === '-linguist-generated' || a === 'linguist-generated=false' || a === '!linguist-generated') generated = false;
    }
    if (pattern && generated !== undefined) rules.push({ pattern, generated });
  }
  return rules;
}

function loadRiskTiers(filePath: string): RiskTiers {
  const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as Record<string, unknown>;
  const th = parsed.thresholds as { general?: unknown; tier3?: unknown } | undefined;
  const [general, tier3] = [th?.general, th?.tier3];
  if (typeof general !== 'number' || !Number.isFinite(general) || general <= 0 || typeof tier3 !== 'number' || !Number.isFinite(tier3) || tier3 <= 0) {
    throw new Error(`malformed thresholds in ${filePath}`);
  }
  const precedence = Array.isArray(parsed.precedence) ? parsed.precedence.filter((x): x is string => typeof x === 'string') : ['tier3', 'tier2', 'tier1'];
  const defaultTier = typeof parsed.defaultTier === 'string' ? parsed.defaultTier : 'tier2';
  const tiersObj = parsed.tiers as Record<string, { paths?: unknown; categories?: Record<string, unknown> }> | undefined;
  const globs = new Map<string, string[]>();
  for (const name of precedence) {
    const tier = tiersObj?.[name];
    const list: string[] = [];
    if (Array.isArray(tier?.paths)) list.push(...tier.paths.filter((g): g is string => typeof g === 'string'));
    if (tier?.categories && typeof tier.categories === 'object') {
      for (const arr of Object.values(tier.categories)) if (Array.isArray(arr)) list.push(...arr.filter((g): g is string => typeof g === 'string'));
    }
    globs.set(name, list);
  }
  return { thresholds: { general, tier3 }, precedence, defaultTier, globs };
}

function readDiffNumstat(root: string, range: string): { path: string; lines: number }[] {
  const r = spawnSync('git', ['-C', root, 'diff', '--numstat', '-z', range], { encoding: 'utf8', maxBuffer: 1 << 24 });
  if (r.status !== 0) throw new Error(`git diff --numstat failed for range ${range}: ${(r.stderr ?? '').trim()}`);
  const tokens = (r.stdout ?? '').split('\0');
  const entries: { path: string; lines: number }[] = [];
  for (let i = 0; i < tokens.length; ) {
    const tok = tokens[i] ?? '';
    if (!tok) {
      i += 1;
      continue;
    }
    const t1 = tok.indexOf('\t');
    const t2 = t1 === -1 ? -1 : tok.indexOf('\t', t1 + 1);
    if (t1 === -1 || t2 === -1) throw new Error(`unexpected numstat record: ${tok}`);
    const [added, deleted, rawPath] = [tok.slice(0, t1), tok.slice(t1 + 1, t2), tok.slice(t2 + 1)];
    const filePath = rawPath === '' ? (tokens[i + 2] ?? '') : rawPath;
    i += rawPath === '' ? 3 : 1;
    const lines = added === '-' && deleted === '-' ? 0 : Number.parseInt(added, 10) + Number.parseInt(deleted, 10);
    entries.push({ path: toPosix(filePath), lines: Number.isFinite(lines) ? lines : 0 });
  }
  return entries;
}

export function evaluatePrSize(root: string, range: string, riskTiersPath: string, gitattributesPath: string): PrSizeReport {
  const tiers = loadRiskTiers(riskTiersPath);
  const rules = loadGeneratedRules(gitattributesPath);
  let [generalLines, tier3Lines] = [0, 0];
  const [excludedFiles, tier3Files]: [string[], string[]] = [[], []];

  for (const entry of readDiffNumstat(root, range)) {
    let generated = false;
    for (const rule of rules) if (matchGlob(rule.pattern, entry.path, true)) generated = rule.generated;
    if (entry.path === 'package-lock.json' || entry.path.endsWith('/package-lock.json') || entry.path.startsWith('fixtures/synthetic/') || generated) {
      excludedFiles.push(entry.path);
      continue;
    }
    generalLines += entry.lines;
    const tier = tiers.precedence.find((name) => (tiers.globs.get(name) ?? []).some((g) => matchGlob(g, entry.path, false))) ?? tiers.defaultTier;
    if (tier === 'tier3') {
      tier3Lines += entry.lines;
      tier3Files.push(entry.path);
    }
  }
  const [generalExceeded, tier3Exceeded] = [generalLines > tiers.thresholds.general, tier3Lines > tiers.thresholds.tier3];
  const breached = [
    ...(generalExceeded ? [`general (${generalLines} > ${tiers.thresholds.general})`] : []),
    ...(tier3Exceeded ? [`Tier 3 (${tier3Lines} > ${tiers.thresholds.tier3})`] : []),
  ];
  const advisory =
    breached.length === 0
      ? null
      : `NON-BLOCKING advisory (REQ-PRC-007 / REQ-PRC-008): soft PR size threshold exceeded on ${breached.join(' and ')} ` +
        `(counted general: ${generalLines}/${tiers.thresholds.general}, Tier 3: ${tier3Lines}/${tiers.thresholds.tier3}). ` +
        `Action: add a single-concern justification to the PR body, or split unrelated concerns along module boundaries.`;
  return {
    status: advisory === null ? 'ok' : 'advisory',
    nonBlocking: true,
    generalLines,
    generalThreshold: tiers.thresholds.general,
    generalExceeded,
    tier3Lines,
    tier3Threshold: tiers.thresholds.tier3,
    tier3Exceeded,
    excludedFiles: excludedFiles.sort(),
    tier3Files: tier3Files.sort(),
    advisory,
  };
}

const USAGE = `Usage: node tools/ci/src/pr-size.ts --range <base..head> [options]
Options: --root <dir> --range <base..head> --risk-tiers <file> --gitattributes <file> --json --help (-h)
Exit codes: 0 valid run (clean or NON-BLOCKING advisory), 2 usage error, 3 internal error.
`;

function writeOut(stream: NodeJS.WriteStream, text: string, code: number): number {
  stream.write(text);
  return code;
}

const usageError = (msg: string): number => writeOut(process.stderr, `${msg}\n\n${USAGE}`, 2);

function main(args: string[]): number {
  let values: Record<string, string | boolean | undefined>;
  const options: Record<string, { type: 'string' | 'boolean'; short?: string }> = { json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } };
  for (const k of STR_FLAGS) options[k] = { type: 'string' };
  try {
    values = parseArgs({ args, strict: true, allowPositionals: false, options }).values;
  } catch (err) {
    return usageError(err instanceof Error ? err.message : String(err));
  }
  if (values.help === true) return writeOut(process.stdout, USAGE, 0);
  const str = (k: string): string | undefined => (typeof values[k] === 'string' ? (values[k] as string) : undefined);
  for (const k of STR_FLAGS) if (values[k] === '') return usageError(`--${k} requires a non-empty value`);
  const range = str('range');
  if (!range) return usageError('missing required --range <base..head>');
  if (range.startsWith('-')) return usageError('--range must not start with "-"');
  const root = str('root') !== undefined ? path.resolve(str('root') ?? '') : REPO_ROOT;
  const riskTiers = str('risk-tiers') !== undefined ? path.resolve(str('risk-tiers') ?? '') : undefined;
  const gitattributes = str('gitattributes') !== undefined ? path.resolve(str('gitattributes') ?? '') : undefined;
  if (riskTiers !== undefined && !fs.existsSync(riskTiers)) return usageError(`--risk-tiers file does not exist: ${riskTiers}`);
  if (gitattributes !== undefined && !fs.existsSync(gitattributes)) return usageError(`--gitattributes file does not exist: ${gitattributes}`);

  const report = evaluatePrSize(root, range, riskTiers ?? path.join(root, 'agents', 'risk-tiers.json'), gitattributes ?? path.join(root, '.gitattributes'));
  const summary = `ci:pr-size: within soft thresholds (general: ${report.generalLines}/${report.generalThreshold}, Tier 3: ${report.tier3Lines}/${report.tier3Threshold}, excluded: ${report.excludedFiles.length} files)`;
  return writeOut(process.stdout, values.json === true ? `${JSON.stringify(report, null, 2)}\n` : `${report.advisory ?? summary}\n`, 0);
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    process.stderr.write(`ci:pr-size: internal error: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exitCode = 3;
  }
}
