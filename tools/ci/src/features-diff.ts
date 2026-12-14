// `npm run ci:features-diff`: fails unless declared under "Test changes" when a PR removes a feature or changes
// its `requirements` IDs or `tests` paths in `docs/features.json` (RFC-0008 REQ-BLD-048; D40ff-008).
// The PR body is read through the shared parser in pr-body.ts (RFC-0016 REQ-DLV-010, 012); a listed ID counts only
// with a reason of at least five characters that is no placeholder (RFC-0016 REQ-DLV-002).
// Exit codes: 0 clean/help, 1 violation, 2 usage error, 3 git/JSON/I/O error.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { BODY_FILE_OPTIONS, bodyFileFromArgs, entryReason, isReason, parsePrBody, testChangesEntries } from './pr-body.ts';

const FEATURES_PATH = 'docs/features.json';
const USAGE = `Usage: node tools/ci/src/features-diff.ts --base <ref> [options]
Checks docs/features.json between --base and --head (RFC-0008 REQ-BLD-048).
  --base <ref>           Base git ref (required)
  --head <ref>           Head git ref (default: HEAD)
  --repo <dir>           Git repository directory (default: cwd)
  --body-file <path>     File holding the pull request body Markdown
  --pr-body-file <path>  Same as --body-file (together they must name the same file)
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
  ...BODY_FILE_OPTIONS,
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

/** REQ-DLV-010: the lines of the exact `## Test changes` section joined with newlines; empty when the section is absent. */
export function extractTestChangesSection(prBody: string): string {
  return (parsePrBody(prBody).sections.get('Test changes') ?? []).join('\n');
}

/** True when `token` occurs in `section` as a whole token (no letter, digit, `_`, `/` or `-` on either side). */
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
  let bodyFile: string | undefined;
  try {
    parsed = parseArgs({ args: argv, options: OPTIONS, allowPositionals: false, strict: true });
    bodyFile = bodyFileFromArgs(parsed.values);
  } catch (e) {
    return usageError((e as Error).message);
  }
  const { base, head = 'HEAD', repo = '.', 'event-file': eventFile, help } = parsed.values;
  if (help === true) {
    process.stdout.write(USAGE);
    return 0;
  }
  const baseRef = base?.trim() ?? '';
  if (baseRef === '' || (bodyFile !== undefined && eventFile !== undefined)) {
    return usageError('--base <ref> is required; --body-file (or --pr-body-file) and --event-file are mutually exclusive');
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
  const entries = testChangesEntries(parsePrBody(readPrBody(cwd, bodyFile, eventFile)));
  const unreasoned: string[] = [];
  const declared = (item: string): boolean => {
    const naming = entries.filter((entry) => hasToken(entry, item));
    if (naming.some((entry) => isReason(entryReason(entry, [item])))) return true;
    if (naming.length > 0) unreasoned.push(item);
    return false;
  };
  const fileDeleted = headMap === null;
  if (fileDeleted && declared(FEATURES_PATH)) return 0;
  const violations: Violation[] = fileDeleted ? [{ id: FEATURES_PATH, reason: 'file deleted' }] : [];
  for (const [id, baseFeat] of baseMap) {
    const headFeat = headMap?.get(id);
    const reasons =
      headFeat === undefined
        ? ['removed from docs/features.json']
        : [
            ...(sameList(baseFeat.requirements, headFeat.requirements) ? [] : ['requirements IDs changed']),
            ...(sameList(baseFeat.tests, headFeat.tests) ? [] : ['tests paths changed']),
          ];
    if (reasons.length === 0 || declared(id)) continue;
    for (const reason of reasons) violations.push({ id, reason });
  }
  if (violations.length === 0) return 0;
  process.stderr.write(`ci:features-diff: REQ-BLD-048 violation — undeclared ${FEATURES_PATH} change(s):\n`);
  for (const v of violations) process.stderr.write(`  - ${v.id}: ${v.reason}\n`);
  for (const item of unreasoned) {
    process.stderr.write(`  - ${item}: listed under "## Test changes" without a reason of at least five characters (REQ-DLV-002)\n`);
    process.stderr.write(`    Action: write "- ${item}: <reason>" under "## Test changes"\n`);
  }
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
