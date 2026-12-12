// `npm run ci:features-diff`: fails unless declared under "Test changes" when a PR removes a feature or changes
// its `requirements` IDs or `tests` paths in `docs/features.json` (RFC-0008 REQ-BLD-048; D40ff-008).
// Exit codes: 0 clean/help, 1 violation, 2 usage error, 3 git/JSON/I/O error.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

const FEATURES_PATH = 'docs/features.json';
const USAGE = `Usage: node tools/ci/src/features-diff.ts --base <ref> [options]
Checks docs/features.json between --base and --head (RFC-0008 REQ-BLD-048).
  --base <ref>           Base git ref (required)
  --head <ref>           Head git ref (default: HEAD)
  --repo <dir>           Git repository directory (default: cwd)
  --pr-body-file <path>  File holding the pull request body Markdown
  --event-file <path>    GitHub event JSON holding pull_request.body
  -h, --help             Print this help
Exit codes: 0 clean/help, 1 violation, 2 usage error, 3 git/JSON/internal error.
`;

type Feature = { requirements: string[]; tests: string[] };
type Violation = { id: string; reason: string };

const OPTIONS = {
  base: { type: 'string' },
  head: { type: 'string' },
  repo: { type: 'string' },
  'pr-body-file': { type: 'string' },
  'event-file': { type: 'string' },
  help: { type: 'boolean', short: 'h' },
} as const;

