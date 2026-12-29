// `npm run ci:features-diff`: fails unless declared under "Test changes" when a PR removes a feature, transitions its
// status to `superseded` or `retired`, or changes its `requirements` IDs or `tests` paths in `docs/features.json`
// (RFC-0008 REQ-BLD-048, RFC-0040 REQ-GOV-053; D40ff-008, D2ffd-002).
// The PR body is read through the shared parser in pr-body.ts (RFC-0016 REQ-DLV-010, 012); a listed ID counts only
// with a reason of at least five characters that is no placeholder (RFC-0016 REQ-DLV-002), and status transitions to
// superseded/retired or feature deletions enforce REQ-GOV-053 (>= 10 non-whitespace non-placeholder characters, plus
// an active adopted D<sid4>-<nnn> citation in docs/decisions.md for deletions).
// Exit codes: 0 clean/help, 1 violation, 2 usage error, 3 git/JSON/I/O error.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { isPlaceholderText, parseDecisions } from '../../governance/src/decisions.ts';
import { stripDisallowedCodePoints } from '../../governance/src/frontmatter.ts';
import { BODY_FILE_OPTIONS, bodyFileFromArgs, declarationsByName, entryReason, isReason, parsePrBody, testChangesEntries } from './pr-body.ts';

const FEATURES_PATH = 'docs/features.json';
const DECISIONS_PATH = 'docs/decisions.md';
const DECISION_ID_G_RE = /\bD[0-9a-f]{4}-\d{3}\b/g;
const MIN_GOV_REASON_NON_WS = 10;
const RETIRED_STATUSES: ReadonlySet<string> = new Set(['superseded', 'retired']);
const USAGE = `Usage: node tools/ci/src/features-diff.ts --base <ref> [options]
Checks docs/features.json between --base and --head (RFC-0008 REQ-BLD-048, RFC-0040 REQ-GOV-053).
  --base <ref>           Base git ref (required)
  --head <ref>           Head git ref (default: HEAD)
  --repo <dir>           Git repository directory (default: cwd)
  --body-file <path>     File holding the pull request body Markdown
  --pr-body-file <path>  Same as --body-file (together they must name the same file)
  --event-file <path>    GitHub event JSON holding pull_request.body
  -h, --help             Print this help
Exit codes: 0 clean/help, 1 violation, 2 usage error, 3 git/JSON/internal error.
`;

type Feature = { status: string; requirements: string[]; tests: string[] };
type Violation = { id: string; reason: string };

const OPTIONS = {
  base: { type: 'string' },
  head: { type: 'string' },
  repo: { type: 'string' },
  ...BODY_FILE_OPTIONS,
  'event-file': { type: 'string' },
  help: { type: 'boolean', short: 'h' },
} as const;

function isValidGitRef(ref: string): boolean {
  if (ref === '' || ref.startsWith('-')) return false;
  for (let i = 0; i < ref.length; i += 1) {
    const code = ref.charCodeAt(i);
    if (code <= 0x20 || code === 0x7f) return false;
  }
  return !/\s/.test(ref);
}

function runGit(repo: string, args: string[]): { status: number; stdout: string; stderr: string } {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
  const r = spawnSync('git', args, { cwd: repo, env, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, shell: false });
  if (r.error !== undefined) throw new Error(`git ${args[0]} failed to start: ${r.error.message}`);
  if (r.status === null) throw new Error(`git ${args[0]} killed by signal`);
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

function resolveCommit(repo: string, ref: string): string {
  const r = runGit(repo, ['rev-parse', '--verify', '--end-of-options', `${ref}^{commit}`]);
  if (r.status !== 0) throw new Error(`invalid git ref "${ref}": ${r.stderr.trim()}`);
  return r.stdout.trim();
}

function toStringList(value: unknown, field: string, id: string, commit: string): string[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || !value.every((v) => typeof v === 'string')) throw new Error(`invalid "${field}" on ${id} at ${commit}`);
  return [...new Set(value)].sort();
}

function readFileAtCommit(repo: string, commit: string, relPath: string): string | null {
  const ls = runGit(repo, ['ls-tree', commit, '--', relPath]);
  if (ls.status !== 0) throw new Error(`git ls-tree failed at ${commit}: ${ls.stderr.trim()}`);
  if (ls.stdout.trim() === '') return null;
  const show = runGit(repo, ['show', `${commit}:${relPath}`]);
  if (show.status !== 0) throw new Error(`git show ${commit}:${relPath} failed: ${show.stderr.trim()}`);
  return show.stdout;
}

function readFeaturesAt(repo: string, commit: string): Map<string, Feature> | null {
  const text = readFileAtCommit(repo, commit, FEATURES_PATH);
  if (text === null) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (e) {
    throw new Error(`malformed ${FEATURES_PATH} at ${commit}: ${(e as Error).message}`);
  }
  if (typeof raw !== 'object' || raw === null || !Array.isArray((raw as { features?: unknown }).features)) throw new Error(`invalid schema at ${commit}`);
  const map = new Map<string, Feature>();
  for (const item of (raw as { features: unknown[] }).features) {
    if (typeof item !== 'object' || item === null || typeof (item as { id?: unknown }).id !== 'string') throw new Error(`invalid feature entry at ${commit}`);
    const entry = item as { id: string; status?: unknown; requirements?: unknown; tests?: unknown };
    const status = typeof entry.status === 'string' ? entry.status : '';
    const requirements = toStringList(entry.requirements, 'requirements', entry.id, commit);
    const tests = toStringList(entry.tests, 'tests', entry.id, commit);
    map.set(entry.id, { status, requirements, tests });
  }
  return map;
}

function activeAdoptedDecisionIds(decisionsText: string): ReadonlySet<string> {
  const parsed = parseDecisions(decisionsText, DECISIONS_PATH);
  const counts = new Map<string, number>();
  for (const row of parsed.rows) counts.set(row.id, (counts.get(row.id) ?? 0) + 1);
  const active = new Set<string>();
  for (const row of parsed.rows) {
    if (counts.get(row.id) === 1 && row.supersededBy === '') active.add(row.id);
  }
  return active;
}

function isGovDisclosureReason(reason: string): boolean {
  const clean = stripDisallowedCodePoints(reason).trim();
  return !isPlaceholderText(clean) && [...clean.replace(/\s+/g, '')].length >= MIN_GOV_REASON_NON_WS;
}

function hasAdoptedDecisionCitation(reason: string, activeDecisions: ReadonlySet<string> | null, decisionsDeleted: boolean): boolean {
  if (decisionsDeleted) return false;
  const ids = reason.match(DECISION_ID_G_RE);
  if (ids === null || ids.length === 0) return false;
  if (activeDecisions === null) return true;
  return ids.some((id) => activeDecisions.has(id));
}

const sameList = (a: string[], b: string[]): boolean => a.length === b.length && a.every((v, i) => v === b[i]);