function runGit(repo: string, args: string[]): { status: number; stdout: string; stderr: string } {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
  const r = spawnSync('git', args, { cwd: repo, env, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  if (r.error !== undefined) throw new Error(`git ${args[0]} failed to start: ${r.error.message}`);
  if (r.status === null) throw new Error(`git ${args[0]} killed by signal`);
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

function resolveCommit(repo: string, ref: string): string {
  const r = runGit(repo, ['rev-parse', '--verify', `${ref}^{commit}`]);
  if (r.status !== 0) throw new Error(`invalid git ref "${ref}": ${r.stderr.trim()}`);
  return r.stdout.trim();
}

function toStringList(value: unknown, field: string, id: string, commit: string): string[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || !value.every((v) => typeof v === 'string')) throw new Error(`invalid "${field}" on ${id} at ${commit}`);
  return [...new Set(value)].sort();
}

function readFeaturesAt(repo: string, commit: string): Map<string, Feature> | null {
  const ls = runGit(repo, ['ls-tree', commit, '--', FEATURES_PATH]);
  if (ls.status !== 0) throw new Error(`git ls-tree failed at ${commit}: ${ls.stderr.trim()}`);
  if (ls.stdout.trim() === '') return null;
  const show = runGit(repo, ['show', `${commit}:${FEATURES_PATH}`]);
  if (show.status !== 0) throw new Error(`git show ${commit}:${FEATURES_PATH} failed: ${show.stderr.trim()}`);
  let raw: unknown;
  try {
    raw = JSON.parse(show.stdout);
  } catch (e) {
    throw new Error(`malformed ${FEATURES_PATH} at ${commit}: ${(e as Error).message}`);
  }
  if (typeof raw !== 'object' || raw === null || !Array.isArray((raw as { features?: unknown }).features)) throw new Error(`invalid schema at ${commit}`);
  const map = new Map<string, Feature>();
  for (const item of (raw as { features: unknown[] }).features) {
    if (typeof item !== 'object' || item === null || typeof (item as { id?: unknown }).id !== 'string') throw new Error(`invalid feature entry at ${commit}`);
    const entry = item as { id: string; requirements?: unknown; tests?: unknown };
    const requirements = toStringList(entry.requirements, 'requirements', entry.id, commit);
    const tests = toStringList(entry.tests, 'tests', entry.id, commit);
    map.set(entry.id, { requirements, tests });
  }
  return map;
}

const sameList = (a: string[], b: string[]): boolean => a.length === b.length && a.every((v, i) => v === b[i]);

function stripHtmlComments(text: string): string {
  let out = text;
  for (;;) {
    const open = out.indexOf('<!--');
    if (open === -1) return out;
    const close = out.indexOf('-->', open + 4);
    if (close === -1) return out.slice(0, open);
    out = `${out.slice(0, open)}${out.slice(close + 3)}`;
  }
}

function extractTestChangesSection(prBody: string): string {
  const kept: string[] = [];
  let sectionLevel = 0;
  let fence = '';
  for (const line of stripHtmlComments(prBody).replace(/\r\n/g, '\n').split('\n')) {
    const trimmed = line.trim();
    const fenceMatch = /^(`{3,}|~{3,})/.exec(trimmed);
    if (fenceMatch !== null) {
      const ch = (fenceMatch[1] ?? '')[0] ?? '';
      fence = fence === '' ? ch : ch === fence ? '' : fence;
    } else if (fence === '') {
      const heading = /^(#{1,6})\s+(\S.*)$/.exec(trimmed);
      if (heading !== null) {
        const level = (heading[1] ?? '#').length;
        const rawTitle = (heading[2] ?? '').trim();
        let [a, b] = [0, rawTitle.length];
        while (b > a && (rawTitle[b - 1] === '#' || rawTitle[b - 1] === ' ' || rawTitle[b - 1] === '\t')) b--;
        while (a < b && (rawTitle[a] === '`' || rawTitle[a] === "'" || rawTitle[a] === '"')) a++;
        while (b > a && (rawTitle[b - 1] === '`' || rawTitle[b - 1] === "'" || rawTitle[b - 1] === '"' || rawTitle[b - 1] === ':')) b--;
        const title = rawTitle.slice(a, b).trim();
        if (/^test\s+changes$/i.test(title)) sectionLevel = level;
        else if (sectionLevel > 0 && level <= sectionLevel) sectionLevel = 0;
        continue;
      }
    }
    if (sectionLevel > 0) kept.push(line);
  }
  return kept.join('\n');
}

function hasToken(section: string, token: string): boolean {
  for (let from = 0; ; ) {
    const idx = section.indexOf(token, from);
    if (idx === -1) return false;
    const before = idx > 0 ? (section[idx - 1] ?? '') : '';
    const after = section[idx + token.length] ?? '';
    if (!/[A-Za-z0-9_/-]/.test(before) && !/[A-Za-z0-9_/-]/.test(after)) return true;
    from = idx + 1;
  }
}

function readPrBody(cwd: string, prBodyFile: string | undefined, eventFile: string | undefined): string {
  if (prBodyFile !== undefined) return fs.readFileSync(path.resolve(cwd, prBodyFile), 'utf8');
  if (eventFile === undefined) return '';
  const parsed = JSON.parse(fs.readFileSync(path.resolve(cwd, eventFile), 'utf8')) as unknown;
  if (typeof parsed !== 'object' || parsed === null) throw new Error(`invalid event JSON in ${eventFile}`);
  const pr = (parsed as { pull_request?: unknown }).pull_request;
  return typeof pr === 'object' && pr !== null && typeof (pr as { body?: unknown }).body === 'string' ? (pr as { body: string }).body : '';
}

function usageError(msg: string): number {
  process.stderr.write(`ci:features-diff: ${msg}\n\n${USAGE}`);
  return 2;
}

export function main(argv: string[], cwd: string = process.cwd()): number {
  let parsed: ReturnType<typeof parseArgs<{ options: typeof OPTIONS; allowPositionals: false; strict: true }>>;
  try {
    parsed = parseArgs({ args: argv, options: OPTIONS, allowPositionals: false, strict: true });
  } catch (e) {
    return usageError((e as Error).message);
  }
  const { base, head = 'HEAD', repo = '.', 'pr-body-file': bodyFile, 'event-file': eventFile, help } = parsed.values;
  if (help === true) {
    process.stdout.write(USAGE);
    return 0;
  }
  const baseRef = base?.trim() ?? '';
  if (baseRef === '' || (bodyFile !== undefined && eventFile !== undefined)) {
    return usageError('--base <ref> is required; --pr-body-file and --event-file are mutually exclusive');
  }
  const repoDir = path.resolve(cwd, repo);
  if (!fs.existsSync(repoDir) || !fs.statSync(repoDir).isDirectory()) return usageError(`repository "${repoDir}" is not a directory`);
  const baseCommit = resolveCommit(repoDir, baseRef);
  const headCommit = resolveCommit(repoDir, head);
  const mbRes = runGit(repoDir, ['merge-base', baseCommit, headCommit]);
  if (mbRes.status !== 0) throw new Error(`git merge-base ${baseRef} ${head} failed: ${mbRes.stderr.trim()}`);
  const baseMap = readFeaturesAt(repoDir, mbRes.stdout.trim());
  const headMap = readFeaturesAt(repoDir, headCommit);
  if (baseMap === null) return 0;
  const section = extractTestChangesSection(readPrBody(cwd, bodyFile, eventFile));
  const fileDeleted = headMap === null;
  if (fileDeleted && hasToken(section, FEATURES_PATH)) return 0;
  const violations: Violation[] = fileDeleted ? [{ id: FEATURES_PATH, reason: 'file deleted' }] : [];
  for (const [id, baseFeat] of baseMap) {
    if (hasToken(section, id)) continue;
    const headFeat = headMap?.get(id);
    if (headFeat === undefined) violations.push({ id, reason: 'removed from docs/features.json' });
    else {
      if (!sameList(baseFeat.requirements, headFeat.requirements)) violations.push({ id, reason: 'requirements IDs changed' });
      if (!sameList(baseFeat.tests, headFeat.tests)) violations.push({ id, reason: 'tests paths changed' });
    }
  }
  if (violations.length === 0) return 0;
  process.stderr.write(`ci:features-diff: REQ-BLD-048 violation — undeclared ${FEATURES_PATH} change(s):\n`);
  for (const v of violations) process.stderr.write(`  - ${v.id}: ${v.reason}\n`);
  process.stderr.write(`Remediation: list each ID (or ${FEATURES_PATH} if deleted) under "## Test changes" in the PR body with a reason, or revert.\n`);
  return 1;
}

if (import.meta.main) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (e) {
    process.stderr.write(
      `ci:features-diff: ${(e as Error).message}\nRemediation: verify git refs (--base/--head), repository state, and docs/features.json JSON schema, then re-run.\n`,
    );
    process.exitCode = 3;
  }
}