/** REQ-DLV-010: the lines of the exact `## Test changes` section joined with newlines; empty when the section is absent. */
export function extractTestChangesSection(prBody: string): string {
  return (parsePrBody(prBody).sections.get('Test changes') ?? []).join('\n');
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
  if (base === undefined || base === '' || (bodyFile !== undefined && eventFile !== undefined)) {
    return usageError('--base <ref> is required; --body-file (or --pr-body-file) and --event-file are mutually exclusive');
  }
  if (!isValidGitRef(base)) return usageError(`invalid --base git ref (leading "-" and whitespace/control characters are rejected)`);
  if (!isValidGitRef(head)) return usageError(`invalid --head git ref (leading "-" and whitespace/control characters are rejected)`);
  const repoDir = path.resolve(cwd, repo);
  if (!fs.existsSync(repoDir) || !fs.statSync(repoDir).isDirectory()) return usageError(`repository "${repoDir}" is not a directory`);
  const baseCommit = resolveCommit(repoDir, base);
  const headCommit = resolveCommit(repoDir, head);
  const mbRes = runGit(repoDir, ['merge-base', baseCommit, headCommit]);
  if (mbRes.status !== 0) throw new Error(`git merge-base ${base} ${head} failed: ${mbRes.stderr.trim()}`);
  const mergeBase = mbRes.stdout.trim();
  const baseMap = readFeaturesAt(repoDir, mergeBase);
  const headMap = readFeaturesAt(repoDir, headCommit);
  if (baseMap === null) return 0;

  let loadedDecisions = false;
  let activeDecisions: ReadonlySet<string> | null = null;
  let decisionsDeleted = false;
  const ensureDecisions = (): void => {
    if (loadedDecisions) return;
    loadedDecisions = true;
    const headDecisionsText = readFileAtCommit(repoDir, headCommit, DECISIONS_PATH);
    if (headDecisionsText !== null) {
      activeDecisions = activeAdoptedDecisionIds(headDecisionsText);
      return;
    }
    const baseDecisionsText = readFileAtCommit(repoDir, mergeBase, DECISIONS_PATH);
    decisionsDeleted = baseDecisionsText !== null;
  };

  const entries = testChangesEntries(parsePrBody(readPrBody(cwd, bodyFile, eventFile)));
  const declarations = declarationsByName(entries, headMap === null ? [FEATURES_PATH] : baseMap.keys());
  const unreasoned: string[] = [];
  const govReasonDefects: string[] = [];

  const checkDeclared = (item: string, mode: 'standard' | 'status-retirement' | 'deletion'): boolean => {
    const naming = declarations.get(item) ?? [];
    const reasoned = naming.map((entry) => entryReason(entry, [item])).filter((reason) => isReason(reason));
    if (reasoned.length === 0) {
      if (naming.length > 0) unreasoned.push(item);
      return false;
    }
    if (mode === 'standard') return true;
    const govReasoned = reasoned.filter((reason) => isGovDisclosureReason(reason));
    if (govReasoned.length === 0) {
      govReasonDefects.push(
        `  - ${item}: REQ-GOV-053 requires a non-placeholder "## Test changes" reason of at least ${MIN_GOV_REASON_NON_WS} non-whitespace characters`,
      );
      return false;
    }
    if (mode === 'status-retirement') return true;
    ensureDecisions();
    if (govReasoned.some((reason) => hasAdoptedDecisionCitation(reason, activeDecisions, decisionsDeleted))) return true;
    govReasonDefects.push(
      decisionsDeleted
        ? `  - ${item}: REQ-GOV-053 cannot verify an adopted decision ID because ${DECISIONS_PATH} was deleted`
        : `  - ${item}: REQ-GOV-053 feature deletion requires citing an active adopted D<sid4>-<nnn> decision ID in ${DECISIONS_PATH}`,
    );
    return false;
  };

  const fileDeleted = headMap === null;
  if (fileDeleted && checkDeclared(FEATURES_PATH, 'deletion')) return 0;
  const violations: Violation[] = fileDeleted ? [{ id: FEATURES_PATH, reason: 'file deleted' }] : [];
  for (const [id, baseFeat] of baseMap) {
    const headFeat = headMap?.get(id);
    let mode: 'standard' | 'status-retirement' | 'deletion' = 'standard';
    const reasons: string[] = [];
    if (headFeat === undefined) {
      mode = 'deletion';
      reasons.push('removed from docs/features.json');
    } else {
      if (!sameList(baseFeat.requirements, headFeat.requirements)) reasons.push('requirements IDs changed');
      if (!sameList(baseFeat.tests, headFeat.tests)) reasons.push('tests paths changed');
      if (RETIRED_STATUSES.has(headFeat.status) && baseFeat.status !== headFeat.status) {
        mode = 'status-retirement';
        reasons.push(`status transitioned to "${headFeat.status}" (REQ-GOV-053)`);
      }
    }
    if (reasons.length === 0 || checkDeclared(id, mode)) continue;
    for (const reason of reasons) violations.push({ id, reason });
  }
  if (violations.length === 0) return 0;
  process.stderr.write(`ci:features-diff: REQ-BLD-048 / REQ-GOV-053 violation — undeclared ${FEATURES_PATH} change(s):\n`);
  for (const v of violations) process.stderr.write(`  - ${v.id}: ${v.reason}\n`);
  for (const item of unreasoned) {
    process.stderr.write(`  - ${item}: listed under "## Test changes" without a reason of at least five characters (REQ-DLV-002)\n`);
    process.stderr.write(`    Action: write "- ${item}: <reason>" under "## Test changes"\n`);
  }
  for (const line of govReasonDefects) process.stderr.write(`${line}\n`);
  process.stderr.write(
    `Remediation (PR author / Feature owner): list each ID (or ${FEATURES_PATH} if deleted) on its own line under "## Test changes" in the PR body with a non-placeholder reason (and active D<sid4>-<nnn> ID for deletions), or revert, then re-run npm run ci:features-diff and npm run pr:preflight.\n`,
  );
  return 1;
}

if (import.meta.main || (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (e) {
    process.stderr.write(
      `ci:features-diff: ${(e as Error).message}\nRemediation: verify git refs (--base/--head), repository state, and docs/features.json JSON schema, then re-run.\n`,
    );
    process.exitCode = 3;
  }
}
